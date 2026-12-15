import { describe, expect, it } from 'vitest'
import { mask, mergeSpans, restore } from './mask'
import type { EntityType, Source, Span } from './types'

function span(text: string, value: string, type: EntityType = 'KISI', source: Source = 'manual'): Span {
  const start = text.indexOf(value)
  return { start, end: start + value.length, type, value, source }
}

describe('mergeSpans', () => {
  it('prefers manual over rule over ner, then the longer span', () => {
    const text = 'Ahmet Yilmaz'
    const short = span(text, 'Ahmet', 'KISI', 'ner')
    const long = span(text, 'Ahmet Yilmaz', 'KISI', 'ner')
    expect(mergeSpans([short, long])).toEqual([long])
    const manual = span(text, 'Ahmet', 'KURUM', 'manual')
    expect(mergeSpans([long, manual])).toEqual([manual, { ...span(text, 'Yilmaz', 'KISI', 'ner') }])
  })

  it('keeps what a losing span covers beyond the winner', () => {
    const text = 'Lale Sok. 0532 123 45 67 Kat 2'
    const address = span(text, text, 'ADRES', 'ner')
    const phone = span(text, '0532 123 45 67', 'TELEFON', 'rule')
    expect(mergeSpans([address, phone]).map((s) => s.value)).toEqual(['Lale Sok', '0532 123 45 67', 'Kat 2'])
  })
})

describe('mask', () => {
  it('gives every occurrence of a value the same token', () => {
    const text = "Ahmet geldi. Ayse de. Ahmet'in evi."
    const { masked, vault } = mask(text, [span(text, 'Ahmet'), span(text, 'Ayse')])
    expect(masked).toBe("[KISI_1] geldi. [KISI_2] de. [KISI_1]'in evi.")
    expect(vault).toEqual({ '[KISI_1]': 'Ahmet', '[KISI_2]': 'Ayse' })
  })

  it('does not mask inside another word', () => {
    const text = 'Ali ve Aliye'
    expect(mask(text, [span(text, 'Ali')]).masked).toBe('[KISI_1] ve Aliye')
  })

  it('treats differing whitespace as the same value', () => {
    const text = 'Ahmet Yilmaz, Ahmet\nYilmaz'
    expect(mask(text, [span(text, 'Ahmet Yilmaz')]).masked).toBe('[KISI_1], [KISI_1]')
  })

  it('skips token numbers already present in the text', () => {
    const text = '[KISI_1] ve Ayse'
    expect(mask(text, [span(text, 'Ayse')]).masked).toBe('[KISI_1] ve [KISI_2]')
  })

  it('round trips', () => {
    const text = 'Ayse (ayse@ornek.com) Ayse'
    const { masked, vault } = mask(text, [span(text, 'Ayse'), span(text, 'ayse@ornek.com', 'EPOSTA', 'rule')])
    expect(restore(masked, vault).text).toBe(text)
  })
})

describe('restore', () => {
  const vault = { '[KISI_1]': 'Ahmet' }

  it('tolerates damaged tokens', () => {
    const reply = "[Kisi 1], [KİŞİ_1], KISI_1'e, KISI\\_1"
    expect(restore(reply, vault).text).toBe("Ahmet, Ahmet, Ahmet'e, Ahmet")
  })

  it('leaves ordinary words alone', () => {
    expect(restore('adres 1 ve kisi 1', vault).text).toBe('adres 1 ve kisi 1')
  })

  it('lists tokens missing from the vault', () => {
    const result = restore('[IBAN_3] [KISI_1]', vault)
    expect(result.text).toBe('[IBAN_3] Ahmet')
    expect(result.unknownTokens).toEqual(['[IBAN_3]'])
  })
})

describe('person name variants', () => {
  it('gives a first name or surname the token of the one full name that contains it', () => {
    const text = 'Ahmet geldi. Ahmet Yılmaz de. Yılmaz yazdı.'
    // Only the full name was detected; its parts are masked wherever they stand alone.
    const { masked, vault } = mask(text, [span(text, 'Ahmet Yılmaz')])
    expect(masked).toBe('[KISI_1] geldi. [KISI_1] de. [KISI_1] yazdı.')
    expect(vault).toEqual({ '[KISI_1]': 'Ahmet Yılmaz' })
  })

  it('keeps a shared first name separate when it could be either person', () => {
    const text = 'Can Yılmaz ve Can Aksoy; Can geldi'
    const at = text.lastIndexOf('Can')
    const spans = [span(text, 'Can Yılmaz'), span(text, 'Can Aksoy'), { ...span(text, 'Can'), start: at, end: at + 3 }]
    expect(mask(text, spans).masked).toBe('[KISI_1] ve [KISI_2]; [KISI_3] geldi')
  })

  it('does not link organisations or very short words', () => {
    const text = 'Al Ali Veli'
    expect(mask(text, [span(text, 'Al', 'KISI'), span(text, 'Ali Veli', 'KISI')]).masked).toBe('[KISI_1] [KISI_2]')
  })
})

describe('restore with Turkish type names', () => {
  it('restores tokens of types with Turkish letters', () => {
    expect(restore('[DOĞUM 1] ve [dogum_1]', { '[DOGUM_1]': '15.05.1991' }).text).toBe('15.05.1991 ve 15.05.1991')
  })

  it('returns the reply in parts that tell restored values from unknown tokens', () => {
    const { parts, text } = restore('Merhaba [KISI_1], [KISI_9] da geldi.', { '[KISI_1]': 'Ahmet' })
    expect(text).toBe('Merhaba Ahmet, [KISI_9] da geldi.')
    expect(parts).toEqual([
      { text: 'Merhaba ' },
      { text: 'Ahmet', token: '[KISI_1]', known: true },
      { text: ', ' },
      { text: '[KISI_9]', token: '[KISI_9]', known: false },
      { text: ' da geldi.' },
    ])
  })
})

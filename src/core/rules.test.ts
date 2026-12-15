import { describe, expect, it } from 'vitest'
import { detectRules } from './rules'

const found = (text: string) => detectRules(text).map((s) => [s.type, s.value])

describe('detectRules', () => {
  it('accepts a TCKN only with a valid checksum', () => {
    expect(found('TC: 10000000146.')).toEqual([['TCKN', '10000000146']])
    expect(found('TC: 10000000147.')).toEqual([])
  })

  it('accepts an IBAN only when mod 97 holds, without trailing words', () => {
    expect(found('IBAN TR33 0006 1005 1978 6457 8413 26 ABCD')).toEqual([['IBAN', 'TR33 0006 1005 1978 6457 8413 26']])
    expect(found('TR330006100519786457841326')).toEqual([['IBAN', 'TR330006100519786457841326']])
    expect(found('TR34 0006 1005 1978 6457 8413 26')).toEqual([])
  })

  it('accepts a card only when Luhn holds', () => {
    expect(found('kart 4111 1111 1111 1111 son')).toEqual([['KART', '4111 1111 1111 1111']])
    expect(found('kart 4111 1111 1111 1112')).toEqual([])
  })

  it('finds e-mail, phone and API keys', () => {
    expect(found('yaz: ali.veli@ornek.com.tr.')).toEqual([['EPOSTA', 'ali.veli@ornek.com.tr']])
    expect(found('ara 0532 123 45 67')).toEqual([['TELEFON', '0532 123 45 67']])
    expect(found('ara +90 (212) 123 45 67')).toEqual([['TELEFON', '+90 (212) 123 45 67']])
    expect(found(`key=ghp_${'a1'.repeat(18)}`)).toEqual([['ANAHTAR', `ghp_${'a1'.repeat(18)}`]])
    expect(found('sk-proj-abcdefghijklmnop123')).toEqual([['ANAHTAR', 'sk-proj-abcdefghijklmnop123']])
  })

  it('reports offsets that match the value', () => {
    const text = 'x ali@ornek.com y'
    const [s] = detectRules(text)
    expect(text.slice(s.start, s.end)).toBe(s.value)
  })
})

describe('values wrapped across lines', () => {
  it('finds an IBAN broken by a line end', () => {
    expect(found('TR33 0006 1005 1978\n6457 8413 26')).toEqual([['IBAN', 'TR33 0006 1005 1978\n6457 8413 26']])
  })

  it('still finds a card followed by another number on the next line', () => {
    expect(found('4111 1111 1111 1111\n2026')).toEqual([['KART', '4111 1111 1111 1111']])
  })
})

describe('rules that need context or a checksum', () => {
  it('finds a VKN only after a label and with a valid checksum', () => {
    expect(found('Vergi no: 4540536920')).toEqual([['VKN', '4540536920']])
    expect(found('VKN 4540536920')).toEqual([['VKN', '4540536920']])
    expect(found('Vergi no: 4540536921')).toEqual([])
    expect(found('sipariş 4540536920')).toEqual([])
  })

  it('finds plates by province code and letter/digit counts', () => {
    expect(found('34 ABC 123 plakalı araç')).toEqual([['PLAKA', '34 ABC 123']])
    expect(found('06 AB 1234 ve 35 K 12345')).toEqual([['PLAKA', '06 AB 1234'], ['PLAKA', '35 K 12345']])
    expect(found('82 AB 123')).toEqual([])
    expect(found('34 QB 123')).toEqual([])
    expect(found('34 AB 12')).toEqual([])
  })

  it('finds a birth date only after a birth label', () => {
    expect(found('Doğum tarihi: 15.05.1991')).toEqual([['DOGUM', '15.05.1991']])
    expect(found('D.T.: 15/05/1991')).toEqual([['DOGUM', '15/05/1991']])
    expect(found('doğum tarihim 15 Mayıs 1991')).toEqual([['DOGUM', '15 Mayıs 1991']])
    expect(found('Fatura tarihi 15.05.1991')).toEqual([])
  })

  it('finds account-like numbers after a label', () => {
    expect(found('abone numaram 04815162 ve')).toEqual([['NUMARA', '04815162']])
    expect(found('Hesap no: 1234 5678')).toEqual([['NUMARA', '1234 5678']])
    expect(found('Pasaport No: U12345678.')).toEqual([['NUMARA', 'U12345678']])
    expect(found('hesap no teslim edildi')).toEqual([])
  })

  it('reads labels written in capitals with Turkish i', () => {
    expect(found('DOĞUM TARİHİ: 01.01.1990')).toEqual([['DOGUM', '01.01.1990']])
    expect(found('doğum tarihi: 5 KASIM 1990')).toEqual([['DOGUM', '5 KASIM 1990']])
    expect(found('MÜŞTERİ NO: 12345678')).toEqual([['NUMARA', '12345678']])
    expect(found('POLİÇE NO 12345678')).toEqual([['NUMARA', '12345678']])
    expect(found('VERGİ NO: 4540536920')).toEqual([['VKN', '4540536920']])
  })

  it('finds an IBAN typed in lowercase', () => {
    expect(found('iban: tr33 0006 1005 1978 6457 8413 26 numaralı')).toEqual([['IBAN', 'tr33 0006 1005 1978 6457 8413 26']])
  })
})

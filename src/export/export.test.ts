import { describe, expect, it } from 'vitest'
import { extractText } from '../extract/extract'
import { toDocx } from './export'

describe('toDocx', () => {
  it('writes a document that reads back with the same lines and Turkish letters', async () => {
    const text = 'Sayın [KISI_1],\n\nTutar < 5 & > 3 "tamam" İğüşöç\nson satır'
    const file = new File([await toDocx(text)], 'a.docx')
    // Word readers put a blank line between paragraphs, so compare the non-empty lines.
    const lines = (t: string) => t.split('\n').filter(Boolean)
    expect(lines((await extractText(file)).text)).toEqual(lines(text))
  })

  it('drops characters that are invalid in XML', async () => {
    const file = new File([await toDocx('a\u0000b\u000bc')], 'a.docx')
    expect((await extractText(file)).text).toBe('abc')
  })
})

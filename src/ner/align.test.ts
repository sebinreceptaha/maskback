import { describe, expect, it } from 'vitest'
import { align } from './align'

const tokens = (...pairs: [string, string][]) => pairs.map(([word, entity]) => ({ word, entity }))
const values = (text: string, t: ReturnType<typeof tokens>) => align(text, t).map((e) => [e.tag, text.slice(e.start, e.end)])

describe('align', () => {
  it('joins sub-words and following I- tokens', () => {
    const t = tokens(['Ahmet', 'B-PER'], ['Yıl', 'I-PER'], ['##maz', 'I-PER'], ['geldi', 'O'])
    expect(values('Ahmet Yılmaz geldi', t)).toEqual([['PER', 'Ahmet Yılmaz']])
  })

  it('widens a partly tagged word but keeps the suffix after an apostrophe', () => {
    expect(values("Yılmaz'ın", tokens(['Yıl', 'B-PER'], ['##maz', 'O']))).toEqual([['PER', 'Yılmaz']])
  })

  it('keeps separate names apart', () => {
    const t = tokens(['Ali', 'B-PER'], [',', 'O'], ['Veli', 'B-PER'])
    expect(values('Ali, Veli', t)).toEqual([['PER', 'Ali'], ['PER', 'Veli']])
  })
})

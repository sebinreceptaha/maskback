import { describe, expect, it } from 'vitest'
import { SAMPLES } from './data'
import { parse, score } from './score'

describe('parse', () => {
  it('strips marks and keeps offsets', () => {
    const { text, gold } = parse('a {K:Ali} b {O:X AŞ}')
    expect(text).toBe('a Ali b X AŞ')
    expect(gold.map((g) => [g.type, text.slice(g.start, g.end)])).toEqual([['KISI', 'Ali'], ['KURUM', 'X AŞ']])
  })

  it('leaves no marks in any sample', () => {
    for (const marked of SAMPLES) expect(parse(marked).text).not.toMatch(/\{[KOA]:/)
  })
})

describe('score', () => {
  it('counts leaked and over-masked characters', () => {
    const sample = parse('{K:Ali Can} geldi')
    expect(score([sample], [[{ start: 0, end: 3 }, { start: 8, end: 13 }]])).toEqual({
      found: { KISI: { full: 0, total: 1 }, KURUM: { full: 0, total: 0 }, ADRES: { full: 0, total: 0 } },
      leakedRate: 0.5,
      overMaskedRate: 1,
    })
  })
})

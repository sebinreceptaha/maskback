import { describe, expect, it } from 'vitest'
import { chunk } from './chunk'

describe('chunk', () => {
  it('returns short text whole', () => {
    expect(chunk('Ali geldi')).toEqual([{ offset: 0, text: 'Ali geldi' }])
  })

  it('covers long text with overlapping pieces cut at spaces', () => {
    const text = 'kelime '.repeat(300)
    const parts = chunk(text)
    let covered = 0
    for (const p of parts) {
      expect(p.text).toBe(text.slice(p.offset, p.offset + p.text.length))
      expect(p.text.length).toBeLessThanOrEqual(500)
      expect(p.offset).toBeLessThan(covered || 1)
      expect(p.offset === 0 || text[p.offset - 1] === ' ').toBe(true)
      covered = p.offset + p.text.length
    }
    expect(covered).toBe(text.length)
  })

  it('advances through text without spaces', () => {
    const parts = chunk('a'.repeat(1300))
    expect(parts.at(-1)!.offset + parts.at(-1)!.text.length).toBe(1300)
  })
})

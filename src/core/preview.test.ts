import { describe, expect, it } from 'vitest'
import { preview } from './preview'
import type { Span } from './types'

const span = (text: string, value: string, type: Span['type'] = 'KISI'): Span => {
  const start = text.indexOf(value)
  return { start, end: start + value.length, type, value, source: 'ner' }
}

describe('preview', () => {
  it('splits text into plain and marked parts that join back to the text', () => {
    const text = 'Sayın Ali Veli, yazdı: ali@ornek.com.'
    const parts = preview(text, [span(text, 'Ali Veli'), span(text, 'ali@ornek.com', 'EPOSTA')], new Set())
    expect(parts.map((p) => p.text).join('')).toBe(text)
    expect(parts.filter((p) => p.state).map((p) => [p.text, p.type, p.state])).toEqual([
      ['Ali Veli', 'KISI', 'masked'],
      ['ali@ornek.com', 'EPOSTA', 'masked'],
    ])
  })

  it('marks values that were switched off', () => {
    const text = 'Ali geldi'
    const parts = preview(text, [span(text, 'Ali')], new Set(['Ali']))
    expect(parts[0]).toMatchObject({ text: 'Ali', state: 'off', key: 'Ali' })
  })
})

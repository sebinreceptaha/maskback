import { normalize } from './mask'
import type { EntityType, Span } from './types'

export interface Part {
  text: string
  type?: EntityType
  state?: 'masked' | 'off'
  key?: string
}

// `spans` are the final spans (after allSpans); `off` holds the normalized values switched off by the user.
export function preview(text: string, spans: Span[], off: Set<string>): Part[] {
  const parts: Part[] = []
  let last = 0
  for (const s of [...spans].sort((a, b) => a.start - b.start)) {
    if (s.start < last) continue
    if (s.start > last) parts.push({ text: text.slice(last, s.start) })
    const key = normalize(s.value)
    parts.push({ text: text.slice(s.start, s.end), type: s.type, state: off.has(key) ? 'off' : 'masked', key })
    last = s.end
  }
  if (last < text.length) parts.push({ text: text.slice(last) })
  return parts
}

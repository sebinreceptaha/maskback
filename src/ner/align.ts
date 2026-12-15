export interface Token {
  word: string
  entity: string
}

export interface Entity {
  start: number
  end: number
  tag: string
}

const WORD = /[\p{L}\p{N}]/u

// Transformers.js returns no character offsets, so tokens are located in the text in order.
export function align(text: string, tokens: Token[]): Entity[] {
  const entities: Entity[] = []
  let cursor = 0
  for (const { word, entity } of tokens) {
    const continuation = word.startsWith('##')
    const piece = continuation ? word.slice(2) : word
    const start = text.indexOf(piece, cursor)
    if (start < 0) continue
    cursor = start + piece.length
    if (entity === 'O') continue
    const tag = entity.slice(2)
    const last = entities.at(-1)
    const joins = last && last.tag === tag && (continuation || entity.startsWith('I-')) && !text.slice(last.end, start).trim()
    if (joins) last.end = cursor
    else if (!last || start >= last.end) entities.push({ start, end: cursor, tag })
  }
  // A name must not stay half visible: widen to whole words.
  for (const e of entities) {
    while (e.start > 0 && WORD.test(text[e.start - 1]) && WORD.test(text[e.start])) e.start--
    while (e.end < text.length && WORD.test(text[e.end]) && WORD.test(text[e.end - 1])) e.end++
  }
  return entities
}

// BERT reads at most 512 tokens and a token holds at least one character, so 500 characters always fit.
export function chunk(text: string, size = 500, overlap = 100): { offset: number; text: string }[] {
  const chunks: { offset: number; text: string }[] = []
  let offset = 0
  for (;;) {
    let end = offset + size
    if (end >= text.length) return [...chunks, { offset, text: text.slice(offset) }]
    const space = text.slice(0, end).search(/\s\S*$/)
    if (space > offset + overlap) end = space
    chunks.push({ offset, text: text.slice(offset, end) })
    const back = text.slice(0, end - overlap).search(/\s\S*$/)
    offset = back > offset ? back + 1 : end - overlap
  }
}

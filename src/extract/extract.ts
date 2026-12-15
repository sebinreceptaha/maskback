export interface Extracted {
  text: string
  emptyPages: number
}

export async function extractText(file: File): Promise<Extracted> {
  const data = await file.arrayBuffer()
  const name = file.name.toLowerCase()
  if (name.endsWith('.pdf')) return extractPdf(data)
  if (name.endsWith('.docx')) return { text: await extractDocx(data), emptyPages: 0 }
  return { text: decode(data), emptyPages: 0 }
}

async function extractPdf(data: ArrayBuffer): Promise<Extracted> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
  if (typeof window !== 'undefined') {
    const worker = await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default
  }
  const task = pdfjs.getDocument({ data: new Uint8Array(data) })
  try {
    const doc = await task.promise
    const pages: string[] = []
    for (let i = 1; i <= doc.numPages; i++) {
      const { items } = await (await doc.getPage(i)).getTextContent()
      const text = items.map((item) => ('str' in item ? item.str + (item.hasEOL ? '\n' : '') : '')).join('')
      pages.push(text.trim())
    }
    const filled = pages.filter(Boolean)
    return { text: filled.join('\n\n'), emptyPages: pages.length - filled.length }
  } finally {
    await task.destroy()
  }
}

async function extractDocx(data: ArrayBuffer): Promise<string> {
  const { default: mammoth } = await import('mammoth')
  // The browser build reads arrayBuffer, the Node build (tests) reads buffer.
  const input = { arrayBuffer: data, buffer: data as unknown as Buffer }
  return (await mammoth.extractRawText(input)).value.trim()
}

function decode(data: ArrayBuffer): string {
  if (new Uint8Array(data).includes(0)) throw new Error('Desteklenmeyen dosya türü')
  let text: string
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(data)
  } catch {
    text = new TextDecoder('windows-1254').decode(data)
  }
  return text.replace(/\r\n?/g, '\n')
}

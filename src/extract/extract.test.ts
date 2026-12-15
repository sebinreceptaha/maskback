import JSZip from 'jszip'
import { describe, expect, it } from 'vitest'
import { extractText } from './extract'

// Smallest valid PDF with one page per entry; an empty string makes a page without text.
function pdf(pages: string[]): File {
  const kids = pages.map((_, i) => `${4 + i * 2} 0 R`).join(' ')
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Kids [${kids}] /Count ${pages.length} >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    ...pages.flatMap((text, i) => {
      const stream = text ? `BT /F1 12 Tf 20 100 Td (${text}) Tj ET` : ''
      return [
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + i * 2} 0 R >>`,
        `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
      ]
    }),
  ]
  let body = '%PDF-1.4\n'
  const offsets = objects.map((o, i) => {
    const at = body.length
    body += `${i + 1} 0 obj\n${o}\nendobj\n`
    return String(at).padStart(10, '0') + ' 00000 n \n'
  })
  const xref = body.length
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.join('')}`
  body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`
  return new File([body], 'ornek.pdf')
}

async function docx(paragraphs: string[]): Promise<File> {
  const zip = new JSZip()
  const body = paragraphs.map((p) => `<w:p><w:r><w:t>${p}</w:t></w:r></w:p>`).join('')
  zip.file(
    'word/document.xml',
    `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}</w:body></w:document>`,
  )
  return new File([await zip.generateAsync({ type: 'arraybuffer' })], 'ornek.DOCX')
}

describe('extractText', () => {
  it('reads PDF pages and counts pages without text', async () => {
    expect(await extractText(pdf(['ali@ornek.com', '', 'ikinci']))).toEqual({
      text: 'ali@ornek.com\n\nikinci',
      emptyPages: 1,
    })
  })

  it('reads DOCX paragraphs', async () => {
    const { text } = await extractText(await docx(['Ahmet Yılmaz', 'ikinci']))
    expect(text).toBe('Ahmet Yılmaz\n\nikinci')
  })

  it('reads UTF-8 and Windows-1254 text with normalized line ends', async () => {
    expect((await extractText(new File(['ışık\r\nson'], 'a.txt'))).text).toBe('ışık\nson')
    expect((await extractText(new File([new Uint8Array([0xfd, 0xfe, 0x6b])], 'a.log'))).text).toBe('ışk')
  })

  it('rejects binary and broken files', async () => {
    await expect(extractText(new File([new Uint8Array([1, 0, 2])], 'a.xlsx'))).rejects.toThrow()
    await expect(extractText(new File(['bozuk'], 'a.pdf'))).rejects.toThrow()
  })
})

// Turns a PDF, Word or text file into plain text. Runs in the browser: the file is never uploaded anywhere.
export const MAX_MB = 15

export async function readDoc(file: File): Promise<string> {
  if (file.size > MAX_MB * 1024 * 1024) throw new Error(`This file is over ${MAX_MB} MB. Try only the pages about pay.`)
  const data = new Uint8Array(await file.arrayBuffer())
  const name = file.name.toLowerCase()
  const starts = (s: string) => s.split('').every((c, i) => data[i] === c.charCodeAt(0))
  let text: string
  if (starts('%PDF')) text = await readPdf(data)
  else if (starts('PK') && name.endsWith('.docx')) text = await readDocx(data)
  else if (name.endsWith('.doc')) throw new Error('This is an old Word file. Open it in Word, save it as .docx or PDF, and try again.')
  else if (/\.(txt|md)$/.test(name)) text = new TextDecoder().decode(data)
  else throw new Error('Use a PDF, a Word file (.docx) or a text file.')
  if (text.replace(/\s/g, '').length < 40) throw new Error("I can't read any text in this file. It may be a scan, or use fonts I can't read. Try another copy, or paste the text into a .txt file.")
  return text
}

async function readPdf(data: Uint8Array): Promise<string> {
  const pdfjs = await import('pdfjs-dist')
  pdfjs.GlobalWorkerOptions.workerSrc = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default
  let doc
  try {
    doc = await pdfjs.getDocument({ data }).promise
  } catch (e) {
    throw new Error((e as Error)?.name === 'PasswordException' ? 'This PDF is locked with a password. Save a copy without one and try again.' : 'This PDF could not be opened. It may be damaged.')
  }
  const pages: string[] = []
  for (let i = 1; i <= Math.min(doc.numPages, 200); i++) {
    const page = await doc.getPage(i)
    pages.push((await page.getTextContent()).items.map((t) => ('str' in t ? t.str + (t.hasEOL ? '\n' : '') : '')).join(''))
  }
  return pages.join('\n\n')
}

async function readDocx(data: Uint8Array): Promise<string> {
  const { strFromU8, unzipSync } = await import('fflate')
  const part = 'word/document.xml'
  let xml: string
  try {
    xml = strFromU8(unzipSync(data, { filter: (f) => f.name === part })[part])
  } catch {
    throw new Error('This Word file could not be opened. It may be damaged.')
  }
  return docxText(xml)
}

export const docxText = (xml: string) =>
  xml
    .replace(/<\/w:p>/g, '\n')
    .replace(/<w:(tab|br)\b[^>]*>|<\/w:tc>/g, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&(lt|gt|quot|apos|amp);/g, (_, e: string) => ({ lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' })[e]!)

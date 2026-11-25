import { getDb } from './db'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { app } from 'electron'

export async function exportDoc(projectId: string, docId: string, format: string): Promise<string> {
  const db = getDb()
  const doc = db.prepare('SELECT * FROM docs WHERE id=? AND projectId=?').get(docId, projectId) as any
  if (!doc) throw new Error('doc not found')
  const outDir = join(app.getPath('documents'), 'Auto-Docs', projectId)
  mkdirSync(outDir, { recursive: true })
  const baseName = `${doc.type}-${doc.id.slice(0, 8)}`
  if (format === 'md' || format === 'markdown') {
    const p = join(outDir, `${baseName}.md`)
    writeFileSync(p, doc.content)
    return p
  }
  if (format === 'html') {
    const { marked } = await import('marked')
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${doc.title}</title><style>body{font-family:system-ui;max-width:900px;margin:40px auto;padding:0 20px;line-height:1.6}</style></head><body>${marked.parse(doc.content)}</body></html>`
    const p = join(outDir, `${baseName}.html`)
    writeFileSync(p, html)
    return p
  }
  if (format === 'llms.txt' || format === 'llmstxt') {
    const p = join(outDir, 'llms.txt')
    writeFileSync(p, `# ${doc.title}\n\n${doc.content}\n`)
    return p
  }
  if (format === 'docx') {
    const { Document, Packer, Paragraph, TextRun, HeadingLevel } = await import('docx')
    const lines = doc.content.split('\n')
    const children: any[] = []
    for (const line of lines) {
      if (line.startsWith('# ')) children.push(new Paragraph({ text: line.slice(2), heading: HeadingLevel.HEADING_1 }))
      else if (line.startsWith('## ')) children.push(new Paragraph({ text: line.slice(3), heading: HeadingLevel.HEADING_2 }))
      else if (line.startsWith('### ')) children.push(new Paragraph({ text: line.slice(4), heading: HeadingLevel.HEADING_3 }))
      else children.push(new Paragraph({ children: [new TextRun(line)] }))
    }
    const d = new Document({ sections: [{ children }] })
    const buf = await Packer.toBuffer(d)
    const p = join(outDir, `${baseName}.docx`)
    writeFileSync(p, buf)
    return p
  }
  if (format === 'pdf') {
    const { marked } = await import('marked')
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${doc.title}</title><style>body{font-family:system-ui;max-width:900px;margin:40px auto;padding:0 20px;line-height:1.6}</style></head><body>${marked.parse(doc.content)}</body></html>`
    const htmlPath = join(outDir, `${baseName}.html`)
    writeFileSync(htmlPath, html)
    // render to PDF via hidden window
    try {
      const { BrowserWindow } = await import('electron')
      const win = new BrowserWindow({ show: false, webPreferences: { sandbox: true } })
      await new Promise<void>((resolve) => {
        win.webContents.on('did-finish-load', () => resolve())
        win.loadURL('file://' + htmlPath)
      })
      const buf = await win.webContents.printToPDF({ printBackground: true })
      win.close()
      const p = join(outDir, `${baseName}.pdf`)
      writeFileSync(p, buf)
      return p
    } catch {
      return htmlPath
    }
  }
  throw new Error('unsupported format: ' + format)
}
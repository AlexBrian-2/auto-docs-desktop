import { ipcMain, dialog, BrowserWindow } from 'electron'
import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { mkdirSync, writeFileSync } from 'node:fs'
import { getDb } from './services/db'
import { walkDir, cloneRepo } from './services/ingest'
import { parseByLanguage } from './services/parse'
import { runGeneration } from './services/generate'
import { exportDoc } from './services/export'
import { getSettings, setSettings } from './services/settings'

export function registerIpc(ipc: any, getWin: () => BrowserWindow | null) {
  const emit = (e: any) => getWin()?.webContents.send('progress', e)

  ipc.handle('pick-directory', async () => {
    const r = await dialog.showOpenDialog({ properties: ['openDirectory'] })
    return r.canceled ? null : r.filePaths[0]
  })
  ipc.handle('pick-files', async () => {
    const r = await dialog.showOpenDialog({ properties: ['openFile', 'multiSelections'] })
    return r.canceled ? null : r.filePaths
  })

  ipc.handle('settings:get', () => getSettings())
  ipc.handle('settings:set', (_e: any, s: any) => setSettings(s))

  ipc.handle('project:create', async (_e: any, payload: any) => {
    const db = getDb()
    const id = randomUUID()
    let rootPath = payload.rootPath
    if (payload.source === 'git' && payload.url) {
      const dest = join(require('os').tmpdir(), 'autodocs-repos', id)
      mkdirSync(dest, { recursive: true })
      await cloneRepo(payload.url, dest)
      rootPath = dest
    } else if (payload.source === 'files' && payload.files) {
      const dest = join(require('os').tmpdir(), 'autodocs-uploads', id)
      mkdirSync(dest, { recursive: true })
      for (const f of payload.files) {
        const p = join(dest, f.name)
        mkdirSync(require('node:path').dirname(p), { recursive: true })
        writeFileSync(p, f.content)
      }
      rootPath = dest
    }
    db.prepare('INSERT INTO projects (id,name,source,rootPath,createdAt,meta) VALUES (?,?,?,?,?,?)').run(
      id, payload.name || 'Untitled', payload.source, rootPath, new Date().toISOString(), JSON.stringify(payload.meta || {})
    )
    return { id, rootPath }
  })

  ipc.handle('project:list', () => getDb().prepare('SELECT * FROM projects ORDER BY createdAt DESC').all())
  ipc.handle('project:get', (_e: any, id: string) => {
    const db = getDb()
    const p = db.prepare('SELECT * FROM projects WHERE id=?').get(id)
    const files = db.prepare('SELECT id,path,language,size FROM files WHERE projectId=?').all(id)
    const symbols = db.prepare('SELECT * FROM symbols WHERE projectId=?').all(id)
    return { project: p, files, symbols }
  })

  ipc.handle('project:ingest', async (_e: any, id: string) => {
    const db = getDb()
    const proj = db.prepare('SELECT * FROM projects WHERE id=?').get(id) as any
    if (!proj) throw new Error('project not found')
    emit({ stage: 'ingest', message: 'Walking directory' })
    const files = walkDir(proj.rootPath)
    // clear previous
    db.prepare('DELETE FROM files WHERE projectId=?').run(id)
    db.prepare('DELETE FROM symbols WHERE projectId=?').run(id)
    db.prepare('DELETE FROM chunks WHERE projectId=?').run(id)
    const insFile = db.prepare('INSERT INTO files (id,projectId,path,language,content,size) VALUES (?,?,?,?,?,?)')
    const insSym = db.prepare('INSERT INTO symbols (id,projectId,filePath,name,kind,signature,startLine,endLine,exported) VALUES (?,?,?,?,?,?,?,?,?)')
    const tx = db.transaction(() => {
      for (const f of files) {
        insFile.run(f.id, id, f.path, f.language, f.content, f.size)
        const syms = parseByLanguage(f.path, f.language, f.content)
        for (const s of syms) insSym.run(s.id, id, s.filePath, s.name, s.kind, s.signature, s.startLine, s.endLine, s.exported ? 1 : 0)
      }
    })
    tx()
    emit({ stage: 'done', message: `Ingested ${files.length} files` })
    const row = db.prepare('SELECT COUNT(*) c FROM symbols WHERE projectId=?').get(id) as { c: number }
    return { fileCount: files.length, symbolCount: row.c }
  })

  ipc.handle('docs:generate', async (_e: any, id: string, opts: any) => {
    const settings = getSettings()
    const results = await runGeneration(id, settings, opts || { types: [] }, emit)
    return results
  })

  ipc.handle('project:coverage', (_e: any, id: string) => {
    const db = getDb()
    const syms = db.prepare('SELECT * FROM symbols WHERE projectId=? AND exported=1').all(id) as any[]
    const docs = db.prepare('SELECT content FROM docs WHERE projectId=?').all(id) as any[]
    const allContent = docs.map(d => d.content).join('\n')
    const covered = syms.filter(s => allContent.includes(s.name))
    return { total: syms.length, covered: covered.length, uncovered: syms.filter(s => !allContent.includes(s.name)).map(s => ({ name: s.name, file: s.filePath, line: s.startLine })) }
  })

  ipc.handle('project:gitTag', async (_e: any, id: string, tag: string) => {
    const proj = getDb().prepare('SELECT * FROM projects WHERE id=?').get(id) as any
    const { execFile } = await import('node:child_process')
    const { promisify } = await import('node:util')
    const run = promisify(execFile)
    try { await run('git', ['-C', proj.rootPath, 'rev-parse', '--is-inside-work-tree']) } catch { return { ok: false, error: 'not a git repo' } }
    await run('git', ['-C', proj.rootPath, 'tag', tag || ('docs-' + Date.now())])
    return { ok: true }
  })

  ipc.handle('docs:list', (_e: any, id: string) => getDb().prepare('SELECT id,type,title,confidence,status,createdAt FROM docs WHERE projectId=? ORDER BY createdAt DESC').all(id))
  ipc.handle('docs:get', (_e: any, id: string, docId: string) => getDb().prepare('SELECT * FROM docs WHERE id=? AND projectId=?').get(docId, id))
  ipc.handle('docs:save', (_e: any, id: string, docId: string, content: string) => {
    getDb().prepare('UPDATE docs SET content=? WHERE id=? AND projectId=?').run(content, docId, id)
    return true
  })

  ipc.handle('export:doc', async (_e: any, id: string, docId: string, format: string) => exportDoc(id, docId, format))

  ipc.handle('review:list', (_e: any, id: string) => getDb().prepare('SELECT * FROM review_items WHERE projectId=? ORDER BY rowid DESC').all(id))
  ipc.handle('review:resolve', (_e: any, id: string, itemId: string, action: string, content?: string) => {
    const db = getDb()
    if (action === 'approve') db.prepare('UPDATE review_items SET status=? WHERE id=? AND projectId=?').run('approved', itemId, id)
    else if (action === 'reject') db.prepare('UPDATE review_items SET status=? WHERE id=? AND projectId=?').run('rejected', itemId, id)
    else if (action === 'edit' && content) {
      db.prepare('UPDATE review_items SET status=?, content=? WHERE id=? AND projectId=?').run('edited', content, itemId, id)
    }
    return true
  })
}
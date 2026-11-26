import { ipcMain, dialog, BrowserWindow } from 'electron'
import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { mkdirSync, writeFileSync } from 'node:fs'
import { walkDir, cloneRepo } from './services/ingest'
import { parseByLanguage } from './services/parse'
import { runGeneration } from './services/generate'
import { exportDoc } from './services/export'
import { getSettings, setSettings } from './services/settings'
import {
  listProjects, getProject as getProj, insertProject, updateProject,
  getFiles, replaceFiles, getSymbols, replaceSymbols,
  getDocs, getDoc, updateDoc,
  getReview, insertReview, updateReview,
  getExportedSymbols, replaceChunks
} from './services/store'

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
    insertProject({ id, name: payload.name || 'Untitled', source: payload.source, rootPath, createdAt: new Date().toISOString(), meta: payload.meta || {} })
    return { id, rootPath }
  })

  ipc.handle('project:list', () => listProjects())
  ipc.handle('project:get', (_e: any, id: string) => {
    const p = getProj(id)
    const files = getFiles(id)
    const symbols = getSymbols(id)
    return { project: p, files, symbols }
  })

  ipc.handle('project:ingest', async (_e: any, id: string) => {
    const proj = getProj(id)
    if (!proj) throw new Error('project not found')
    emit({ stage: 'ingest', message: 'Walking directory' })
    const files = walkDir(proj.rootPath)
    replaceFiles(id, files.map(f => ({ id: f.id, path: f.path, language: f.language, content: f.content, size: f.size })))
    const syms: any[] = []
    for (const f of files) {
      const s = parseByLanguage(f.path, f.language, f.content)
      syms.push(...s)
    }
    replaceSymbols(id, syms)
    replaceChunks(id, [])
    emit({ stage: 'done', message: `Ingested ${files.length} files` })
    return { fileCount: files.length, symbolCount: getSymbols(id).length }
  })

  ipc.handle('docs:generate', async (_e: any, id: string, opts: any) => {
    const settings = getSettings()
    const results = await runGeneration(id, settings, opts || { types: [] }, emit)
    return results
  })

  ipc.handle('docs:list', (_e: any, id: string) => getDocs(id).map((d: any) => ({ id: d.id, type: d.type, title: d.title, confidence: d.confidence, status: d.status, createdAt: d.createdAt })))
  ipc.handle('docs:get', (_e: any, id: string, docId: string) => getDoc(docId, id))
  ipc.handle('docs:save', (_e: any, id: string, docId: string, content: string) => {
    updateDoc(docId, id, { content })
    return true
  })

  ipc.handle('export:doc', async (_e: any, id: string, docId: string, format: string) => exportDoc(id, docId, format))

  ipc.handle('review:list', (_e: any, id: string) => getReview(id))
  ipc.handle('review:resolve', (_e: any, id: string, itemId: string, action: string, content?: string) => {
    if (action === 'approve') updateReview(itemId, id, { status: 'approved' })
    else if (action === 'reject') updateReview(itemId, id, { status: 'rejected' })
    else if (action === 'edit' && content) updateReview(itemId, id, { status: 'edited', content })
    return true
  })

  ipc.handle('project:coverage', (_e: any, id: string) => {
    const syms = getExportedSymbols(id)
    const docs = getDocs(id)
    const allContent = docs.map((d: any) => d.content).join('\n')
    const covered = syms.filter(s => allContent.includes(s.name))
    return { total: syms.length, covered: covered.length, uncovered: syms.filter(s => !allContent.includes(s.name)).map(s => ({ name: s.name, file: s.filePath, line: s.startLine })) }
  })

  ipc.handle('project:gitTag', async (_e: any, id: string, tag: string) => {
    const proj = getProj(id)
    const { execFile } = await import('node:child_process')
    const { promisify } = await import('node:util')
    const run = promisify(execFile)
    try { await run('git', ['-C', proj.rootPath, 'rev-parse', '--is-inside-work-tree']) } catch { return { ok: false, error: 'not a git repo' } }
    await run('git', ['-C', proj.rootPath, 'tag', tag || ('docs-' + Date.now())])
    return { ok: true }
  })
}
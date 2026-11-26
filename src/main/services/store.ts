import { app } from 'electron'
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'

interface Data {
  projects: any[]
  files: any[]
  symbols: any[]
  chunks: any[]
  docs: any[]
  review_items: any[]
  settings: Record<string, any>
}

let data: Data | null = null
let filePath = ''

function empty(): Data {
  return { projects: [], files: [], symbols: [], chunks: [], docs: [], review_items: [], settings: {} }
}

export function initStore() {
  const dir = join(app.getPath('userData'), 'autodocs')
  mkdirSync(dir, { recursive: true })
  filePath = join(dir, 'autodocs.json')
  if (existsSync(filePath)) {
    try { data = JSON.parse(readFileSync(filePath, 'utf8')) } catch { data = empty() }
  } else data = empty()
  if (!data) data = empty()
}

function save() {
  if (!data) return
  writeFileSync(filePath, JSON.stringify(data))
}

export function getData(): Data {
  if (!data) initStore()
  return data!
}

// Projects
export function listProjects() { return [...getData().projects].sort((a,b) => (b.createdAt||'').localeCompare(a.createdAt||'')) }
export function getProject(id: string) { return getData().projects.find(p => p.id === id) }
export function insertProject(p: any) { const d = getData(); d.projects.push(p); save() }
export function updateProject(id: string, patch: any) { const d = getData(); const i = d.projects.findIndex(p=>p.id===id); if (i>=0) { d.projects[i] = { ...d.projects[i], ...patch }; save() } }

// Files
export function getFiles(projectId: string) { return getData().files.filter(f => f.projectId === projectId) }
export function replaceFiles(projectId: string, files: any[]) {
  const d = getData()
  d.files = d.files.filter(f => f.projectId !== projectId)
  for (const f of files) d.files.push({ ...f, projectId })
  save()
}

// Symbols
export function getSymbols(projectId: string) { return getData().symbols.filter(s => s.projectId === projectId) }
export function getExportedSymbols(projectId: string) { return getSymbols(projectId).filter(s => s.exported === 1 || s.exported === true) }
export function replaceSymbols(projectId: string, syms: any[]) {
  const d = getData()
  d.symbols = d.symbols.filter(s => s.projectId !== projectId)
  for (const s of syms) d.symbols.push({ ...s, projectId })
  save()
}

// Chunks
export function getChunks(projectId: string) { return getData().chunks.filter(c => c.projectId === projectId) }
export function replaceChunks(projectId: string, chunks: any[]) {
  const d = getData()
  d.chunks = d.chunks.filter(c => c.projectId !== projectId)
  for (const c of chunks) d.chunks.push({ ...c, projectId })
  save()
}

// Docs
export function getDocs(projectId: string) { return getData().docs.filter(d => d.projectId === projectId).sort((a,b)=> (b.createdAt||'').localeCompare(a.createdAt||'')) }
export function getDoc(id: string, projectId: string) { return getData().docs.find(d => d.id === id && d.projectId === projectId) }
export function insertDoc(doc: any) { const d = getData(); d.docs.push(doc); save() }
export function updateDoc(id: string, projectId: string, patch: any) {
  const d = getData()
  const i = d.docs.findIndex(x => x.id === id && x.projectId === projectId)
  if (i >= 0) { d.docs[i] = { ...d.docs[i], ...patch }; save() }
}

// Review
export function getReview(projectId: string) { return getData().review_items.filter(r => r.projectId === projectId) }
export function insertReview(item: any) { const d = getData(); d.review_items.push(item); save() }
export function updateReview(id: string, projectId: string, patch: any) {
  const d = getData()
  const i = d.review_items.findIndex(x => x.id === id && x.projectId === projectId)
  if (i >= 0) { d.review_items[i] = { ...d.review_items[i], ...patch }; save() }
}

// Settings
export function getSettings(): any {
  const d = getData()
  const out: any = { apiKey: '', baseUrl: '', model: 'gpt-4o-mini', embeddingModel: 'text-embedding-3-small', temperature: 0.3 }
  Object.assign(out, d.settings || {})
  return out
}
export function setSettings(s: any) {
  const d = getData()
  d.settings = { ...d.settings, ...s }
  save()
}

export { randomUUID }
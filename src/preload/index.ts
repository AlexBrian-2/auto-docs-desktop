import { contextBridge, ipcRenderer } from 'electron'

const api = {
  // projects
  pickDirectory: () => ipcRenderer.invoke('pick-directory'),
  pickFiles: () => ipcRenderer.invoke('pick-files'),
  createProject: (p: any) => ipcRenderer.invoke('project:create', p),
  listProjects: () => ipcRenderer.invoke('project:list'),
  getProject: (id: string) => ipcRenderer.invoke('project:get', id),
  ingestProject: (id: string) => ipcRenderer.invoke('project:ingest', id),
  coverage: (id: string) => ipcRenderer.invoke('project:coverage', id),
  gitTag: (id: string, tag: string) => ipcRenderer.invoke('project:gitTag', id, tag),
  // settings
  getSettings: () => ipcRenderer.invoke('settings:get'),
  setSettings: (s: any) => ipcRenderer.invoke('settings:set', s),
  // generation
  generateDocs: (id: string, opts: any) => ipcRenderer.invoke('docs:generate', id, opts),
  listDocs: (id: string) => ipcRenderer.invoke('docs:list', id),
  getDoc: (id: string, docId: string) => ipcRenderer.invoke('docs:get', id, docId),
  saveDoc: (id: string, docId: string, content: string) => ipcRenderer.invoke('docs:save', id, docId, content),
  // export
  exportDoc: (id: string, docId: string, format: string) => ipcRenderer.invoke('export:doc', id, docId, format),
  // review queue
  listReview: (id: string) => ipcRenderer.invoke('review:list', id),
  resolveReview: (id: string, itemId: string, action: string, content?: string) => ipcRenderer.invoke('review:resolve', id, itemId, action, content),
  // progress events
  onProgress: (cb: (e: any) => void) => { ipcRenderer.on('progress', (_e, d) => cb(d)) }
}

contextBridge.exposeInMainWorld('api', api)
export type Api = typeof api
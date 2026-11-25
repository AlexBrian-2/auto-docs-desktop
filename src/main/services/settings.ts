import { getDb } from './db'

export function getSettings(): any {
  const db = getDb()
  const rows = db.prepare('SELECT key,value FROM settings').all() as any[]
  const out: any = { apiKey: '', baseUrl: '', model: 'gpt-4o-mini', embeddingModel: 'text-embedding-3-small', temperature: 0.3 }
  for (const r of rows) {
    try { out[r.key] = JSON.parse(r.value) } catch { out[r.key] = r.value }
  }
  return out
}
export function setSettings(s: any) {
  const db = getDb()
  const ins = db.prepare('INSERT INTO settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value')
  for (const k of Object.keys(s)) ins.run(k, JSON.stringify(s[k]))
  return true
}
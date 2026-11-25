import { useEffect, useState } from 'react'

export default function Settings() {
  const [s, setS] = useState<any>({})
  useEffect(() => { window.api.getSettings().then(setS) }, [])
  const save = async () => { await window.api.setSettings(s); alert('Saved') }
  const set = (k: string, v: any) => setS((prev: any) => ({ ...prev, [k]: v }))
  return (
    <div className="max-w-2xl">
      <h2 className="text-2xl font-bold mb-4">Settings</h2>
      <div className="card flex flex-col gap-3">
        <label className="text-sm">API Key (OpenAI or compatible)</label>
        <input className="border rounded px-3 py-2" type="password" value={s.apiKey || ''} onChange={e => set('apiKey', e.target.value)} />
        <label className="text-sm">Base URL (optional, for local LLM)</label>
        <input className="border rounded px-3 py-2" placeholder="http://localhost:11434/v1" value={s.baseUrl || ''} onChange={e => set('baseUrl', e.target.value)} />
        <label className="text-sm">Chat Model</label>
        <input className="border rounded px-3 py-2" value={s.model || ''} onChange={e => set('model', e.target.value)} />
        <label className="text-sm">Embedding Model</label>
        <input className="border rounded px-3 py-2" value={s.embeddingModel || ''} onChange={e => set('embeddingModel', e.target.value)} />
        <label className="text-sm">Temperature</label>
        <input className="border rounded px-3 py-2" type="number" step="0.1" value={s.temperature ?? 0.3} onChange={e => set('temperature', parseFloat(e.target.value))} />
        <button onClick={save} className="bg-blue-600 text-white rounded px-4 py-2">Save</button>
      </div>
    </div>
  )
}
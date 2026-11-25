import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

export default function NewProject() {
  const nav = useNavigate()
  const [name, setName] = useState('')
  const [source, setSource] = useState<'local' | 'git' | 'files'>('local')
  const [rootPath, setRootPath] = useState('')
  const [url, setUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')

  const pickDir = async () => {
    const p = await window.api.pickDirectory()
    if (p) setRootPath(p)
  }

  const submit = async () => {
    setLoading(true); setErr('')
    try {
      const payload: any = { name: name || 'Untitled', source }
      if (source === 'local') payload.rootPath = rootPath
      if (source === 'git') payload.url = url
      const { id } = await window.api.createProject(payload)
      await window.api.ingestProject(id)
      nav(`/project/${id}`)
    } catch (e: any) { setErr(e?.message || String(e)) }
    finally { setLoading(false) }
  }

  return (
    <div className="max-w-2xl">
      <h2 className="text-2xl font-bold mb-4">New Project</h2>
      <div className="card flex flex-col gap-3">
        <input className="border rounded px-3 py-2" placeholder="Project name" value={name} onChange={e => setName(e.target.value)} />
        <div className="flex gap-2">
          {(['local','git','files'] as const).map(s => (
            <button key={s} onClick={() => setSource(s)} className={`px-3 py-1 rounded ${source===s?'bg-blue-600 text-white':'bg-gray-200'}`}>{s}</button>
          ))}
        </div>
        {source === 'local' && (
          <div className="flex gap-2">
            <input className="border rounded px-3 py-2 flex-1" placeholder="Root path" value={rootPath} onChange={e => setRootPath(e.target.value)} />
            <button className="px-3 py-2 bg-gray-200 rounded" onClick={pickDir}>Browse</button>
          </div>
        )}
        {source === 'git' && <input className="border rounded px-3 py-2" placeholder="Repo URL" value={url} onChange={e => setUrl(e.target.value)} />}
        <button disabled={loading} onClick={submit} className="bg-blue-600 text-white rounded px-4 py-2 disabled:opacity-50">
          {loading ? 'Working...' : 'Create & Ingest'}
        </button>
        {err && <div className="text-red-600 text-sm">{err}</div>}
      </div>
    </div>
  )
}
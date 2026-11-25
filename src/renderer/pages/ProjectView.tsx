import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'

export default function ProjectView() {
  const { id } = useParams()
  const [data, setData] = useState<any>(null)
  const [docs, setDocs] = useState<any[]>([])
  const [review, setReview] = useState<any[]>([])
  const [coverage, setCoverage] = useState<any>(null)
  const [progress, setProgress] = useState<any>(null)
  const [types, setTypes] = useState<string[]>(['readme','architecture','api','runbook'])
  const [audience, setAudience] = useState('developers')
  const [generating, setGenerating] = useState(false)
  const [selectedDoc, setSelectedDoc] = useState<any>(null)

  const load = async () => {
    const d = await window.api.getProject(id)
    setData(d)
    setDocs(await window.api.listDocs(id))
    setReview(await window.api.listReview(id))
    try { setCoverage(await window.api.coverage(id)) } catch {}
  }
  useEffect(() => {
    load()
    window.api.onProgress((e: any) => setProgress(e))
  }, [id])

  const generate = async () => {
    setGenerating(true)
    try {
      await window.api.generateDocs(id, { types, audience, tone: 'professional, concise' })
      await load()
    } catch (e: any) { alert(e?.message || e) }
    finally { setGenerating(false) }
  }

  const saveDoc = async () => {
    if (!selectedDoc) return
    await window.api.saveDoc(id, selectedDoc.id, selectedDoc.content)
    await load()
  }

  const doExport = async (fmt: string) => {
    if (!selectedDoc) return
    const p = await window.api.exportDoc(id, selectedDoc.id, fmt)
    alert('Exported to: ' + p)
  }

  const toggleType = (t: string) => setTypes(prev => prev.includes(t) ? prev.filter(x=>x!==t) : [...prev,t])

  if (!data) return <div>Loading...</div>
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">{data.project?.name}</h2>
        <div className="text-sm text-gray-500">{data.files?.length} files · {data.symbols?.length} symbols</div>
      </div>

      {progress && <div className="text-sm text-blue-600">{progress.stage}: {progress.message}</div>}

      <div className="card">
        <h3 className="font-semibold mb-2">Generate Documentation</h3>
        <div className="flex flex-wrap gap-2 mb-3">
          {['readme','architecture','api','runbook','security'].map(t => (
            <button key={t} onClick={() => toggleType(t)} className={`px-3 py-1 rounded text-sm ${types.includes(t)?'bg-blue-600 text-white':'bg-gray-200'}`}>{t}</button>
          ))}
        </div>
        <div className="flex gap-2 items-center mb-3">
          <label className="text-sm">Audience</label>
          <select value={audience} onChange={e=>setAudience(e.target.value)} className="border rounded px-2 py-1">
            <option value="developers">developers</option>
            <option value="end-users">end-users</option>
            <option value="operators">operators</option>
          </select>
        </div>
        <button disabled={generating} onClick={generate} className="bg-green-600 text-white rounded px-4 py-2 disabled:opacity-50">
          {generating ? 'Generating...' : 'Generate'}
        </button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="card">
          <h3 className="font-semibold mb-2">Documents</h3>
          <ul className="flex flex-col gap-1">
            {docs.map(d => (
              <li key={d.id}>
                <button onClick={async () => setSelectedDoc(await window.api.getDoc(id, d.id))} className={`text-left w-full px-2 py-1 rounded ${selectedDoc?.id===d.id?'bg-blue-100':''}`}>
                  <div className="font-medium text-sm">{d.title}</div>
                  <div className="text-xs text-gray-500">conf {Math.round((d.confidence||0)*100)}% · {d.status}</div>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="col-span-2 card">
          {selectedDoc ? (
            <>
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold">{selectedDoc.title}</h3>
                <div className="flex gap-2">
                  <button onClick={saveDoc} className="px-3 py-1 bg-blue-600 text-white rounded text-sm">Save</button>
                  {['md','html','docx','pdf','llms.txt'].map(f => (
                    <button key={f} onClick={() => doExport(f)} className="px-2 py-1 bg-gray-200 rounded text-xs">{f}</button>
                  ))}
                </div>
              </div>
              <textarea value={selectedDoc.content} onChange={e => setSelectedDoc({...selectedDoc, content: e.target.value})} className="w-full h-[500px] font-mono text-sm border rounded p-2" />
            </>
          ) : <div className="text-gray-500">Select a document</div>}
        </div>
      </div>

      <div className="card">
        <h3 className="font-semibold mb-2">Documentation Coverage</h3>
        {coverage ? (
          <div className="text-sm">
            <div>{coverage.covered}/{coverage.total} exported symbols documented ({coverage.total ? Math.round(coverage.covered/coverage.total*100) : 0}%)</div>
            {coverage.uncovered?.length > 0 && (
              <details className="mt-2">
                <summary className="cursor-pointer text-gray-500">Uncovered ({coverage.uncovered.length})</summary>
                <ul className="mt-1 text-xs font-mono max-h-32 overflow-auto">
                  {coverage.uncovered.map((u:any,i:number)=><li key={i}>{u.name} — {u.file}:{u.line}</li>)}
                </ul>
              </details>
            )}
          </div>
        ) : <div className="text-gray-500 text-sm">Generate docs to compute coverage</div>}
        <button onClick={async()=>{const t=prompt('Tag name (e.g. v1.0.0-docs)'); if(t){const r=await window.api.gitTag(id,t); alert(r.ok?'Tagged':r.error)}}} className="mt-2 px-3 py-1 bg-gray-200 rounded text-xs">Tag docs version in Git</button>
      </div>

      <div className="card">
        <h3 className="font-semibold mb-2">Review Queue ({review.filter(r=>r.status==='pending').length} pending)</h3>
        <ul className="flex flex-col gap-2">
          {review.map(r => (
            <li key={r.id} className="border rounded p-2 text-sm">
              <div className="font-medium">{r.section} — {r.reason}</div>
              <div className="text-gray-500 text-xs">{r.content?.slice(0,200)}</div>
              <div className="flex gap-2 mt-1">
                <button onClick={async()=>{await window.api.resolveReview(id,r.id,'approve'); await load()}} className="px-2 py-1 bg-green-200 rounded text-xs">Approve</button>
                <button onClick={async()=>{await window.api.resolveReview(id,r.id,'reject'); await load()}} className="px-2 py-1 bg-red-200 rounded text-xs">Reject</button>
              </div>
            </li>
          ))}
          {review.length === 0 && <div className="text-gray-500 text-sm">No review items</div>}
        </ul>
      </div>

      <div className="card">
        <h3 className="font-semibold mb-2">Files ({data.files?.length})</h3>
        <div className="max-h-48 overflow-auto text-xs font-mono">
          {data.files?.slice(0,100).map((f:any)=> <div key={f.id}>{f.path} <span className="text-gray-400">({f.language})</span></div>)}
        </div>
      </div>
    </div>
  )
}
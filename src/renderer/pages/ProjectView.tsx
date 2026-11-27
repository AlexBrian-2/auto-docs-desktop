import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { FileText, Play, Save, Download, GitBranch, CheckCircle2, AlertTriangle, FileCode2, Loader2 } from 'lucide-react'
import { Label } from '../components/ui/label'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/card'
import { Button } from '../components/ui/button'

import { Textarea } from '../components/ui/textarea'
import { Badge } from '../components/ui/badge'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../components/ui/tabs'
import { Progress } from '../components/ui/progress'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '../components/ui/select'

export default function ProjectView() {
  const { id } = useParams()
  const [data, setData] = useState<any>(null)
  const [docs, setDocs] = useState<any[]>([])
  const [review, setReview] = useState<any[]>([])
  const [progress, setProgress] = useState<any>(null)
  const [types, setTypes] = useState<string[]>(['readme','architecture','api','runbook'])
  const [audience, setAudience] = useState('developers')
  const [generating, setGenerating] = useState(false)
  const [selectedDoc, setSelectedDoc] = useState<any>(null)
  const [coverage, setCoverage] = useState<any>(null)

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
    try { await window.api.generateDocs(id, { types, audience, tone: 'professional, concise' }); await load() }
    catch (e: any) { alert(e?.message || e) }
    finally { setGenerating(false) }
  }
  const saveDoc = async () => {
    if (!selectedDoc) return
    await window.api.saveDoc(id, selectedDoc.id, selectedDoc.content)
    await load()
    const fresh = await window.api.getDoc(id, selectedDoc.id)
    setSelectedDoc(fresh)
  }
  const doExport = async (fmt: string) => {
    if (!selectedDoc) return
    const p = await window.api.exportDoc(id, selectedDoc.id, fmt)
    alert('Exported to: ' + p)
  }
  const toggleType = (t: string) => setTypes(prev => prev.includes(t) ? prev.filter(x=>x!==t) : [...prev,t])

  if (!data) return <div className="flex items-center justify-center h-64 text-muted-foreground">Loading...</div>

  const pendingReview = review.filter(r => r.status === 'pending').length

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">{data.project?.name}</h2>
          <p className="text-muted-foreground">{data.files?.length} files · {data.symbols?.length} symbols</p>
        </div>
        <Badge variant="secondary">{pendingReview} review pending</Badge>
      </div>

      {progress && (
        <Card>
          <CardContent className="py-4">
            <div className="flex items-center gap-3 text-sm">
              <Loader2 className="h-4 w-4 animate-spin text-primary"/>
              <span className="font-medium">{progress.stage}</span>
              <span className="text-muted-foreground">{progress.message}</span>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Play className="h-5 w-5"/>Generate Documentation</CardTitle>
          <CardDescription>Select document types and audience, then generate.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {['readme','architecture','api','runbook','security'].map(t => (
              <Button key={t} size="sm" variant={types.includes(t)?'default':'outline'} onClick={() => toggleType(t)}>{t}</Button>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <Label className="text-sm">Audience</Label>
            <Select value={audience} onValueChange={setAudience}>
              <SelectTrigger className="w-40"><SelectValue/></SelectTrigger>
              <SelectContent>
                <SelectItem value="developers">developers</SelectItem>
                <SelectItem value="end-users">end-users</SelectItem>
                <SelectItem value="operators">operators</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button onClick={generate} disabled={generating}>
            {generating ? <><Loader2 className="h-4 w-4 mr-2 animate-spin"/>Generating...</> : <><Play className="h-4 w-4 mr-2"/>Generate</>}
          </Button>
        </CardContent>
      </Card>

      <Tabs defaultValue="docs">
        <TabsList>
          <TabsTrigger value="docs"><FileText className="h-4 w-4 mr-1"/>Documents</TabsTrigger>
          <TabsTrigger value="review"><AlertTriangle className="h-4 w-4 mr-1"/>Review ({pendingReview})</TabsTrigger>
          <TabsTrigger value="coverage"><CheckCircle2 className="h-4 w-4 mr-1"/>Coverage</TabsTrigger>
          <TabsTrigger value="files"><FileCode2 className="h-4 w-4 mr-1"/>Files</TabsTrigger>
        </TabsList>

        <TabsContent value="docs">
          <div className="grid grid-cols-3 gap-4 mt-4">
            <Card className="col-span-1">
              <CardHeader><CardTitle className="text-base">Documents</CardTitle></CardHeader>
              <CardContent className="space-y-1">
                {docs.map(d => (
                  <button key={d.id} onClick={async () => setSelectedDoc(await window.api.getDoc(id, d.id))} className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors ${selectedDoc?.id===d.id?'bg-accent':'hover:bg-accent/50'}`}>
                    <div className="font-medium">{d.title}</div>
                    <div className="text-xs text-muted-foreground">conf {Math.round((d.confidence||0)*100)}% · {d.status}</div>
                  </button>
                ))}
                {docs.length === 0 && <p className="text-sm text-muted-foreground">No documents yet.</p>}
              </CardContent>
            </Card>
            <Card className="col-span-2">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">{selectedDoc?.title || 'Select a document'}</CardTitle>
                  {selectedDoc && (
                    <div className="flex gap-2">
                      <Button size="sm" onClick={saveDoc}><Save className="h-3 w-3 mr-1"/>Save</Button>
                      {['md','html','docx','pdf','llms.txt'].map(f => (
                        <Button key={f} size="sm" variant="outline" onClick={() => doExport(f)}><Download className="h-3 w-3 mr-1"/>{f}</Button>
                      ))}
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {selectedDoc ? (
                  <Textarea value={selectedDoc.content} onChange={e => setSelectedDoc({...selectedDoc, content: e.target.value})} className="min-h-[500px] font-mono text-sm" />
                ) : <p className="text-sm text-muted-foreground">Select a document from the list.</p>}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="review">
          <Card className="mt-4">
            <CardHeader><CardTitle className="text-base">Review Queue</CardTitle><CardDescription>Sections flagged for human review.</CardDescription></CardHeader>
            <CardContent className="space-y-3">
              {review.map(r => (
                <div key={r.id} className="border rounded-md p-3 text-sm space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{r.section}</span>
                    <Badge variant={r.status==='pending'?'destructive':'secondary'}>{r.status}</Badge>
                  </div>
                  <p className="text-muted-foreground text-xs">{r.reason}</p>
                  {r.content && <p className="text-xs font-mono bg-muted p-2 rounded">{r.content.slice(0,300)}</p>}
                  {r.status === 'pending' && (
                    <div className="flex gap-2">
                      <Button size="sm" variant="default" onClick={async()=>{await window.api.resolveReview(id,r.id,'approve'); await load()}}>Approve</Button>
                      <Button size="sm" variant="destructive" onClick={async()=>{await window.api.resolveReview(id,r.id,'reject'); await load()}}>Reject</Button>
                    </div>
                  )}
                </div>
              ))}
              {review.length === 0 && <p className="text-sm text-muted-foreground">No review items.</p>}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="coverage">
          <Card className="mt-4">
            <CardHeader><CardTitle className="text-base">Documentation Coverage</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {coverage ? (
                <>
                  <div className="flex items-center justify-between text-sm">
                    <span>{coverage.covered}/{coverage.total} exported symbols documented</span>
                    <span className="font-medium">{coverage.total ? Math.round(coverage.covered/coverage.total*100) : 0}%</span>
                  </div>
                  <Progress value={coverage.total ? coverage.covered/coverage.total*100 : 0} />
                  {coverage.uncovered?.length > 0 && (
                    <div>
                      <p className="text-sm font-medium mt-3">Uncovered ({coverage.uncovered.length})</p>
                      <ul className="mt-1 text-xs font-mono max-h-40 overflow-auto space-y-1">
                        {coverage.uncovered.map((u:any,i:number)=><li key={i} className="text-muted-foreground">{u.name} — {u.file}:{u.line}</li>)}
                      </ul>
                    </div>
                  )}
                </>
              ) : <p className="text-sm text-muted-foreground">Generate docs to compute coverage.</p>}
              <Button size="sm" variant="outline" className="mt-3" onClick={async()=>{const t=prompt('Tag name (e.g. v1.0.0-docs)'); if(t){const r=await window.api.gitTag(id,t); alert(r.ok?'Tagged':r.error)}}}>
                <GitBranch className="h-3 w-3 mr-1"/>Tag docs version in Git
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="files">
          <Card className="mt-4">
            <CardHeader><CardTitle className="text-base">Files ({data.files?.length})</CardTitle></CardHeader>
            <CardContent>
              <div className="max-h-64 overflow-auto text-xs font-mono space-y-1">
                {data.files?.slice(0,200).map((f:any)=> <div key={f.id} className="flex justify-between"><span className="truncate">{f.path}</span><span className="text-muted-foreground ml-2">{f.language}</span></div>)}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

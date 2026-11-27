import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FolderOpen, GitBranch, Upload, Loader2 } from 'lucide-react'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/card'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'


export default function NewProject() {
  const nav = useNavigate()
  const [name, setName] = useState('')
  const [source, setSource] = useState<'local' | 'git' | 'files'>('local')
  const [rootPath, setRootPath] = useState('')
  const [url, setUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')

  const pickDir = async () => { const p = await window.api.pickDirectory(); if (p) setRootPath(p) }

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

  const sources = [
    { id: 'local', label: 'Local directory', icon: FolderOpen },
    { id: 'git', label: 'Git repository', icon: GitBranch },
    { id: 'files', label: 'File upload', icon: Upload },
  ] as const

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">New Project</h2>
        <p className="text-muted-foreground">Point Auto-Docs at a codebase to start.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Project details</CardTitle>
          <CardDescription>Only a source is required; everything else is optional.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Project name</Label>
            <Input placeholder="My Project" value={name} onChange={e => setName(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Source type</Label>
            <div className="flex gap-2">
              {sources.map(s => {
                const Icon = s.icon
                return (
                  <Button key={s.id} type="button" variant={source === s.id ? 'default' : 'outline'} onClick={() => setSource(s.id)} className="flex-1">
                    <Icon className="h-4 w-4 mr-2"/>{s.label}
                  </Button>
                )
              })}
            </div>
          </div>
          {source === 'local' && (
            <div className="space-y-2">
              <Label>Root path</Label>
              <div className="flex gap-2">
                <Input placeholder="/path/to/project" value={rootPath} onChange={e => setRootPath(e.target.value)} />
                <Button variant="secondary" onClick={pickDir}>Browse</Button>
              </div>
            </div>
          )}
          {source === 'git' && (
            <div className="space-y-2">
              <Label>Repository URL</Label>
              <Input placeholder="https://github.com/org/repo.git" value={url} onChange={e => setUrl(e.target.value)} />
            </div>
          )}
          {source === 'files' && <p className="text-sm text-muted-foreground">File upload via dialog coming soon; use local directory for now.</p>}
          {err && <p className="text-sm text-destructive">{err}</p>}
          <Button onClick={submit} disabled={loading} className="w-full">
            {loading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin"/>Working...</> : 'Create & Ingest'}
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
import { useEffect, useState } from 'react'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/card'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'
import { Save, Server } from 'lucide-react'

export default function Settings() {
  const [s, setS] = useState<any>({})
  useEffect(() => { window.api.getSettings().then(setS) }, [])
  const save = async () => { await window.api.setSettings(s); alert('Saved') }
  const set = (k: string, v: any) => setS((prev: any) => ({ ...prev, [k]: v }))
  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Settings</h2>
        <p className="text-muted-foreground">Configure your LLM provider and generation defaults.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Server className="h-5 w-5"/>LLM Provider</CardTitle>
          <CardDescription>Use OpenAI or any OpenAI-compatible endpoint (Ollama, LM Studio) for fully local operation.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>API Key</Label>
            <Input type="password" value={s.apiKey || ''} onChange={e => set('apiKey', e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Base URL (optional)</Label>
            <Input placeholder="http://localhost:11434/v1" value={s.baseUrl || ''} onChange={e => set('baseUrl', e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Chat Model</Label>
              <Input value={s.model || ''} onChange={e => set('model', e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Embedding Model</Label>
              <Input value={s.embeddingModel || ''} onChange={e => set('embeddingModel', e.target.value)} />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Temperature</Label>
            <Input type="number" step="0.1" value={s.temperature ?? 0.3} onChange={e => set('temperature', parseFloat(e.target.value))} />
          </div>
          <Button onClick={save}><Save className="h-4 w-4 mr-2"/>Save Settings</Button>
        </CardContent>
      </Card>
    </div>
  )
}
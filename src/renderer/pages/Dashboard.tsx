import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Folder, ArrowRight, Plus } from 'lucide-react'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/card'
import { Button } from '../components/ui/button'

export default function Dashboard() {
  const [projects, setProjects] = useState<any[]>([])
  const load = async () => setProjects(await window.api.listProjects())
  useEffect(() => { load() }, [])
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Projects</h2>
          <p className="text-muted-foreground">Manage and generate documentation for your codebases.</p>
        </div>
        <Button asChild><Link to="/new"><Plus className="h-4 w-4 mr-1"/>New Project</Link></Button>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {projects.map(p => (
          <Card key={p.id} className="hover:border-primary/50 transition-colors">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Folder className="h-5 w-5 text-primary"/>
                <CardTitle className="text-lg">{p.name}</CardTitle>
              </div>
              <CardDescription>{p.source} · {new Date(p.createdAt).toLocaleString()}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="outline" size="sm" asChild>
                <Link to={`/project/${p.id}`}>Open <ArrowRight className="h-3 w-3 ml-1"/></Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
      {projects.length === 0 && (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Folder className="h-10 w-10 text-muted-foreground mb-3"/>
            <p className="text-muted-foreground mb-4">No projects yet. Create one to get started.</p>
            <Button asChild><Link to="/new">Create Project</Link></Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

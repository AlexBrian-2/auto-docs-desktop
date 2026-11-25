import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

export default function Dashboard() {
  const [projects, setProjects] = useState<any[]>([])
  const load = async () => setProjects(await window.api.listProjects())
  useEffect(() => { load() }, [])
  return (
    <div>
      <h2 className="text-2xl font-bold mb-4">Projects</h2>
      <div className="grid gap-3">
        {projects.map(p => (
          <Link key={p.id} to={`/project/${p.id}`} className="card hover:shadow-md">
            <div className="font-semibold">{p.name}</div>
            <div className="text-sm text-gray-500">{p.source} · {new Date(p.createdAt).toLocaleString()}</div>
          </Link>
        ))}
        {projects.length === 0 && <div className="text-gray-500">No projects yet. Create one.</div>}
      </div>
    </div>
  )
}
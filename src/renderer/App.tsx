import { Routes, Route, NavLink, Navigate } from 'react-router-dom'
import { LayoutDashboard, Plus, Settings as SettingsIcon } from 'lucide-react'
import Dashboard from './pages/Dashboard'
import NewProject from './pages/NewProject'
import ProjectView from './pages/ProjectView'
import Settings from './pages/Settings'

export default function App() {
  return (
    <div className="flex h-screen bg-background text-foreground">
      <aside className="w-60 border-r bg-card/40 p-4 flex flex-col gap-1">
        <div className="flex items-center gap-2 px-2 py-3 mb-2">
          <div className="h-8 w-8 rounded-md bg-primary text-primary-foreground flex items-center justify-center font-bold">A</div>
          <span className="font-semibold text-lg">Auto-Docs</span>
        </div>
        <NavLink to="/" className={({isActive}) => `flex items-center gap-2 px-3 py-2 rounded-md text-sm ${isActive?'bg-accent text-accent-foreground':'hover:bg-accent/50'}`}><LayoutDashboard className="h-4 w-4"/>Dashboard</NavLink>
        <NavLink to="/new" className={({isActive}) => `flex items-center gap-2 px-3 py-2 rounded-md text-sm ${isActive?'bg-accent text-accent-foreground':'hover:bg-accent/50'}`}><Plus className="h-4 w-4"/>New Project</NavLink>
        <NavLink to="/settings" className={({isActive}) => `flex items-center gap-2 px-3 py-2 rounded-md text-sm ${isActive?'bg-accent text-accent-foreground':'hover:bg-accent/50'}`}><SettingsIcon className="h-4 w-4"/>Settings</NavLink>
      </aside>
      <main className="flex-1 overflow-auto p-6">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/new" element={<NewProject />} />
          <Route path="/project/:id" element={<ProjectView />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </div>
  )
}
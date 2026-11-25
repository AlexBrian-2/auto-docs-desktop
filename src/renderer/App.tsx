import { Routes, Route, NavLink, Navigate } from 'react-router-dom'
import Dashboard from './pages/Dashboard'
import NewProject from './pages/NewProject'
import ProjectView from './pages/ProjectView'
import Settings from './pages/Settings'

export default function App() {
  return (
    <div className="flex h-screen">
      <aside className="w-56 bg-gray-900 text-gray-100 p-4 flex flex-col gap-2">
        <h1 className="text-lg font-bold mb-4">Auto-Docs</h1>
        <NavLink to="/" className="px-3 py-2 rounded hover:bg-gray-800">Dashboard</NavLink>
        <NavLink to="/new" className="px-3 py-2 rounded hover:bg-gray-800">New Project</NavLink>
        <NavLink to="/settings" className="px-3 py-2 rounded hover:bg-gray-800">Settings</NavLink>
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
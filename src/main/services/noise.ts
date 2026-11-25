const SKIP_DIRS = new Set([
  'node_modules','.git','.hg','.svn','dist','build','out','.next','.nuxt','.cache','coverage',
  'vendor','vendors','__pycache__','.venv','venv','target','bin','obj','.idea','.vscode',
  'tmp','temp','logs','fixtures','__tests__','test','tests','spec','specs'
])
const SKIP_EXT = new Set(['.png','.jpg','.jpeg','.gif','.svg','.ico','.pdf','.zip','.tar','.gz','.mp4','.mp3','.woff','.woff2','.ttf','.eot','.lock','.map','.min.js','.min.css'])
const MAX_SIZE = 512 * 1024

export function shouldSkipPath(rel: string): boolean {
  const parts = rel.split('/')
  if (parts.some(p => SKIP_DIRS.has(p))) return true
  const base = parts[parts.length-1].toLowerCase()
  for (const ext of SKIP_EXT) if (base.endsWith(ext)) return true
  return false
}

export function isTextFile(size: number): boolean {
  return size <= MAX_SIZE
}
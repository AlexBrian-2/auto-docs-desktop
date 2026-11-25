import { readdirSync, statSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { shouldSkipPath, isTextFile } from './noise'
import { detectLanguage } from './lang'
import { scrub } from './scrub'
import { randomUUID } from 'node:crypto'

export interface IngestedFile { id: string; path: string; rel: string; language: string; content: string; size: number }

export function walkDir(root: string): IngestedFile[] {
  const out: IngestedFile[] = []
  function walk(dir: string) {
    let entries: string[]
    try { entries = readdirSync(dir) } catch { return }
    for (const name of entries) {
      const full = join(dir, name)
      let st
      try { st = statSync(full) } catch { continue }
      const rel = relative(root, full)
      if (shouldSkipPath(rel)) continue
      if (st.isDirectory()) walk(full)
      else if (st.isFile()) {
        if (!isTextFile(st.size)) continue
        let buf: Buffer
        try { buf = readFileSync(full) } catch { continue }
        // binary check
        if (buf.includes(0)) continue
        const content = scrub(buf.toString('utf8'))
        out.push({ id: randomUUID(), path: full, rel, language: detectLanguage(full), content, size: st.size })
      }
    }
  }
  walk(root)
  return out
}

export async function cloneRepo(url: string, dest: string): Promise<void> {
  const { execFile } = await import('node:child_process')
  const { promisify } = await import('node:util')
  const run = promisify(execFile)
  await run('git', ['clone', '--depth', '1', url, dest])
}
import { randomUUID } from 'node:crypto'

export interface Chunk { id: string; filePath: string; startLine: number; endLine: number; text: string; embedding: number[] }

export function chunkFile(filePath: string, code: string, size = 60, overlap = 10): { filePath: string; startLine: number; endLine: number; text: string }[] {
  const lines = code.split('\n')
  const out: any[] = []
  let i = 0
  while (i < lines.length) {
    const end = Math.min(i + size, lines.length)
    out.push({ filePath, startLine: i + 1, endLine: end, text: lines.slice(i, end).join('\n') })
    if (end >= lines.length) break
    i += size - overlap
  }
  return out
}

export function cosine(a: number[], b: number[]): number {
  let dot = 0, na = 0, nb = 0
  const n = Math.min(a.length, b.length)
  for (let i = 0; i < n; i++) { dot += a[i]*b[i]; na += a[i]*a[i]; nb += b[i]*b[i] }
  if (na === 0 || nb === 0) return 0
  return dot / (Math.sqrt(na) * Math.sqrt(nb))
}

export async function embed(texts: string[], settings: any): Promise<number[][]> {
  const { apiKey, baseUrl, embeddingModel } = settings
  if (apiKey || baseUrl) {
    const url = (baseUrl || 'https://api.openai.com/v1').replace(/\/$/, '') + '/embeddings'
    const headers: any = { 'Content-Type': 'application/json' }
    if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`
    // batch
    const batchSize = 64
    const results: number[][] = []
    for (let i = 0; i < texts.length; i += batchSize) {
      const batch = texts.slice(i, i + batchSize)
      const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify({ model: embeddingModel || 'text-embedding-3-small', input: batch }) })
      if (!res.ok) throw new Error(`embed failed: ${res.status} ${await res.text()}`)
      const data: any = await res.json()
      for (const d of data.data) results.push(d.embedding)
    }
    return results
  }
  // fallback: simple hashed bag-of-words
  return texts.map(t => hashEmbed(t))
}

function hashEmbed(text: string, dim = 256): number[] {
  const v = new Array(dim).fill(0)
  const tokens = text.toLowerCase().split(/[^a-z0-9_]+/).filter(Boolean)
  for (const tok of tokens) {
    let h = 0
    for (let i = 0; i < tok.length; i++) h = (h * 31 + tok.charCodeAt(i)) >>> 0
    v[h % dim] += 1
  }
  // normalize
  let n = 0
  for (const x of v) n += x*x
  n = Math.sqrt(n) || 1
  return v.map(x => x / n)
}

export function searchChunks(chunks: Chunk[], query: string, qEmb: number[], k = 8): Chunk[] {
  const scored = chunks.map(c => ({ c, s: cosine(c.embedding, qEmb) }))
  scored.sort((a,b) => b.s - a.s)
  return scored.slice(0, k).map(x => x.c)
}
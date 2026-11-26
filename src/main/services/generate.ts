import { getFiles, getSymbols, getExportedSymbols, getChunks, replaceChunks, getDocs, insertDoc, getReview, insertReview } from './store'
import { chat } from './llm'
import { chunkFile, searchChunks, embed, cosine } from './rag'
import { parseByLanguage } from './parse'
import { randomUUID } from 'node:crypto'

export interface GenOpts { types: string[]; audience?: string; tone?: string }

const SYSTEM = (audience: string, tone: string) => `You are a senior technical writer and domain expert. Audience: ${audience}. Tone: ${tone}. Always ground claims in provided code context. Include citations as (file:line). Be accurate; never invent APIs.`

export async function runGeneration(projectId: string, settings: any, opts: GenOpts, emit: (e: any) => void) {
  const files = getFiles(projectId)
  const symbols = getSymbols(projectId)
  const exportedSyms = getExportedSymbols(projectId)

  // build chunks + embeddings if not present
  let chunks = getChunks(projectId)
  if (chunks.length === 0) {
    emit({ stage: 'chunking', message: 'Chunking codebase' })
    const allChunks: any[] = []
    for (const f of files) {
      for (const c of chunkFile(f.path, f.content)) allChunks.push({ id: randomUUID(), projectId, filePath: f.path, startLine: c.startLine, endLine: c.endLine, text: c.text, embedding: null })
    }
    emit({ stage: 'embedding', message: `Embedding ${allChunks.length} chunks` })
    const embs = await embed(allChunks.map(c => c.text), settings)
    allChunks.forEach((c, i) => { c.embedding = JSON.stringify(embs[i]) })
    replaceChunks(projectId, allChunks)
    chunks = getChunks(projectId)
  }
  const parsedChunks = chunks.map(c => ({ ...c, embedding: JSON.parse(c.embedding) }))

  const audience = opts.audience || 'developers'
  const tone = opts.tone || 'professional, concise'

  const results: any[] = []

  // helper to retrieve context
  async function retrieve(query: string, k = 10) {
    const [q] = await embed([query], settings)
    return searchChunks(parsedChunks as any, query, q, k)
  }

  // 1. Code-understanding agent: produce a project summary JSON
  emit({ stage: 'analyze', message: 'Code-understanding agent analyzing' })
  const fileTree = files.map(f => f.path).slice(0, 200).join('\n')
  const topSymbols = exportedSyms.slice(0, 80).map(s => `${s.filePath}:${s.startLine} ${s.kind} ${s.name}`).join('\n')
  const analysisCtx = (await retrieve('project overview architecture entry points', 12)).map(c => `--- ${c.filePath}:${c.startLine}-${c.endLine}\n${c.text}`).join('\n\n')
  const analysisPrompt = `Analyze this codebase and return JSON with keys: projectName, description, languages, entryPoints, architecture, keyModules (array of {name,purpose}), publicApiSummary, dependencies. 
File tree (sample):
${fileTree}
Top exported symbols:
${topSymbols}
Context:
${analysisCtx}`
  let analysis: any = {}
  try {
    const raw = await chat(settings, [{ role: 'system', content: SYSTEM(audience, tone) }, { role: 'user', content: analysisPrompt }], { json: true })
    analysis = JSON.parse(raw)
  } catch (e) {
    analysis = { projectName: 'Project', description: '', languages: [], entryPoints: [], architecture: '', keyModules: [], publicApiSummary: '', dependencies: [] }
  }

  let types = opts.types.length ? opts.types : ['readme', 'architecture', 'api', 'runbook']
  // intelligent template suppression
  if (exportedSyms.length === 0) types = types.filter(t => t !== 'api')
  if (files.filter(f => /error|throw|catch/i.test(f.content)).length === 0) types = types.filter(t => t !== 'runbook')

  // 2. Writer agent per doc type
  for (const type of types) {
    emit({ stage: 'generate', message: `Generating ${type}` })
    const ctx = (await retrieve(typeSpecificQuery(type), 14)).map(c => `--- ${c.filePath}:${c.startLine}-${c.endLine}\n${c.text}`).join('\n\n')
    const prompt = buildPrompt(type, analysis, exportedSyms, ctx, audience, tone)
    const content = await chat(settings, [{ role: 'system', content: SYSTEM(audience, tone) }, { role: 'user', content: prompt }])
    const id = randomUUID()
    const confidence = estimateConfidence(content, exportedSyms)
    insertDoc({ id, projectId, type, title: titleFor(type, analysis), content, confidence, status: 'draft', createdAt: new Date().toISOString() })
    results.push({ id, type, title: titleFor(type, analysis), content, confidence })
    // review queue for low confidence
    if (confidence < 0.7) {
      insertReview({ id: randomUUID(), projectId, docId: id, section: type, reason: 'Low confidence generation', content: content.slice(0, 500), status: 'pending' })
    }
  }

  // 3. Fact-checker pass: validate exported symbol names mentioned
  emit({ stage: 'validate', message: 'Fact-checking pass' })
  const factPrompt = `Given the generated docs and the list of actual exported symbols, identify any documented symbol/endpoint/parameter that does not exist in the list. Return JSON {issues:[{docType,symbol,reason}]}. Exported symbols:\n${exportedSyms.map(s=>s.name).join(', ')}\nDocs:\n${results.map(r=>`[${r.type}]\n${r.content}`).join('\n\n').slice(0,12000)}`
  let issues: any[] = []
  try {
    const raw = await chat(settings, [{ role: 'system', content: 'You are a strict fact-checker.' }, { role: 'user', content: factPrompt }], { json: true })
    issues = JSON.parse(raw).issues || []
  } catch { issues = [] }
  for (const iss of issues) {
    const r = results.find(x => x.type === iss.docType)
    if (r) {
      insertReview({ id: randomUUID(), projectId, docId: r.id, section: iss.symbol || iss.docType, reason: iss.reason || 'Fact-check issue', content: '', status: 'pending' })
    }
  }

  // citation anchoring: ensure docs reference files; (best effort, already in prompt)
  emit({ stage: 'done', message: 'Generation complete' })
  return results
}

function typeSpecificQuery(type: string): string {
  switch (type) {
    case 'readme': return 'README overview getting started installation usage'
    case 'architecture': return 'architecture modules components data flow'
    case 'api': return 'public API exports functions classes endpoints'
    case 'runbook': return 'error handling logging deployment runbook'
    case 'security': return 'authentication authorization security data handling'
    default: return type
  }
}

function titleFor(type: string, analysis: any): string {
  const name = analysis?.projectName || 'Project'
  const map: any = { readme: `${name} — README`, architecture: `${name} — Architecture`, api: `${name} — API Reference`, runbook: `${name} — Runbook`, security: `${name} — Security` }
  return map[type] || `${name} — ${type}`
}

function buildPrompt(type: string, analysis: any, syms: any[], ctx: string, audience: string, tone: string): string {
  const symList = syms.slice(0, 120).map(s => `${s.filePath}:${s.startLine} ${s.kind} ${s.name}${s.signature ? ' — ' + s.signature : ''}`).join('\n')
  const base = `Project analysis: ${JSON.stringify(analysis).slice(0, 4000)}\n\nExported symbols:\n${symList}\n\nRelevant code:\n${ctx}\n\n`
  switch (type) {
    case 'readme':
      return base + `Write a comprehensive README.md with: title, description, features, prerequisites, installation, usage, configuration, project structure, contributing, license. Use headings. Include citations (file:line) for key claims.`
    case 'architecture':
      return base + `Write an architecture overview with: system purpose, high-level diagram in Mermaid (flowchart), module breakdown, data flow, key design decisions, dependencies. Include a Mermaid diagram.`
    case 'api':
      return base + `Write an API reference documenting each exported symbol: name, kind, location, signature, description, parameters, returns. Group by file. Include parameter tables.`
    case 'runbook':
      return base + `Write an operational runbook: deployment steps, environment variables, error handling patterns found in code, troubleshooting, monitoring/logging.`
    case 'security':
      return base + `Write security documentation: auth flows, data handling, secret management, input validation, dependency risks.`
    default:
      return base + `Write documentation for ${type}.`
  }
}

function estimateConfidence(content: string, syms: any[]): number {
  if (!content || content.length < 200) return 0.4
  // heuristic: ratio of cited symbols present
  const names = syms.map(s => s.name)
  const hits = names.filter(n => content.includes(n)).length
  const ratio = names.length ? hits / Math.min(names.length, 20) : 0.5
  return Math.min(0.95, 0.5 + ratio * 0.4)
}
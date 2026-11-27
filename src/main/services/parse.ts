import * as parser from '@babel/parser'
const traverse: any = require('@babel/traverse').default
import * as t from '@babel/types'
import { randomUUID } from 'node:crypto'

export interface Symbol { id: string; filePath: string; name: string; kind: string; signature: string; startLine: number; endLine: number; exported: boolean }

export function parseJsTs(filePath: string, code: string): Symbol[] {
  const syms: Symbol[] = []
  let ast
  try {
    ast = parser.parse(code, { sourceType: 'module', plugins: ['typescript','jsx','decorators-legacy','classProperties','optionalChaining','nullishCoalescingOperator'] })
  } catch {
    try { ast = parser.parse(code, { sourceType: 'script', plugins: ['typescript','jsx'] }) } catch { return syms }
  }
  traverse(ast, {
    FunctionDeclaration(p: any) {
      const n = p.node.id?.name
      if (n) syms.push(mk(filePath, n, 'function', p.node, code))
    },
    ClassDeclaration(p: any) {
      const n = p.node.id?.name
      if (n) syms.push(mk(filePath, n, 'class', p.node, code))
    },
    VariableDeclarator(p: any) {
      if (t.isIdentifier(p.node.id) && (t.isArrowFunctionExpression(p.node.init) || t.isFunctionExpression(p.node.init))) {
        syms.push(mk(filePath, p.node.id.name, 'function', p.node, code))
      }
    },
    TSInterfaceDeclaration(p: any) { syms.push(mk(filePath, p.node.id.name, 'interface', p.node, code)) },
    TSTypeAliasDeclaration(p: any) { syms.push(mk(filePath, p.node.id.name, 'type', p.node, code)) },
    ExportNamedDeclaration(p: any) {
      // mark exported symbols by name already added; best-effort: add export flag later
    }
  })
  // mark exported: naive re-scan
  const exportedNames = new Set<string>()
  traverse(ast, {
    ExportNamedDeclaration(p: any) {
      if (p.node.declaration) {
        if (t.isFunctionDeclaration(p.node.declaration) && p.node.declaration.id) exportedNames.add(p.node.declaration.id.name)
        if (t.isClassDeclaration(p.node.declaration) && p.node.declaration.id) exportedNames.add(p.node.declaration.id.name)
        if (t.isVariableDeclaration(p.node.declaration)) p.node.declaration.declarations .forEach((d: any) => { if (t.isIdentifier(d.id)) exportedNames.add(d.id.name) })
      }
      if (p.node.specifiers) p.node.specifiers.forEach((s: any) => { if (t.isExportSpecifier(s) && t.isIdentifier(s.exported)) exportedNames.add(s.exported.name) })
    },
    ExportDefaultDeclaration(p: any) { if (t.isIdentifier(p.node.declaration)) exportedNames.add(p.node.declaration.name + ':default') }
  })
  for (const s of syms) s.exported = exportedNames.has(s.name)
  return syms
}

function mk(filePath: string, name: string, kind: string, node: any, code: string): Symbol {
  const start = node.loc?.start?.line || 0
  const end = node.loc?.end?.line || start
  const lines = code.split('\n').slice(start-1, start).join(' ').trim()
  return { id: randomUUID(), filePath, name, kind, signature: lines.slice(0, 200), startLine: start, endLine: end, exported: false }
}

export function parsePython(filePath: string, code: string): Symbol[] {
  const syms: Symbol[] = []
  const lines = code.split('\n')
  lines.forEach((l, i) => {
    const m = l.match(/^\s*(?:async\s+)?def\s+(\w+)\s*\(([^)]*)\)/)
    if (m) syms.push({ id: randomUUID(), filePath, name: m[1], kind: 'function', signature: `def ${m[1]}(${m[2]})`, startLine: i+1, endLine: i+1, exported: !m[1].startsWith('_') })
    const c = l.match(/^\s*class\s+(\w+)/)
    if (c) syms.push({ id: randomUUID(), filePath, name: c[1], kind: 'class', signature: `class ${c[1]}`, startLine: i+1, endLine: i+1, exported: !c[1].startsWith('_') })
  })
  return syms
}

export function parseByLanguage(filePath: string, lang: string, code: string): Symbol[] {
  if (lang === 'typescript' || lang === 'javascript') return parseJsTs(filePath, code)
  if (lang === 'python') return parsePython(filePath, code)
  return []
}
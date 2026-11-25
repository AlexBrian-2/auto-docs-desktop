const EXT: Record<string, string> = {
  '.ts': 'typescript', '.tsx': 'typescript', '.js': 'javascript', '.jsx': 'javascript', '.mjs': 'javascript', '.cjs': 'javascript',
  '.py': 'python', '.go': 'go', '.rs': 'rust', '.java': 'java', '.kt': 'kotlin', '.cs': 'csharp',
  '.rb': 'ruby', '.php': 'php', '.swift': 'swift', '.c': 'c', '.cpp': 'cpp', '.h': 'c', '.hpp': 'cpp',
  '.yaml': 'yaml', '.yml': 'yaml', '.json': 'json', '.toml': 'toml', '.xml': 'xml',
  '.sql': 'sql', '.graphql': 'graphql', '.gql': 'graphql', '.tf': 'terraform', '.hcl': 'terraform',
  '.md': 'markdown', '.mdx': 'markdown', '.html': 'html', '.css': 'css', '.scss': 'scss',
  '.sh': 'shell', '.bash': 'shell', '.dockerfile': 'docker', '.proto': 'protobuf'
}

export function detectLanguage(filePath: string): string {
  const base = filePath.split('/').pop() || ''
  if (base.toLowerCase() === 'dockerfile') return 'docker'
  const i = base.lastIndexOf('.')
  if (i < 0) return 'text'
  const ext = base.slice(i).toLowerCase()
  return EXT[ext] || 'text'
}

export const CODE_LANGS = new Set(['typescript','javascript','python','go','rust','java','kotlin','csharp','ruby','php','swift','c','cpp'])
export const CONFIG_LANGS = new Set(['yaml','json','toml','xml','terraform','graphql','sql','protobuf'])
import fs from 'node:fs'
import path from 'node:path'
import type { RepoFile, TodoItem, TodoKind } from '../src/types'

// Extensions worth reading line-by-line for TODO markers.
const SCANNABLE_EXT = new Set([
  '.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs',
  '.py', '.rb', '.go', '.rs', '.java', '.kt', '.kts',
  '.c', '.h', '.cpp', '.cc', '.hpp', '.cs', '.m', '.mm',
  '.php', '.swift', '.scala', '.dart', '.lua', '.r',
  '.sh', '.bash', '.zsh', '.fish',
  '.css', '.scss', '.sass', '.less',
  '.html', '.vue', '.svelte', '.astro',
  '.md', '.mdx', '.txt',
  '.json', '.yml', '.yaml', '.toml', '.sql', '.graphql', '.gql', '.prisma',
])

// Only treat a marker as an open loop when it follows a comment opener, so we
// don't flag the word "TODO" inside prose, string literals, or spec docs that
// merely enumerate the keywords. Recognized openers cover the languages we read:
//   //  /*   * (jsdoc continuation)   #   <!--   --  (SQL)   ;  (lisp/ini/asm)
const TODO_RE =
  /(?:^\s*\*|\/\/+|\/\*+|#+|<!--|--|;+)\s*(TODO|FIXME|HACK|XXX)\b[:\s-]*(.*)/

const NUL = String.fromCharCode(0)
const MAX_FILE_BYTES = 512 * 1024
const MAX_TODOS = 600
const MAX_LINES_PER_FILE = 8000

/** Scan eligible files for TODO / FIXME / HACK / XXX comments. */
export function scanTodos(files: RepoFile[], root: string): TodoItem[] {
  const todos: TodoItem[] = []

  for (const file of files) {
    if (todos.length >= MAX_TODOS) break
    if (!SCANNABLE_EXT.has(file.ext)) continue
    if (file.size > MAX_FILE_BYTES || file.size === 0) continue

    let content: string
    try {
      content = fs.readFileSync(path.join(root, file.path), 'utf8')
    } catch {
      continue
    }
    // Skip anything that looks binary (NUL byte present).
    if (content.indexOf(NUL) !== -1) continue

    const lines = content.split('\n')
    const lineCount = Math.min(lines.length, MAX_LINES_PER_FILE)
    for (let i = 0; i < lineCount; i++) {
      const match = TODO_RE.exec(lines[i])
      if (!match) continue
      const text = match[2].trim().replace(/\s*\*\/\s*$/, '').slice(0, 200)
      todos.push({
        kind: match[1].toUpperCase() as TodoKind,
        file: file.path,
        line: i + 1,
        text,
      })
      if (todos.length >= MAX_TODOS) break
    }
  }

  return todos
}

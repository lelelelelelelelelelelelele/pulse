import fs from 'node:fs'
import path from 'node:path'
import type { RepoFile } from '../src/types'

// Directories we never descend into. Lockfiles are kept as metadata only
// (see isLockfile) but their giant contents are never read.
const IGNORED_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  'build',
  'coverage',
  '.next',
  '.nuxt',
  '.svelte-kit',
  '.cache',
  '.turbo',
  '.parcel-cache',
  'vendor',
  'out',
  '.vite',
  '.output',
  '.idea',
  '.vscode',
  '__pycache__',
  '.pytest_cache',
  '.mypy_cache',
  'venv',
  '.venv',
  'target',
  'bin',
  'obj',
  'Pods',
])

const MAX_FILES = 6000

const TEST_RE = /(^|[./_-])(test|tests|spec|e2e|__tests__)([/._-]|$)/i
const TEST_FILE_RE = /\.(test|spec)\.[a-z0-9]+$/i

const DOC_DIR_RE = /(^|\/)(docs?|documentation)(\/|$)/i
const DOC_FILE_RE = /^(readme|changelog|contributing|license|notice|authors|code_of_conduct|security)/i

const CONFIG_FILE_RE =
  /^(package\.json|tsconfig.*\.json|jsconfig\.json|vite\.config\.[tj]s|vitest\.config\.[tj]s|webpack\.config\.[tj]s|rollup\.config\.[tj]s|babel\.config\.[tj]s|\.babelrc.*|\.eslintrc.*|eslint\.config\.[tj]s|\.prettierrc.*|prettier\.config\.[tj]s|tailwind\.config\.[tj]s|postcss\.config\.[tj]s|jest\.config\.[tj]s|\.env.*|dockerfile|docker-compose\.ya?ml|makefile|cmakelists\.txt|requirements\.txt|pyproject\.toml|setup\.py|setup\.cfg|cargo\.toml|go\.mod|pom\.xml|build\.gradle.*|\.gitignore|\.dockerignore|\.editorconfig|netlify\.toml|vercel\.json|nodemon\.json|procfile)$/i

const CONFIG_EXT = new Set(['.config.js', '.config.ts'])

function isTestPath(rel: string): boolean {
  return TEST_FILE_RE.test(rel) || TEST_RE.test(rel)
}

function isDocPath(rel: string, base: string): boolean {
  return DOC_DIR_RE.test(rel) || DOC_FILE_RE.test(base)
}

function isConfigPath(base: string, ext: string): boolean {
  if (CONFIG_FILE_RE.test(base)) return true
  // *.config.* (e.g. astro.config.mjs)
  if (/\.config\.[a-z0-9]+$/i.test(base)) return true
  return CONFIG_EXT.has(ext)
}

export interface WalkResult {
  files: RepoFile[]
  truncated: boolean
}

/** Recursively collect repo files, skipping noise directories and capping count. */
export function walkRepo(root: string): WalkResult {
  const files: RepoFile[] = []
  let truncated = false

  const stack: string[] = [root]
  while (stack.length > 0) {
    if (files.length >= MAX_FILES) {
      truncated = true
      break
    }
    const dir = stack.pop() as string
    let entries: fs.Dirent[]
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true })
    } catch {
      continue
    }

    for (const entry of entries) {
      const full = path.join(dir, entry.name)
      if (entry.isSymbolicLink()) continue
      if (entry.isDirectory()) {
        if (IGNORED_DIRS.has(entry.name)) continue
        if (entry.name.startsWith('.') && entry.name !== '.github') continue
        stack.push(full)
        continue
      }
      if (!entry.isFile()) continue
      if (files.length >= MAX_FILES) {
        truncated = true
        break
      }

      const relNative = path.relative(root, full)
      const rel = relNative.split(path.sep).join('/')
      const base = entry.name.toLowerCase()
      const ext = path.extname(entry.name).toLowerCase()
      const segments = rel.split('/')
      const topFolder = segments.length > 1 ? segments[0] : '.'

      let size = 0
      try {
        size = fs.statSync(full).size
      } catch {
        /* keep size 0 */
      }

      files.push({
        path: rel,
        topFolder,
        ext,
        size,
        isTest: isTestPath(rel),
        isConfig: isConfigPath(base, ext),
        isDoc: isDocPath(rel, base),
      })
    }
  }

  files.sort((a, b) => a.path.localeCompare(b.path))
  return { files, truncated }
}

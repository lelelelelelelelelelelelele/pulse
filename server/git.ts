import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import type { GitCommit } from '../src/types'

const COMMIT_LIMIT = 80

// Unit-separator delimited record so commit subjects can contain anything.
const FIELD = '\x1f'
const RECORD = '\x1e'
const PRETTY = `--pretty=format:${RECORD}%H${FIELD}%an${FIELD}%ad${FIELD}%s`

export function isGitRepo(root: string): boolean {
  try {
    // `.git` is a directory in normal clones, but a file (with a gitdir
    // pointer) in worktrees and submodules — accept either.
    const stat = fs.statSync(path.join(root, '.git'))
    return stat.isDirectory() || stat.isFile()
  } catch {
    return false
  }
}

/**
 * Read recent commits with the files they touched via `git log --name-only`.
 * Degrades to an empty list if git is unavailable or the folder is not a repo.
 */
export function getGitCommits(root: string): GitCommit[] {
  if (!isGitRepo(root)) return []

  let raw: string
  try {
    raw = execFileSync(
      'git',
      [
        'log',
        `-n${COMMIT_LIMIT}`,
        '--no-merges',
        '--date=short',
        '--name-only',
        PRETTY,
      ],
      {
        cwd: root,
        encoding: 'utf8',
        maxBuffer: 32 * 1024 * 1024,
        stdio: ['ignore', 'pipe', 'ignore'],
        timeout: 8000,
      },
    )
  } catch {
    return []
  }

  const commits: GitCommit[] = []
  const records = raw.split(RECORD)
  for (const record of records) {
    const trimmed = record.replace(/^\n+/, '')
    if (!trimmed) continue
    const newlineIdx = trimmed.indexOf('\n')
    const headerLine = newlineIdx === -1 ? trimmed : trimmed.slice(0, newlineIdx)
    const body = newlineIdx === -1 ? '' : trimmed.slice(newlineIdx + 1)
    const [hash, author, date, ...subjectParts] = headerLine.split(FIELD)
    if (!hash) continue
    const files = body
      .split('\n')
      .map((f) => f.trim())
      .filter(Boolean)

    commits.push({
      hash,
      shortHash: hash.slice(0, 7),
      author: author ?? 'unknown',
      date: date ?? '',
      subject: subjectParts.join(FIELD) || '(no message)',
      files,
    })
  }

  return commits
}

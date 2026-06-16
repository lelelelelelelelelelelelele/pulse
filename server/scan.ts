import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import type { RepoScan } from '../src/types'
import { walkRepo } from './walk'
import { getGitCommits, isGitRepo } from './git'
import { scanTodos } from './todos'
import { buildModuleIndex, buildReport, inferEdges, inferModules } from './inference'
import { inferEpisodes, inferPatterns } from './episodes'

/** Expand a leading `~` and resolve to an absolute path. */
export function resolveRepoPath(input: string): string {
  let p = (input ?? '').trim()
  if (!p) return process.cwd()
  if (p === '~') p = os.homedir()
  else if (p.startsWith('~/')) p = path.join(os.homedir(), p.slice(2))
  return path.resolve(p)
}

export interface ScanError {
  error: string
}

/** Run a full local scan and assemble the architecture map. Never throws. */
export function scanRepository(inputPath: string): RepoScan | ScanError {
  const start = Date.now()
  const repoPath = resolveRepoPath(inputPath)

  let stat: fs.Stats
  try {
    stat = fs.statSync(repoPath)
  } catch {
    return { error: `Path not found: ${repoPath}` }
  }
  if (!stat.isDirectory()) {
    return { error: `Not a directory: ${repoPath}` }
  }

  const { files, truncated } = walkRepo(repoPath)
  const gitRepo = isGitRepo(repoPath)
  const commits = getGitCommits(repoPath)
  const todos = scanTodos(files, repoPath)

  const modules = inferModules(files, commits, todos)
  const edges = inferEdges(modules)
  const moduleIndex = buildModuleIndex(files)
  const episodes = inferEpisodes(commits, moduleIndex, modules, todos)
  const patterns = inferPatterns(episodes)
  const report = buildReport(modules, commits, todos, files.length, gitRepo, edges, episodes)

  return {
    repoPath,
    repoName: path.basename(repoPath) || repoPath,
    generatedAt: new Date().toISOString(),
    isGitRepo: gitRepo,
    scanDurationMs: Date.now() - start,
    truncated,
    files,
    commits,
    todos,
    modules,
    edges,
    episodes,
    patterns,
    report,
  }
}

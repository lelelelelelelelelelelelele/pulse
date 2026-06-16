import type { GitCommit, ProjectReport, RepoScan, RiskLevel, TestSignal } from '../types'

// A compact, localStorage-friendly snapshot of a scan — just enough to diff a
// later scan against, without storing every file path or commit body.
export interface ScanSnapshot {
  repoPath: string
  repoName: string
  generatedAt: string
  stats: ProjectReport['stats']
  commitHashes: string[]
  modules: Array<{
    id: string
    name: string
    risk: RiskLevel
    testSignal: TestSignal
    fileCount: number
    todoCount: number
  }>
}

const RISK_RANK: Record<RiskLevel, number> = { low: 1, medium: 2, high: 3 }

export function toSnapshot(scan: RepoScan): ScanSnapshot {
  return {
    repoPath: scan.repoPath,
    repoName: scan.repoName,
    generatedAt: scan.generatedAt,
    stats: scan.report.stats,
    commitHashes: scan.commits.map((c) => c.hash),
    modules: scan.modules.map((m) => ({
      id: m.id,
      name: m.name,
      risk: m.risk,
      testSignal: m.testSignal,
      fileCount: m.fileCount,
      todoCount: m.todos.length,
    })),
  }
}

const baselineKey = (repoPath: string) => `pulse:baseline:${repoPath}`

export function loadBaseline(repoPath: string): ScanSnapshot | null {
  try {
    const raw = localStorage.getItem(baselineKey(repoPath))
    return raw ? (JSON.parse(raw) as ScanSnapshot) : null
  } catch {
    return null
  }
}

export function saveBaseline(snap: ScanSnapshot): boolean {
  try {
    localStorage.setItem(baselineKey(snap.repoPath), JSON.stringify(snap))
    return true
  } catch {
    return false
  }
}

export function clearBaseline(repoPath: string): void {
  try {
    localStorage.removeItem(baselineKey(repoPath))
  } catch {
    /* ignore */
  }
}

export interface StatDelta {
  label: string
  from: number
  to: number
  delta: number
  /** true when an increase is a regression (e.g. more high-risk modules). */
  higherIsWorse: boolean
}

export interface ModuleRef {
  id: string
  name: string
  risk: RiskLevel
}

export interface RiskChange {
  id: string
  name: string
  from: RiskLevel
  to: RiskLevel
  direction: 'up' | 'down'
}

export interface TestChange {
  id: string
  name: string
  from: TestSignal
  to: TestSignal
  improved: boolean
}

export interface TodoChange {
  id: string
  name: string
  from: number
  to: number
  delta: number
}

export interface ScanDiff {
  baselineAt: string
  currentAt: string
  statDeltas: StatDelta[]
  addedModules: ModuleRef[]
  removedModules: ModuleRef[]
  riskChanges: RiskChange[]
  testChanges: TestChange[]
  todoChanges: TodoChange[]
  newCommits: GitCommit[]
  hasChanges: boolean
}

export function diffScans(baseline: ScanSnapshot, current: RepoScan): ScanDiff {
  const cur = current.report.stats
  const base = baseline.stats

  const statDeltas: StatDelta[] = [
    mkStat('Files', base.fileCount, cur.fileCount, false),
    mkStat('Modules', base.moduleCount, cur.moduleCount, false),
    mkStat('Commits', base.commitCount, cur.commitCount, false),
    mkStat('Open loops', base.todoCount, cur.todoCount, true),
    mkStat('High-risk modules', base.highRiskCount, cur.highRiskCount, true),
  ]

  const baseById = new Map(baseline.modules.map((m) => [m.id, m]))
  const curById = new Map(current.modules.map((m) => [m.id, m]))

  const addedModules: ModuleRef[] = current.modules
    .filter((m) => !baseById.has(m.id))
    .map((m) => ({ id: m.id, name: m.name, risk: m.risk }))

  const removedModules: ModuleRef[] = baseline.modules
    .filter((m) => !curById.has(m.id))
    .map((m) => ({ id: m.id, name: m.name, risk: m.risk }))

  const riskChanges: RiskChange[] = []
  const testChanges: TestChange[] = []
  const todoChanges: TodoChange[] = []

  for (const m of current.modules) {
    const b = baseById.get(m.id)
    if (!b) continue
    if (b.risk !== m.risk) {
      riskChanges.push({
        id: m.id,
        name: m.name,
        from: b.risk,
        to: m.risk,
        direction: RISK_RANK[m.risk] > RISK_RANK[b.risk] ? 'up' : 'down',
      })
    }
    if (b.testSignal !== m.testSignal) {
      testChanges.push({
        id: m.id,
        name: m.name,
        from: b.testSignal,
        to: m.testSignal,
        improved: m.testSignal === 'has-tests' && b.testSignal !== 'has-tests',
      })
    }
    const curTodo = m.todos.length
    if (b.todoCount !== curTodo) {
      todoChanges.push({ id: m.id, name: m.name, from: b.todoCount, to: curTodo, delta: curTodo - b.todoCount })
    }
  }

  const baseHashes = new Set(baseline.commitHashes)
  const newCommits = current.commits.filter((c) => !baseHashes.has(c.hash))

  const hasChanges =
    statDeltas.some((s) => s.delta !== 0) ||
    addedModules.length > 0 ||
    removedModules.length > 0 ||
    riskChanges.length > 0 ||
    testChanges.length > 0 ||
    todoChanges.length > 0 ||
    newCommits.length > 0

  return {
    baselineAt: baseline.generatedAt,
    currentAt: current.generatedAt,
    statDeltas,
    addedModules,
    removedModules,
    riskChanges,
    testChanges,
    todoChanges: todoChanges.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)),
    newCommits,
    hasChanges,
  }
}

function mkStat(label: string, from: number, to: number, higherIsWorse: boolean): StatDelta {
  return { label, from, to, delta: to - from, higherIsWorse }
}

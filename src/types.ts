// Shared data model for Project Pulse Map.
// Imported by both the local scanner (server/) and the React client (src/).
// Keep this file dependency-free so it is safe on both sides of the wire.

export type ModuleType =
  | 'frontend'
  | 'backend'
  | 'data'
  | 'shared'
  | 'test'
  | 'docs'
  | 'automation'
  | 'unknown'

// Finer-grained category used for graph wiring, icons, and copy. Several
// categories can map to the same public ModuleType (e.g. components + pages
// are both "frontend").
export type ModuleCategory =
  | 'components'
  | 'pages'
  | 'hooks'
  | 'styles'
  | 'backend'
  | 'data'
  | 'shared'
  | 'test'
  | 'docs'
  | 'automation'
  | 'config'
  | 'source'
  | 'other'

export type RiskLevel = 'low' | 'medium' | 'high'

export type TestSignal = 'has-tests' | 'missing-tests' | 'unknown'

export type TodoKind = 'TASK' | 'TODO' | 'FIXME' | 'HACK' | 'XXX'

export type TodoSource = 'task-doc' | 'code-marker'

export interface RepoFile {
  /** POSIX-style path relative to the repo root. */
  path: string
  /** First path segment (top-level folder, or '.' for root files). */
  topFolder: string
  ext: string
  size: number
  isTest: boolean
  isConfig: boolean
  isDoc: boolean
}

export interface GitCommit {
  hash: string
  shortHash: string
  author: string
  date: string
  subject: string
  /** Repo-relative paths touched by this commit (best-effort, may be empty). */
  files: string[]
}

export interface TodoItem {
  kind: TodoKind
  file: string
  line: number
  text: string
  source: TodoSource
}

export interface ProjectModule {
  id: string
  name: string
  type: ModuleType
  category: ModuleCategory
  description: string
  files: string[]
  fileCount: number
  recentCommits: GitCommit[]
  todos: TodoItem[]
  risk: RiskLevel
  riskReasons: string[]
  openLoops: string[]
  suggestedNextSteps: string[]
  testSignal: TestSignal
}

export interface ProjectEdge {
  id: string
  source: string
  target: string
  label: string
}

// ── Development Workflow Harness ──────────────────────────────────────────────
// A Development Episode is the *analysis unit* of the harness: a commit, or a
// group of related commits, that forms one coherent slice of development
// history. Commits are the anchor; episodes are what we reflect on.

export type EpisodeKind =
  | 'feature'
  | 'fix'
  | 'refactor'
  | 'docs'
  | 'test'
  | 'chore'
  | 'config'
  | 'mixed'

// Heuristic methodology signals surfaced from what an episode touched — the
// cheap, local version of the doc's `methodology_signal`.
export type MethodologySignal =
  | 'boundary-crossing'
  | 'untested-change'
  | 'open-loop-churn'
  | 'test-paired'
  | 'config-touch'
  | 'docs-only'

export interface EpisodeModuleRef {
  id: string
  name: string
}

export interface DevelopmentEpisode {
  id: string
  /** Inferred intent — the most substantial commit subject in the group. */
  title: string
  kind: EpisodeKind
  commits: GitCommit[]
  commitCount: number
  filesChanged: string[]
  fileChangedCount: number
  modulesTouched: EpisodeModuleRef[]
  /** Oldest → newest dates spanned by the episode. */
  from: string
  to: string
  author: string
  signals: MethodologySignal[]
  /** Human-readable drift / risk observations for this episode. */
  drift: string[]
  /** One-line heuristic narrative of what the episode did. */
  summary: string
}

// The doc's escalation ladder: insights default to Local; recurrence across
// projects is what earns promotion to Cross-project, then Core. "约束是挣来的."
export type PatternTier = 'local' | 'cross-project' | 'core'

export interface WorkflowPattern {
  id: string
  label: string
  /** The episode-kind sequence (or shape) this pattern matches. */
  sequence: string[]
  tier: PatternTier
  occurrences: number
  /** What the pattern means and why it matters. */
  insight: string
  /** Whether it is a healthy signal or a drift/instability signal. */
  tone: 'healthy' | 'drift' | 'neutral'
  /** For tiers above local: what evidence would earn promotion. */
  promotion?: string
}

export interface StagePlanItem {
  stage: string
  rationale: string
  active: boolean
}

export interface RiskHighlight {
  id: string
  name: string
  risk: RiskLevel
  reason: string
}

export interface ProjectReport {
  recentWork: string[]
  openLoops: {
    total: number
    byKind: Record<string, number>
    items: string[]
  }
  highestRiskModules: RiskHighlight[]
  stagePlan: StagePlanItem[]
  /** AI Coding Control Plane readout, mapped to the current scan state. */
  controlPlane: ControlPlaneStage[]
  stats: {
    fileCount: number
    moduleCount: number
    commitCount: number
    todoCount: number
    testedModules: number
    untestedCodeModules: number
    highRiskCount: number
    episodeCount: number
  }
}

// One stage of the doc's AI Coding Control Plane:
// Intent → Context → Boundary → Action → Evidence → Verdict → Memory.
export interface ControlPlaneStage {
  stage: string
  /** How well the current repo state covers this stage. */
  status: 'covered' | 'partial' | 'gap'
  detail: string
}

export interface RepoScan {
  repoPath: string
  repoName: string
  generatedAt: string
  isGitRepo: boolean
  scanDurationMs: number
  truncated: boolean
  files: RepoFile[]
  commits: GitCommit[]
  todos: TodoItem[]
  modules: ProjectModule[]
  edges: ProjectEdge[]
  episodes: DevelopmentEpisode[]
  patterns: WorkflowPattern[]
  report: ProjectReport
}

export type AgentActionId =
  | 'analyze'
  | 'plan'
  | 'find-tests'
  | 'refactor'
  | 'update-docs'

export interface AgentAction {
  id: AgentActionId
  label: string
  description: string
}

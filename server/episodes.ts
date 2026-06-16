import type {
  DevelopmentEpisode,
  EpisodeKind,
  EpisodeModuleRef,
  GitCommit,
  MethodologySignal,
  ProjectModule,
  TodoItem,
  WorkflowPattern,
} from '../src/types'

// ── Stage 1: Passive Capture ─────────────────────────────────────────────────
// Turn raw commit history into Development Episodes — the harness's analysis
// unit. A commit is the anchor; an episode is one coherent slice of work
// (often several small commits the same author landed the same day).

const CODE_TYPES = new Set(['frontend', 'backend', 'data', 'shared'])
const MAX_COMMITS_PER_EPISODE = 6
const TINY_COMMIT_FILES = 2

const KIND_PREFIX: Array<{ kind: EpisodeKind; re: RegExp }> = [
  { kind: 'feature', re: /^(feat|feature|add)\b/i },
  { kind: 'fix', re: /^(fix|bug|hotfix|patch)\b/i },
  { kind: 'refactor', re: /^(refactor|rework|cleanup)\b/i },
  { kind: 'docs', re: /^(docs?|readme)\b/i },
  { kind: 'test', re: /^(tests?|spec)\b/i },
  { kind: 'config', re: /^(build|ci|deps)\b/i },
  { kind: 'chore', re: /^(chore|style|format|lint|bump|release)\b/i },
]

const KIND_KEYWORD: Array<{ kind: EpisodeKind; re: RegExp }> = [
  { kind: 'fix', re: /\b(fix(es|ed)?|bug|regression|revert|broke|crash|hotfix)\b/i },
  { kind: 'refactor', re: /\b(refactor|rename|restructure|extract|simplif|cleanup|clean up)\b/i },
  { kind: 'test', re: /\b(test|spec|coverage)\b/i },
  { kind: 'docs', re: /\b(readme|documentation|docstring)\b/i },
  { kind: 'feature', re: /\b(add(s|ed)?|implement(s|ed)?|introduce|support|new)\b/i },
]

function classifyCommitKind(subject: string): EpisodeKind {
  const s = subject.trim()
  // Normalize conventional-commit "type(scope):" down to "type" for prefix tests.
  const head = s.replace(/^([a-z]+)\([^)]*\)/i, '$1')
  for (const { kind, re } of KIND_PREFIX) if (re.test(head)) return kind
  for (const { kind, re } of KIND_KEYWORD) if (re.test(s)) return kind
  return 'chore'
}

// Aggregate a group's commit kinds into one episode kind. A clear majority
// wins; genuine variety reads as 'mixed'.
function aggregateKind(kinds: EpisodeKind[]): EpisodeKind {
  const counts = new Map<EpisodeKind, number>()
  for (const k of kinds) counts.set(k, (counts.get(k) ?? 0) + 1)
  // Ignore 'chore' when something more meaningful is present.
  const meaningful = [...counts.entries()].filter(([k]) => k !== 'chore')
  const pool = meaningful.length > 0 ? meaningful : [...counts.entries()]
  pool.sort((a, b) => b[1] - a[1])
  if (pool.length === 0) return 'chore'
  const [topKind, topCount] = pool[0]
  const distinct = pool.filter(([, n]) => n > 0).length
  if (distinct > 1 && topCount === pool[1][1]) return 'mixed'
  return topKind
}

function dominantAuthor(commits: GitCommit[]): string {
  const counts = new Map<string, number>()
  for (const c of commits) counts.set(c.author, (counts.get(c.author) ?? 0) + 1)
  let best = commits[0]?.author ?? 'unknown'
  let bestN = 0
  for (const [author, n] of counts) if (n > bestN) ((best = author), (bestN = n))
  return best
}

function modulesOf(files: string[], index: Map<string, EpisodeModuleRef>): EpisodeModuleRef[] {
  const seen = new Map<string, EpisodeModuleRef>()
  for (const f of files) {
    const ref = index.get(f)
    if (ref && !seen.has(ref.id)) seen.set(ref.id, ref)
  }
  return [...seen.values()]
}

function pickTitle(commits: GitCommit[]): string {
  // The most substantial subject best captures the episode's intent.
  let best = commits[0]?.subject ?? '(no message)'
  for (const c of commits) {
    if (c.subject.length > best.length && c.subject !== '(no message)') best = c.subject
  }
  return best.slice(0, 140)
}

const KIND_LABEL: Record<EpisodeKind, string> = {
  feature: 'Feature work',
  fix: 'Fix',
  refactor: 'Refactor',
  docs: 'Docs',
  test: 'Tests',
  config: 'Build / config',
  chore: 'Chore',
  mixed: 'Mixed work',
}

export function inferEpisodes(
  commits: GitCommit[],
  moduleIndex: Map<string, EpisodeModuleRef>,
  modules: ProjectModule[],
  todos: TodoItem[],
): DevelopmentEpisode[] {
  if (commits.length === 0) return []

  const moduleById = new Map(modules.map((m) => [m.id, m]))
  const todoFiles = new Set(todos.map((t) => t.file))

  // Group adjacent commits (history is newest-first) into episodes.
  const buckets: GitCommit[][] = []
  for (const commit of commits) {
    const bucket = buckets[buckets.length - 1]
    if (bucket && canMerge(bucket, commit, moduleIndex)) bucket.push(commit)
    else buckets.push([commit])
  }

  return buckets.map((group, i) => {
    const filesChanged = uniq(group.flatMap((c) => c.files))
    const modulesTouched = modulesOf(filesChanged, moduleIndex)
    const kind = aggregateKind(group.map((c) => classifyCommitKind(c.subject)))
    const dates = group.map((c) => c.date).filter(Boolean).sort()
    const from = dates[0] ?? ''
    const to = dates[dates.length - 1] ?? ''

    const { signals, drift } = deriveSignals(filesChanged, modulesTouched, moduleById, todoFiles, kind)

    const moduleNames = modulesTouched.map((m) => m.name)
    const summary =
      `${KIND_LABEL[kind]} · ${group.length} commit${group.length === 1 ? '' : 's'} · ` +
      `${filesChanged.length} file${filesChanged.length === 1 ? '' : 's'}` +
      (moduleNames.length > 0 ? ` · ${moduleNames.slice(0, 3).join(', ')}` : '') +
      (moduleNames.length > 3 ? ` +${moduleNames.length - 3}` : '')

    return {
      id: `ep-${i + 1}-${group[0].shortHash}`,
      title: pickTitle(group),
      kind,
      commits: group,
      commitCount: group.length,
      filesChanged: filesChanged.slice(0, 40),
      fileChangedCount: filesChanged.length,
      modulesTouched,
      from,
      to,
      author: dominantAuthor(group),
      signals,
      drift,
      summary,
    }
  })
}

function canMerge(
  bucket: GitCommit[],
  commit: GitCommit,
  index: Map<string, EpisodeModuleRef>,
): boolean {
  if (bucket.length >= MAX_COMMITS_PER_EPISODE) return false
  const last = bucket[bucket.length - 1]
  // Only ever merge same-author work landed on the same day.
  if (last.author !== commit.author || last.date !== commit.date || !commit.date) return false
  // Merge when the work clearly continues: it overlaps modules, or one side is
  // a tiny touch-up commit (a fixup, lint, or follow-up).
  if (commit.files.length <= TINY_COMMIT_FILES || last.files.length <= TINY_COMMIT_FILES) return true
  const bucketModules = new Set(modulesOf(bucket.flatMap((c) => c.files), index).map((m) => m.id))
  const commitModules = modulesOf(commit.files, index).map((m) => m.id)
  return commitModules.some((id) => bucketModules.has(id))
}

// ── Stage 2 inputs: methodology signals + drift ──────────────────────────────

function deriveSignals(
  filesChanged: string[],
  modulesTouched: EpisodeModuleRef[],
  moduleById: Map<string, ProjectModule>,
  todoFiles: Set<string>,
  kind: EpisodeKind,
): { signals: MethodologySignal[]; drift: string[] } {
  const signals: MethodologySignal[] = []
  const drift: string[] = []

  const touched = modulesTouched
    .map((m) => moduleById.get(m.id))
    .filter((m): m is ProjectModule => Boolean(m))
  const codeModules = touched.filter((m) => CODE_TYPES.has(m.type))
  const hasTestModule = touched.some((m) => m.type === 'test')
  const docsOnly = touched.length > 0 && touched.every((m) => m.type === 'docs')

  // Blast radius counts implementation surfaces only. Incidental config/lockfile
  // and automation touches don't cross a real boundary, and pairing code with
  // tests/docs is healthy (test-paired) rather than a wide-blast change.
  const architectural = touched.filter(
    (m) =>
      m.category !== 'config' &&
      m.type !== 'automation' &&
      m.type !== 'test' &&
      m.type !== 'docs',
  )
  if (architectural.length >= 4) {
    signals.push('boundary-crossing')
    drift.push(`Wide blast radius — one episode spanned ${architectural.length} implementation modules.`)
  }

  const untested = codeModules.filter((m) => m.testSignal === 'missing-tests')
  if (untested.length > 0 && kind !== 'docs' && kind !== 'test') {
    signals.push('untested-change')
    drift.push(
      `Changed code in module${untested.length === 1 ? '' : 's'} without tests: ` +
        `${untested.map((m) => m.name).join(', ')}.`,
    )
  }

  if (filesChanged.some((f) => todoFiles.has(f))) {
    signals.push('open-loop-churn')
    drift.push('Edited files that still carry open TODO / FIXME markers.')
  }

  if (hasTestModule && codeModules.length > 0) {
    signals.push('test-paired')
  }

  if (touched.some((m) => m.category === 'config' || m.type === 'automation')) {
    signals.push('config-touch')
  }

  if (docsOnly) signals.push('docs-only')

  return { signals, drift }
}

// ── Stage 3: workflow patterns + promotion ladder ─────────────────────────────
// Patterns surface from recurrence. Per the doc's "约束是挣来的", everything we
// can see in a single repo is a *Local* pattern; Cross-project and Core sit on
// the ladder as promotion targets that need evidence from a second project.

function shareModule(a: DevelopmentEpisode, b: DevelopmentEpisode): boolean {
  const ids = new Set(a.modulesTouched.map((m) => m.id))
  return b.modulesTouched.some((m) => ids.has(m.id))
}

export function inferPatterns(episodes: DevelopmentEpisode[]): WorkflowPattern[] {
  const patterns: WorkflowPattern[] = []
  // Analyze in chronological order (oldest → newest).
  const chrono = [...episodes].reverse()

  let fixOnFix = 0
  let shipThenPatch = 0
  for (let i = 1; i < chrono.length; i++) {
    const prev = chrono[i - 1]
    const cur = chrono[i]
    if (cur.kind === 'fix' && prev.kind === 'fix' && shareModule(prev, cur)) fixOnFix++
    if (cur.kind === 'fix' && prev.kind === 'feature' && shareModule(prev, cur)) shipThenPatch++
  }

  const testPaired = episodes.filter((e) => e.signals.includes('test-paired')).length
  const untestedVelocity = episodes.filter((e) => e.signals.includes('untested-change')).length
  const refactorNoTests = episodes.filter(
    (e) => e.kind === 'refactor' && !e.signals.includes('test-paired'),
  ).length

  // Detected Local patterns (only surface ones that actually fired).
  if (fixOnFix > 0) {
    patterns.push({
      id: 'fix-on-fix',
      label: 'Fix-on-fix instability',
      sequence: ['fix', 'fix'],
      tier: 'local',
      occurrences: fixOnFix,
      tone: 'drift',
      insight:
        'Consecutive fixes hit the same module(s) — a sign the first fix did not close the loop. Candidate for a regression test before the next change.',
    })
  }
  if (shipThenPatch > 0) {
    patterns.push({
      id: 'ship-then-patch',
      label: 'Ship-then-patch',
      sequence: ['feature', 'fix'],
      tier: 'local',
      occurrences: shipThenPatch,
      tone: 'drift',
      insight:
        'Features were followed by fixes on the same module — acceptance criteria likely under-specified at plan time. Tighten the Intent Contract before execution.',
    })
  }
  if (untestedVelocity >= 3) {
    patterns.push({
      id: 'untested-velocity',
      label: 'Untested velocity',
      sequence: ['change', 'no-test'],
      tier: 'local',
      occurrences: untestedVelocity,
      tone: 'drift',
      insight:
        'Repeated code changes landed in modules without tests. Evidence is the missing control-plane stage here.',
    })
  }
  if (refactorNoTests > 0) {
    patterns.push({
      id: 'refactor-without-tests',
      label: 'Refactor without a safety net',
      sequence: ['refactor', 'no-test'],
      tier: 'local',
      occurrences: refactorNoTests,
      tone: 'drift',
      insight:
        'Refactors landed without paired tests — behavior preservation is unverified. Add characterization tests first.',
    })
  }
  if (testPaired > 0) {
    patterns.push({
      id: 'test-after-change',
      label: 'Change paired with tests',
      sequence: ['change', 'test'],
      tier: 'local',
      occurrences: testPaired,
      tone: 'healthy',
      insight:
        'Code changes shipped alongside tests — the healthy execute → verify shape. This is the local seed of a cross-project protocol.',
    })
  }

  // The promotion ladder, always shown so the telos stays visible: a single
  // repo cannot earn Cross-project / Core status on its own.
  patterns.push({
    id: 'execute-verify-report',
    label: 'execute → verify → report',
    sequence: ['execute', 'verify', 'report'],
    tier: 'cross-project',
    // Occurrences stay 0: a single repo cannot earn cross-project status
    // (约束是挣来的). The local seed is the 'test-after-change' pattern above;
    // counting it here would falsely imply cross-project validation.
    occurrences: 0,
    tone: 'neutral',
    insight:
      testPaired > 0
        ? `The recurring spine of AI-native development. Seen locally ${testPaired}× as change-paired-with-tests; promote once a second project shows the same shape.`
        : 'The recurring spine of AI-native development. Promote once two projects show the same change → verify shape.',
    promotion: 'Needs the same pattern in another project before it hardens.',
  })
  patterns.push({
    id: 'control-plane-protocol',
    label: 'Intent → Context → Boundary → Action → Evidence → Verdict → Memory',
    sequence: ['intent', 'context', 'boundary', 'action', 'evidence', 'verdict', 'memory'],
    tier: 'core',
    occurrences: 0,
    tone: 'neutral',
    insight:
      'The AI Coding Control Plane protocol. A Core Protocol is earned, not assumed — it formalizes only after cross-project recurrence.',
    promotion: 'Earned only after cross-project recurrence (约束是挣来的).',
  })

  return patterns
}

// ── helpers ───────────────────────────────────────────────────────────────────

function uniq(items: string[]): string[] {
  return [...new Set(items)]
}

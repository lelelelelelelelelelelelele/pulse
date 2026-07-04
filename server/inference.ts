import type {
  ControlPlaneStage,
  DevelopmentEpisode,
  EpisodeModuleRef,
  GitCommit,
  ModuleCategory,
  ModuleType,
  ProjectEdge,
  ProjectModule,
  ProjectReport,
  RepoFile,
  RiskLevel,
  StagePlanItem,
  TestSignal,
  TodoItem,
} from '../src/types'

// ── Category classification ─────────────────────────────────────────────────

// Folder keywords → category, checked against directory segments only so files
// like `api.ts` or `utils.ts` are not misclassified by their basename.
const FOLDER_RULES: Array<{ category: ModuleCategory; keywords: string[] }> = [
  { category: 'components', keywords: ['components', 'widgets', 'elements'] },
  { category: 'pages', keywords: ['pages', 'routes', 'views', 'screens', 'app'] },
  { category: 'hooks', keywords: ['hooks'] },
  { category: 'styles', keywords: ['styles', 'css', 'scss', 'theme', 'themes'] },
  {
    category: 'backend',
    keywords: [
      'api', 'server', 'backend', 'controllers', 'handlers', 'endpoints',
      'trpc', 'graphql', 'middleware', 'routers',
    ],
  },
  {
    category: 'data',
    keywords: [
      'db', 'database', 'prisma', 'models', 'migrations', 'schema', 'schemas',
      'entities', 'repositories', 'repository', 'dao', 'orm', 'datastore', 'seeds',
    ],
  },
  {
    category: 'shared',
    keywords: ['lib', 'libs', 'utils', 'util', 'shared', 'helpers', 'common', 'core', 'constants'],
  },
  {
    category: 'automation',
    keywords: [
      'scripts', 'tools', 'tooling', 'bin', 'automation', 'ci', '.github',
      'workflows', 'infra', 'ops', 'deploy', 'deployment',
    ],
  },
]

const CATEGORY_META: Record<
  ModuleCategory,
  { name: string; type: ModuleType; description: string }
> = {
  components: { name: 'Components', type: 'frontend', description: 'UI building blocks and presentational components.' },
  pages: { name: 'Routes / Pages', type: 'frontend', description: 'Top-level routes, pages, and view composition.' },
  hooks: { name: 'Hooks', type: 'frontend', description: 'Reusable hooks and stateful client logic.' },
  styles: { name: 'Styles', type: 'frontend', description: 'Styling, theming, and design tokens.' },
  backend: { name: 'Backend API', type: 'backend', description: 'Server endpoints, request handling, and business logic.' },
  data: { name: 'Data Layer', type: 'data', description: 'Database access, models, schema, and migrations.' },
  shared: { name: 'Shared Utilities', type: 'shared', description: 'Cross-cutting helpers, libraries, and utilities.' },
  test: { name: 'Tests', type: 'test', description: 'Automated tests and specs.' },
  docs: { name: 'Documentation', type: 'docs', description: 'Project docs, README, and references.' },
  automation: { name: 'Scripts / Automation', type: 'automation', description: 'Build scripts, tooling, and CI automation.' },
  config: { name: 'Project Config', type: 'automation', description: 'Build, lint, and environment configuration.' },
  source: { name: 'Application Source', type: 'unknown', description: 'Application entry points and top-level source.' },
  other: { name: 'Other', type: 'unknown', description: 'Additional project files.' },
}

const CODE_TYPES = new Set<ModuleType>(['frontend', 'backend', 'data', 'shared'])
const TOKEN_STOPLIST = new Set(['src', 'index', 'app', 'lib', 'main', 'test', 'tests', 'spec'])

function classify(file: RepoFile): { category: ModuleCategory; groupKey: string } {
  if (file.isTest) return { category: 'test', groupKey: 'test' }
  if (file.isDoc) return { category: 'docs', groupKey: 'docs' }

  const segments = file.path.split('/')
  const dirSegments = segments.slice(0, -1).map((s) => s.toLowerCase())
  for (const rule of FOLDER_RULES) {
    if (dirSegments.some((seg) => rule.keywords.includes(seg))) {
      return { category: rule.category, groupKey: rule.category }
    }
  }

  if (file.isConfig) return { category: 'config', groupKey: 'config' }
  // Root files and anything sitting directly in a conventional source root
  // ("src") that didn't match a recognized subfolder is application source.
  if (file.topFolder === '.' || file.topFolder === 'src') {
    return { category: 'source', groupKey: 'source' }
  }

  // Unmatched top-level folder: keep it as its own node so arbitrary repos
  // (e.g. Go `cmd/`, Rust `crates/`) still produce a meaningful map.
  return { category: 'other', groupKey: `other:${file.topFolder}` }
}

function titleCase(input: string): string {
  return input
    .replace(/[-_]/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim()
}

// ── Module assembly ─────────────────────────────────────────────────────────

const MAX_MODULES = 14

interface FileGroup {
  groupKey: string
  category: ModuleCategory
  topFolder: string
  files: RepoFile[]
}

function groupFiles(files: RepoFile[]): FileGroup[] {
  const groups = new Map<string, FileGroup>()
  for (const file of files) {
    const { category, groupKey } = classify(file)
    let group = groups.get(groupKey)
    if (!group) {
      group = { groupKey, category, topFolder: file.topFolder, files: [] }
      groups.set(groupKey, group)
    }
    group.files.push(file)
  }

  let result = [...groups.values()]
  // Merge the smallest "other:*" groups if we exceed the module budget.
  if (result.length > MAX_MODULES) {
    const others = result.filter((g) => g.category === 'other').sort((a, b) => b.files.length - a.files.length)
    const keep = result.filter((g) => g.category !== 'other')
    const slots = Math.max(0, MAX_MODULES - keep.length)
    // Reserve one slot for the merged "misc" bucket so we stay within budget
    // instead of overshooting by one.
    const willMerge = others.length > slots
    const keepCount = willMerge ? Math.max(0, slots - 1) : slots
    const keptOthers = others.slice(0, keepCount)
    const merged = others.slice(keepCount)
    result = [...keep, ...keptOthers]
    if (merged.length > 0) {
      result.push({
        groupKey: 'other:misc',
        category: 'other',
        topFolder: 'misc',
        files: merged.flatMap((g) => g.files),
      })
    }
  }
  return result
}

function moduleName(group: FileGroup): string {
  if (group.category === 'other') {
    return group.topFolder === 'misc' ? 'Other' : titleCase(group.topFolder)
  }
  return CATEGORY_META[group.category].name
}

/**
 * Map every scanned file path to the module it belongs to (post-merge), using
 * the exact same grouping the architecture map uses. Episode inference relies
 * on this so "modules touched" lines up with the graph the user sees.
 */
export function buildModuleIndex(files: RepoFile[]): Map<string, EpisodeModuleRef> {
  const index = new Map<string, EpisodeModuleRef>()
  for (const group of groupFiles(files)) {
    const ref: EpisodeModuleRef = { id: group.groupKey, name: moduleName(group) }
    for (const file of group.files) index.set(file.path, ref)
  }
  return index
}

function commitsForFiles(commits: GitCommit[], fileSet: Set<string>): GitCommit[] {
  const matched: GitCommit[] = []
  for (const commit of commits) {
    if (commit.files.some((f) => fileSet.has(f))) matched.push(commit)
    if (matched.length >= 8) break
  }
  return matched
}

function tokensFor(files: string[]): string[] {
  const tokens = new Set<string>()
  for (const f of files) {
    const parts = f.toLowerCase().split('/')
    for (const seg of parts.slice(0, -1)) {
      if (seg.length >= 3 && !TOKEN_STOPLIST.has(seg)) tokens.add(seg)
    }
    const base = parts[parts.length - 1].replace(/\.[a-z0-9]+$/, '')
    if (base.length >= 3 && !TOKEN_STOPLIST.has(base)) tokens.add(base)
  }
  return [...tokens]
}

function testSignalFor(
  type: ModuleType,
  files: string[],
  testFilePaths: string[],
): TestSignal {
  if (!CODE_TYPES.has(type)) return 'unknown'
  if (testFilePaths.length === 0) return 'missing-tests'
  const tokens = tokensFor(files)
  const matched = tokens.some((t) => testFilePaths.some((tf) => tf.includes(t)))
  return matched ? 'has-tests' : 'missing-tests'
}

function assessRisk(
  type: ModuleType,
  category: ModuleCategory,
  todoCount: number,
  churn: number,
  testSignal: TestSignal,
): { risk: RiskLevel; reasons: string[] } {
  const reasons: string[] = []

  // Docs are inherently low-risk surface area.
  if (type === 'docs') {
    return { risk: 'low', reasons: ['Documentation — low change risk.'] }
  }

  let score = 0
  if (todoCount >= 6) {
    score += 2
    reasons.push(`${todoCount} open TODO/FIXME markers`)
  } else if (todoCount >= 1) {
    score += 1
    reasons.push(`${todoCount} open TODO/FIXME marker${todoCount > 1 ? 's' : ''}`)
  }

  if (churn >= 8) {
    score += 2
    reasons.push(`high recent churn (${churn} commits)`)
  } else if (churn >= 3) {
    score += 1
    reasons.push(`recent churn (${churn} commits)`)
  }

  const important = type === 'backend' || type === 'data' ||
    category === 'components' || category === 'pages' || category === 'shared'

  if (testSignal === 'missing-tests') {
    score += important ? 2 : 1
    reasons.push('no tests detected')
  }
  if (important) score += 1

  const risk: RiskLevel = score >= 4 ? 'high' : score >= 2 ? 'medium' : 'low'
  if (reasons.length === 0) reasons.push('stable — no notable signals')
  return { risk, reasons }
}

function buildOpenLoops(
  todos: TodoItem[],
  testSignal: TestSignal,
  churn: number,
): string[] {
  const loops: string[] = []
  for (const todo of todos.slice(0, 4)) {
    const text = todo.text || '(no description)'
    loops.push(`${todo.kind} · ${todo.file}:${todo.line} — ${text}`)
  }
  if (todos.length > 4) loops.push(`…and ${todos.length - 4} more task/doc or code markers`)
  if (testSignal === 'missing-tests') loops.push('No automated tests detected for this module.')
  if (churn >= 8) loops.push(`High recent churn — ${churn} commits touched this module.`)
  return loops
}

function buildNextSteps(
  type: ModuleType,
  category: ModuleCategory,
  risk: RiskLevel,
  todoCount: number,
  testSignal: TestSignal,
  churn: number,
): string[] {
  const steps: string[] = []
  if (todoCount > 0) {
    steps.push(`Triage and resolve ${todoCount} maintained task${todoCount > 1 ? 's' : ''} or code marker${todoCount > 1 ? 's' : ''}.`)
  }
  if (testSignal === 'missing-tests') {
    steps.push('Add a baseline test suite covering the core paths of this module.')
  }
  if (risk === 'high' && churn >= 8) {
    steps.push('Review recent changes for regressions and lock behavior with tests.')
  }
  if (type === 'backend' || type === 'data') {
    steps.push('Define clear interface contracts and validate inputs at module boundaries.')
  }
  if (type === 'docs') {
    steps.push('Keep documentation in sync with the latest code changes.')
  }
  if (category === 'config' || category === 'automation') {
    steps.push('Confirm scripts/config still match the current toolchain.')
  }
  if (steps.length === 0) {
    steps.push('Stable — monitor for changes; no immediate action required.')
  }
  return steps.slice(0, 4)
}

export function inferModules(
  files: RepoFile[],
  commits: GitCommit[],
  todos: TodoItem[],
): ProjectModule[] {
  const groups = groupFiles(files)
  const testFilePaths = files.filter((f) => f.isTest).map((f) => f.path.toLowerCase())

  const modules: ProjectModule[] = groups
    .map((group) => {
      const meta = CATEGORY_META[group.category]
      const filePaths = group.files.map((f) => f.path)
      const fileSet = new Set(filePaths)
      const recentCommits = commitsForFiles(commits, fileSet)
      const moduleTodos = todos.filter((t) => fileSet.has(t.file))
      const churn = recentCommits.length
      const testSignal = testSignalFor(meta.type, filePaths, testFilePaths)
      const { risk, reasons } = assessRisk(
        meta.type,
        group.category,
        moduleTodos.length,
        churn,
        testSignal,
      )

      const description =
        group.category === 'other'
          ? `Files under the \`${group.topFolder}\` directory.`
          : meta.description

      return {
        id: group.groupKey,
        name: moduleName(group),
        type: meta.type,
        category: group.category,
        description,
        files: filePaths.slice(0, 60),
        fileCount: filePaths.length,
        recentCommits,
        todos: moduleTodos.slice(0, 30),
        risk,
        riskReasons: reasons,
        openLoops: buildOpenLoops(moduleTodos, testSignal, churn),
        suggestedNextSteps: buildNextSteps(
          meta.type,
          group.category,
          risk,
          moduleTodos.length,
          testSignal,
          churn,
        ),
        testSignal,
      }
    })
    .sort((a, b) => b.fileCount - a.fileCount)

  return modules
}

// ── Edge inference ──────────────────────────────────────────────────────────

export function inferEdges(modules: ProjectModule[]): ProjectEdge[] {
  const byCategory = new Map<ModuleCategory, ProjectModule>()
  for (const m of modules) {
    if (!byCategory.has(m.category)) byCategory.set(m.category, m)
  }
  const has = (c: ModuleCategory) => byCategory.has(c)
  const id = (c: ModuleCategory) => byCategory.get(c)!.id

  const edges: ProjectEdge[] = []
  const seen = new Set<string>()
  const add = (source: string, target: string, label: string) => {
    if (source === target) return
    const key = `${source}->${target}`
    if (seen.has(key)) return
    seen.add(key)
    edges.push({ id: key, source, target, label })
  }

  if (has('pages') && has('components')) add(id('pages'), id('components'), 'renders')
  if (has('components') && has('shared')) add(id('components'), id('shared'), 'uses')
  if (has('hooks') && has('shared')) add(id('hooks'), id('shared'), 'uses')
  if (has('hooks') && has('components')) add(id('components'), id('hooks'), 'uses')
  if (has('pages') && has('backend')) add(id('pages'), id('backend'), 'calls')
  else if (has('components') && has('backend')) add(id('components'), id('backend'), 'calls')
  if (has('backend') && has('data')) add(id('backend'), id('data'), 'reads / writes')

  // Tests verify the code modules that exist.
  if (has('test')) {
    for (const c of ['components', 'pages', 'backend', 'data', 'shared'] as ModuleCategory[]) {
      if (has(c)) add(id('test'), id(c), 'verifies')
    }
  }

  // Source acts as the application hub.
  if (has('source')) {
    for (const c of ['pages', 'components', 'backend'] as ModuleCategory[]) {
      if (has(c)) add(id('source'), id(c), 'includes')
    }
  }

  // Automation / config operate on the codebase.
  const hubTarget = (['source', 'backend', 'components', 'pages', 'data'] as ModuleCategory[]).find(has)
  if (has('automation') && hubTarget) add(id('automation'), id(hubTarget), 'operates on')
  if (has('config') && hubTarget) add(id('config'), id(hubTarget), 'configures')
  if (has('styles') && has('components')) add(id('styles'), id('components'), 'styles')

  return edges
}

// ── Project report ──────────────────────────────────────────────────────────

const RISK_RANK: Record<RiskLevel, number> = { high: 3, medium: 2, low: 1 }

export function buildReport(
  modules: ProjectModule[],
  commits: GitCommit[],
  todos: TodoItem[],
  fileCount: number,
  isGitRepo: boolean,
  edges: ProjectEdge[],
  episodes: DevelopmentEpisode[],
): ProjectReport {
  const recentWork = isGitRepo
    ? commits.slice(0, 6).map(
        (c) => `${c.date || '—'} · ${c.shortHash} · ${c.subject} (${c.author})`,
      )
    : ['No git history available — directory is not a git repository or git is unavailable.']
  if (isGitRepo && recentWork.length === 0) {
    recentWork.push('Git repository detected, but no commits were found.')
  }

  const byKind: Record<string, number> = {}
  for (const t of todos) byKind[t.kind] = (byKind[t.kind] ?? 0) + 1
  const openLoopItems = todos
    .slice(0, 6)
    .map((t) => `${t.kind} · ${t.file}:${t.line} — ${t.text || '(no description)'}`)

  const highestRiskModules = [...modules]
    .sort((a, b) => {
      const r = RISK_RANK[b.risk] - RISK_RANK[a.risk]
      if (r !== 0) return r
      return b.todos.length - a.todos.length
    })
    .slice(0, 5)
    .map((m) => ({
      id: m.id,
      name: m.name,
      risk: m.risk,
      reason: m.riskReasons.join(', '),
    }))

  const highRiskCount = modules.filter((m) => m.risk === 'high').length
  const testedModules = modules.filter((m) => m.testSignal === 'has-tests').length
  const untestedCodeModules = modules.filter((m) => m.testSignal === 'missing-tests').length

  return {
    recentWork,
    openLoops: { total: todos.length, byKind, items: openLoopItems },
    highestRiskModules,
    stagePlan: buildStagePlan(modules.length, fileCount, highRiskCount),
    controlPlane: buildControlPlane(modules, edges, episodes, isGitRepo, {
      testedModules,
      untestedCodeModules,
    }),
    stats: {
      fileCount,
      moduleCount: modules.length,
      commitCount: commits.length,
      todoCount: todos.length,
      testedModules,
      untestedCodeModules,
      highRiskCount,
      episodeCount: episodes.length,
    },
  }
}

// Map the current scan state onto the doc's AI Coding Control Plane:
// Intent → Context → Boundary → Action → Evidence → Verdict → Memory.
// This is the readout of "how controllable is AI development on this repo today".
function buildControlPlane(
  modules: ProjectModule[],
  edges: ProjectEdge[],
  episodes: DevelopmentEpisode[],
  isGitRepo: boolean,
  coverage: { testedModules: number; untestedCodeModules: number },
): ControlPlaneStage[] {
  const codeModules = modules.filter((m) => CODE_TYPES.has(m.type))
  const testable = coverage.testedModules + coverage.untestedCodeModules
  const evidenceStatus: ControlPlaneStage['status'] =
    testable === 0 ? 'partial' : coverage.testedModules === 0 ? 'gap' : coverage.untestedCodeModules === 0 ? 'covered' : 'partial'

  return [
    {
      stage: 'Intent',
      status: 'partial',
      detail: 'Per-module annotations capture intent and inject into agent prompts as authoritative criteria — set them as you go.',
    },
    {
      stage: 'Context',
      status: modules.length > 0 ? 'covered' : 'gap',
      detail: `Architecture map of ${modules.length} module${modules.length === 1 ? '' : 's'} inferred from the file tree.`,
    },
    {
      stage: 'Boundary',
      status: edges.length > 0 ? 'covered' : 'partial',
      detail: `${edges.length} dependency edge${edges.length === 1 ? '' : 's'} between modules; boundary checks are heuristic, not enforced.`,
    },
    {
      stage: 'Action',
      status: episodes.length > 0 ? 'covered' : isGitRepo ? 'partial' : 'gap',
      detail: isGitRepo
        ? `${episodes.length} development episode${episodes.length === 1 ? '' : 's'} extracted from commit history.`
        : 'No git history — episodes require a git repository.',
    },
    {
      stage: 'Evidence',
      status: evidenceStatus,
      detail:
        codeModules.length === 0
          ? 'No code modules detected to measure test coverage against.'
          : `${coverage.testedModules} of ${codeModules.length} code module${codeModules.length === 1 ? '' : 's'} have test coverage.`,
    },
    {
      stage: 'Verdict',
      status: 'partial',
      detail: 'Risk scoring + reflection/agent prompts produced; automated merge/block verdicts are out of scope (prompts only).',
    },
    {
      stage: 'Memory',
      status: 'partial',
      detail: 'Baseline snapshots enable scan-to-scan diffing; cross-session pattern memory is not yet persisted.',
    },
  ]
}

function buildStagePlan(
  moduleCount: number,
  fileCount: number,
  highRiskCount: number,
): StagePlanItem[] {
  let current = 0
  if (highRiskCount >= 2) current = 3
  else if (highRiskCount >= 1) current = 2
  else if (moduleCount > 6 || fileCount > 400) current = 1

  const stages: Array<Omit<StagePlanItem, 'active'>> = [
    {
      stage: 'Explore & track lightly',
      rationale: 'Small surface area: keep tracking lightweight, let agents explore, avoid premature structure.',
    },
    {
      stage: 'Formalize module boundaries',
      rationale: 'Complexity is growing: make module boundaries and ownership explicit on the map.',
    },
    {
      stage: 'Add contracts & tests to hot paths',
      rationale: 'Active or risky modules emerging: add interface contracts and tests where churn concentrates.',
    },
    {
      stage: 'Audit & guard high-risk modules',
      rationale: 'High-risk modules present: add state audits, permissions, and explicit acceptance criteria.',
    },
  ]

  return stages.map((s, i) => ({ ...s, active: i === current }))
}

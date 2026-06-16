import type { DevelopmentEpisode, ProjectModule, RepoScan } from '../types'
import { type AgentActionDef } from './agentActions'

function bullets(items: string[], indent = '  '): string {
  if (items.length === 0) return `${indent}- (none detected)`
  return items.map((i) => `${indent}- ${i}`).join('\n')
}

/**
 * Build a ready-to-copy task prompt for Claude Code / Codex that packages the
 * module's structured context, following the template in the product spec.
 */
export function generateAgentPrompt(
  module: ProjectModule,
  scan: RepoScan,
  action: AgentActionDef,
  annotation?: string,
): string {
  const relatedFiles = module.files.slice(0, 14)
  if (module.fileCount > relatedFiles.length) {
    relatedFiles.push(`…and ${module.fileCount - relatedFiles.length} more files in this module`)
  }

  const recentCommits = module.recentCommits.slice(0, 6).map(
    (c) => `${c.shortHash} ${c.subject} (${c.author}, ${c.date || 'n/a'})`,
  )
  const recentLine =
    recentCommits.length > 0
      ? recentCommits
      : scan.isGitRepo
        ? ['(no commits recorded for these files)']
        : ['(repository is not a git repo — no commit history)']

  const openLoops = module.openLoops.length > 0 ? module.openLoops : ['(no open loops detected)']
  const riskSignals = [`Risk level: ${module.risk.toUpperCase()}`, ...module.riskReasons]

  // A human-authored note (ownership, intent, decisions, acceptance criteria)
  // is the highest-signal context we have — surface it as its own block so the
  // agent treats it as a directive rather than incidental metadata.
  const note = annotation?.trim()
  const annotationBlock = note
    ? `\n\nHuman annotation (owner intent / acceptance criteria — treat as authoritative):\n${note
        .split('\n')
        .map((l) => `  ${l}`)
        .join('\n')}`
    : ''

  return `You are working on the module: ${module.name}

Project context:
- Repo path: ${scan.repoPath}
- Project: ${scan.repoName}
- Module type: ${module.type}${module.category !== 'other' ? ` (${module.category})` : ''}
- Test signal: ${module.testSignal}
- Related files:
${bullets(relatedFiles)}
- Recent commits:
${bullets(recentLine)}
- Open loops:
${bullets(openLoops)}
- Risk signals:
${bullets(riskSignals)}${annotationBlock}

Task:
${action.task(module)}

Constraints:
- Preserve existing behavior unless explicitly changing it.
- Read related files before editing.
- Add or update tests when behavior changes.
- Report what changed and what remains.`
}

const SIGNAL_LABEL: Record<string, string> = {
  'boundary-crossing': 'Boundary crossing (wide blast radius)',
  'untested-change': 'Untested code change',
  'open-loop-churn': 'Churned files still carrying TODO/FIXME',
  'test-paired': 'Change paired with tests',
  'config-touch': 'Build/config touched',
  'docs-only': 'Docs-only change',
}

/**
 * Stage 2 — Assisted Reflection. Build a copyable prompt that packages one
 * development episode and asks the harness's core reflection questions. Stays
 * local: it produces text for the human to paste into their agent of choice,
 * never sending repository contents anywhere itself.
 */
export function generateEpisodeReflectionPrompt(
  episode: DevelopmentEpisode,
  scan: RepoScan,
): string {
  const commits = episode.commits
    .slice(0, 10)
    .map((c) => `${c.shortHash} ${c.subject} (${c.author}, ${c.date || 'n/a'})`)
  const modules = episode.modulesTouched.map((m) => m.name)
  const signals = episode.signals.map((s) => SIGNAL_LABEL[s] ?? s)
  const dateRange = episode.from === episode.to ? episode.from : `${episode.from} → ${episode.to}`

  return `You are reflecting on a development episode to extract reusable workflow knowledge.
This is a retrospective analysis — do NOT change any code.

Project context:
- Repo: ${scan.repoName} (${scan.repoPath})
- Episode: ${episode.title}
- Kind: ${episode.kind}
- Span: ${dateRange || 'n/a'} · ${episode.commitCount} commit(s) · ${episode.fileChangedCount} file(s)
- Modules touched:
${bullets(modules.length > 0 ? modules : ['(none mapped)'])}
- Commits:
${bullets(commits.length > 0 ? commits : ['(none)'])}
- Heuristic signals:
${bullets(signals.length > 0 ? signals : ['(none detected)'])}
- Drift observations:
${bullets(episode.drift.length > 0 ? episode.drift : ['(none detected)'])}

Answer these questions concisely:
1. What did this episode actually solve? (initial intent vs. actual change)
2. Where did drift happen — between intended and actual, or between human and agent assumptions?
3. Which manual judgments here should become repeatable rules?
4. Did a reusable workflow take shape? If so, sketch it as a short step sequence.
5. Is that workflow specific to this project, or likely cross-project?
6. Which verification evidence was missing or insufficient?
7. Did this surface a new boundary, artifact, or verdict the harness should capture?

Return your answer as a YAML \`episode\` block with fields:
  episode_id, intent, actual_change, drift, rule_extracted, possible_protocol,
  pattern_tier (local | cross-project | core), evidence_gaps.`
}

/** Export the full project report as Markdown. */
export function exportReportMarkdown(scan: RepoScan): string {
  const { report, repoName, repoPath, generatedAt } = scan
  const lines: string[] = []

  lines.push(`# Project Pulse Map — ${repoName}`)
  lines.push('')
  lines.push(`- **Repo path:** \`${repoPath}\``)
  lines.push(`- **Generated:** ${generatedAt}`)
  lines.push(
    `- **Scope:** ${report.stats.fileCount} files · ${report.stats.moduleCount} modules · ${report.stats.commitCount} commits · ${report.stats.todoCount} open loops`,
  )
  lines.push('')

  lines.push('## Recent Work Summary')
  lines.push('')
  for (const w of report.recentWork) lines.push(`- ${w}`)
  lines.push('')

  lines.push('## Open Loops Summary')
  lines.push('')
  lines.push(`Total open loops: **${report.openLoops.total}**`)
  const byKind = Object.entries(report.openLoops.byKind)
  if (byKind.length > 0) {
    lines.push('')
    lines.push(byKind.map(([k, v]) => `${k}: ${v}`).join(' · '))
  }
  if (report.openLoops.items.length > 0) {
    lines.push('')
    for (const i of report.openLoops.items) lines.push(`- ${i}`)
  }
  lines.push('')

  lines.push('## Highest Risk Modules')
  lines.push('')
  if (report.highestRiskModules.length === 0) {
    lines.push('- (no modules)')
  } else {
    for (const m of report.highestRiskModules) {
      lines.push(`- **${m.name}** — \`${m.risk}\` — ${m.reason}`)
    }
  }
  lines.push('')

  lines.push('## Suggested Stage Plan')
  lines.push('')
  for (const s of report.stagePlan) {
    lines.push(`- ${s.active ? '**▶ ' : ''}${s.stage}${s.active ? ' (current)**' : ''} — ${s.rationale}`)
  }
  lines.push('')

  lines.push('## AI Coding Control Plane')
  lines.push('')
  lines.push('_Intent → Context → Boundary → Action → Evidence → Verdict → Memory_')
  lines.push('')
  for (const s of report.controlPlane) {
    const mark = s.status === 'covered' ? '✓' : s.status === 'partial' ? '◐' : '○'
    lines.push(`- ${mark} **${s.stage}** (${s.status}) — ${s.detail}`)
  }
  lines.push('')

  if (scan.patterns.length > 0) {
    lines.push('## Workflow Patterns')
    lines.push('')
    for (const p of scan.patterns) {
      const occ = p.occurrences > 0 ? ` ×${p.occurrences}` : ''
      lines.push(`- **${p.label}** \`${p.tier}\`${occ} (${p.tone}) — ${p.insight}`)
      if (p.promotion) lines.push(`  - _Promotion: ${p.promotion}_`)
    }
    lines.push('')
  }

  if (scan.episodes.length > 0) {
    lines.push('## Development Episodes')
    lines.push('')
    lines.push(`${scan.episodes.length} episodes extracted from commit history.`)
    lines.push('')
    for (const e of scan.episodes.slice(0, 30)) {
      const span = e.from === e.to ? e.from : `${e.from} → ${e.to}`
      lines.push(`### ${e.title}`)
      lines.push('')
      lines.push(`- \`${e.kind}\` · ${span || 'n/a'} · ${e.commitCount} commit(s) · ${e.fileChangedCount} file(s) · ${e.author}`)
      if (e.modulesTouched.length > 0) {
        lines.push(`- Modules: ${e.modulesTouched.map((m) => m.name).join(', ')}`)
      }
      if (e.signals.length > 0) {
        lines.push(`- Signals: ${e.signals.map((s) => SIGNAL_LABEL[s] ?? s).join(', ')}`)
      }
      for (const d of e.drift) lines.push(`  - ⚠ ${d}`)
      lines.push('')
    }
    if (scan.episodes.length > 30) {
      lines.push(`_…and ${scan.episodes.length - 30} more episodes._`)
      lines.push('')
    }
  }

  lines.push('---')
  lines.push('')
  lines.push('## Modules')
  lines.push('')
  for (const m of scan.modules) {
    lines.push(`### ${m.name} — \`${m.type}\` · risk: \`${m.risk}\``)
    lines.push('')
    lines.push(m.description)
    lines.push('')
    lines.push(`- Files: ${m.fileCount} · Tests: ${m.testSignal} · TODOs: ${m.todos.length}`)
    if (m.openLoops.length > 0) {
      lines.push('- Open loops:')
      for (const l of m.openLoops) lines.push(`  - ${l}`)
    }
    if (m.suggestedNextSteps.length > 0) {
      lines.push('- Suggested next steps:')
      for (const s of m.suggestedNextSteps) lines.push(`  - ${s}`)
    }
    lines.push('')
  }

  lines.push('---')
  lines.push('')
  lines.push('_Generated by Project Pulse Map (Pulse)._')
  return lines.join('\n')
}

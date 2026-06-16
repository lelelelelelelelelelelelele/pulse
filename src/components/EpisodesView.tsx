import { useMemo } from 'react'
import type { DevelopmentEpisode, RepoScan, WorkflowPattern } from '../types'
import { Icon } from '../lib/icons'
import { KIND_META, SIGNAL_META, TIER_META, TIER_ORDER } from '../lib/episodeMeta'

interface EpisodesViewProps {
  scan: RepoScan
  selectedId: string | null
  onSelect: (id: string) => void
  search: string
}

function matches(ep: DevelopmentEpisode, q: string): boolean {
  if (!q) return true
  const hay = (
    ep.title +
    ' ' +
    ep.kind +
    ' ' +
    ep.modulesTouched.map((m) => m.name).join(' ') +
    ' ' +
    ep.commits.map((c) => c.subject).join(' ')
  ).toLowerCase()
  return hay.includes(q.toLowerCase())
}

export function EpisodesView({ scan, selectedId, onSelect, search }: EpisodesViewProps) {
  const episodes = useMemo(
    () => scan.episodes.filter((e) => matches(e, search.trim())),
    [scan.episodes, search],
  )

  if (scan.episodes.length === 0) {
    return (
      <div className="episodes-view">
        {/* The pattern ladder is the harness telos — keep it visible even with
            no episodes, so the Cross-project / Core roadmap still shows. */}
        <PatternLadder patterns={scan.patterns} />
        <div className="episodes-empty">
          <Icon name="episodes" size={34} strokeWidth={1.5} />
          <h3>No development episodes</h3>
          <p>
            {scan.isGitRepo
              ? 'Git history was found but produced no episodes.'
              : 'This directory is not a git repository — episodes are extracted from commit history.'}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="episodes-view">
      <PatternLadder patterns={scan.patterns} />

      <div className="ep-section-head">
        <Icon name="episodes" size={15} />
        <span>Development Episodes</span>
        <span className="ep-section-sub">
          {episodes.length}
          {search.trim() && episodes.length !== scan.episodes.length ? ` / ${scan.episodes.length}` : ''} · grouped
          from {scan.commits.length} commits
        </span>
      </div>

      {episodes.length === 0 ? (
        <div className="empty-line" style={{ padding: '8px 2px' }}>
          No episodes match “{search.trim()}”.
        </div>
      ) : (
        <ol className="ep-timeline">
          {episodes.map((ep) => (
            <EpisodeCard key={ep.id} ep={ep} selected={ep.id === selectedId} onSelect={onSelect} />
          ))}
        </ol>
      )}
    </div>
  )
}

function EpisodeCard({
  ep,
  selected,
  onSelect,
}: {
  ep: DevelopmentEpisode
  selected: boolean
  onSelect: (id: string) => void
}) {
  const kind = KIND_META[ep.kind]
  const span = ep.from === ep.to ? ep.from : `${ep.from} → ${ep.to}`
  return (
    <li className="ep-row">
      <span className="ep-rail-dot" style={{ ['--kind' as string]: kind.colorVar }} />
      <button
        className="ep-card"
        data-selected={selected}
        style={{ ['--kind' as string]: kind.colorVar }}
        onClick={() => onSelect(ep.id)}
      >
        <div className="ep-card-top">
          <span className="ep-kind">
            <Icon name={kind.icon} size={12} />
            {kind.label}
          </span>
          <span className="ep-date">{span || 'n/a'}</span>
          {ep.drift.length > 0 && (
            <span className="ep-drift-flag" title={`${ep.drift.length} drift signal(s)`}>
              <Icon name="alert" size={12} />
              {ep.drift.length}
            </span>
          )}
        </div>
        <div className="ep-title">{ep.title}</div>
        <div className="ep-meta">
          {ep.commitCount} commit{ep.commitCount === 1 ? '' : 's'} · {ep.fileChangedCount} file
          {ep.fileChangedCount === 1 ? '' : 's'} · {ep.author}
        </div>
        {ep.modulesTouched.length > 0 && (
          <div className="ep-modules">
            {ep.modulesTouched.slice(0, 5).map((m) => (
              <span className="ep-chip" key={m.id}>
                {m.name}
              </span>
            ))}
            {ep.modulesTouched.length > 5 && (
              <span className="ep-chip dim">+{ep.modulesTouched.length - 5}</span>
            )}
          </div>
        )}
        {ep.signals.length > 0 && (
          <div className="ep-signals">
            {ep.signals.map((s) => (
              <span className={`ep-sig ${SIGNAL_META[s].tone}`} key={s}>
                {SIGNAL_META[s].label}
              </span>
            ))}
          </div>
        )}
      </button>
    </li>
  )
}

function PatternLadder({ patterns }: { patterns: WorkflowPattern[] }) {
  if (patterns.length === 0) return null
  return (
    <div className="ladder">
      <div className="ep-section-head">
        <Icon name="route" size={15} />
        <span>Workflow Patterns</span>
        <span className="ep-section-sub">promotion ladder · 约束是挣来的</span>
      </div>
      <div className="ladder-grid">
        {TIER_ORDER.map((tier) => {
          const inTier = patterns.filter((p) => p.tier === tier)
          if (inTier.length === 0) return null
          return (
            <div className="ladder-col" key={tier} data-tier={tier}>
              <div className="ladder-col-head">
                <Icon name="layers" size={12} />
                {TIER_META[tier].label}
                <span className="ladder-col-note">{TIER_META[tier].note}</span>
              </div>
              {inTier.map((p) => (
                <div className={`pattern-card ${p.tone}`} key={p.id}>
                  <div className="pattern-top">
                    <span className="pattern-label">{p.label}</span>
                    {p.occurrences > 0 && <span className="pattern-occ">×{p.occurrences}</span>}
                  </div>
                  <div className="pattern-seq">{p.sequence.join(' → ')}</div>
                  <div className="pattern-insight">{p.insight}</div>
                  {p.promotion && <div className="pattern-promo">↑ {p.promotion}</div>}
                </div>
              ))}
            </div>
          )
        })}
      </div>
    </div>
  )
}

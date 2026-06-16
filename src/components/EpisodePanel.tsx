import { useMemo } from 'react'
import type { DevelopmentEpisode, RepoScan } from '../types'
import { Icon } from '../lib/icons'
import { KIND_META, SIGNAL_META } from '../lib/episodeMeta'

interface EpisodePanelProps {
  episode: DevelopmentEpisode
  scan: RepoScan
  onClose: () => void
  onReflect: (episode: DevelopmentEpisode) => void
  onOpenModule: (moduleId: string) => void
}

export function EpisodePanel({ episode: ep, scan, onClose, onReflect, onOpenModule }: EpisodePanelProps) {
  const kind = KIND_META[ep.kind]
  const span = ep.from === ep.to ? ep.from : `${ep.from} → ${ep.to}`
  const moduleIds = useMemo(() => new Set(scan.modules.map((m) => m.id)), [scan.modules])

  return (
    <aside className="panel">
      <div className="panel-head">
        <div className="panel-head-top">
          <span
            className="node-icon"
            style={{ ['--node-accent' as string]: kind.colorVar, width: 30, height: 30 }}
          >
            <Icon name={kind.icon} size={18} />
          </span>
          <span className="panel-title">{ep.title}</span>
          <button className="panel-close" onClick={onClose} aria-label="Close panel">
            <Icon name="close" size={15} />
          </button>
        </div>
        <div className="panel-badges">
          <span className="badge neutral" style={{ color: kind.colorVar, borderColor: kind.colorVar }}>
            {kind.label}
          </span>
          <span className="badge neutral">
            <Icon name="clock" size={11} />
            {span || 'n/a'}
          </span>
          <span className="badge neutral">
            {ep.commitCount} commit{ep.commitCount === 1 ? '' : 's'}
          </span>
          <span className="badge neutral">
            {ep.fileChangedCount} file{ep.fileChangedCount === 1 ? '' : 's'}
          </span>
        </div>
      </div>

      <div className="panel-body">
        <Section title="Summary">
          <p className="kv">{ep.summary}</p>
          <p className="kv" style={{ marginTop: 6 }}>
            Authored by <strong>{ep.author}</strong>.
          </p>
        </Section>

        {ep.drift.length > 0 && (
          <Section title="Drift Signals" count={ep.drift.length}>
            <ul className="loop-list">
              {ep.drift.map((d, i) => (
                <li key={i}>{d}</li>
              ))}
            </ul>
          </Section>
        )}

        <Section title="Methodology Signals">
          {ep.signals.length === 0 ? (
            <div className="empty-line">No notable signals.</div>
          ) : (
            <div className="ep-signals">
              {ep.signals.map((s) => (
                <span className={`ep-sig ${SIGNAL_META[s].tone}`} key={s}>
                  {SIGNAL_META[s].label}
                </span>
              ))}
            </div>
          )}
        </Section>

        <Section title="Modules Touched" count={ep.modulesTouched.length || undefined}>
          {ep.modulesTouched.length === 0 ? (
            <div className="empty-line">No mapped modules.</div>
          ) : (
            <div className="ep-modules">
              {ep.modulesTouched.map((m) => {
                const known = moduleIds.has(m.id)
                return (
                  <button
                    key={m.id}
                    className="ep-chip"
                    data-clickable={known}
                    onClick={() => known && onOpenModule(m.id)}
                    title={known ? 'Open in architecture map' : undefined}
                    disabled={!known}
                  >
                    {m.name}
                  </button>
                )
              })}
            </div>
          )}
        </Section>

        <Section title="Commits" count={ep.commits.length}>
          <ul className="report-list">
            {ep.commits.map((c) => (
              <li className="report-item commit" key={c.hash}>
                <span className="commit-subject">{c.subject}</span>
                <span className="commit-meta">
                  {c.shortHash} · {c.author} · {c.date || 'n/a'}
                </span>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Reflect (Stage 2)">
          <p className="annotation-hint" style={{ marginBottom: 8 }}>
            Generate a copyable retrospective prompt — the harness's core questions, packaged with this
            episode's context. Local-only: nothing is sent anywhere.
          </p>
          <button className="action-btn" style={{ width: '100%' }} onClick={() => onReflect(ep)}>
            <span className="a-label">
              <Icon name="analyze" size={14} />
              Generate reflection prompt
            </span>
            <span className="a-desc">
              What solved · where drift · which rules · reusable workflow · evidence gaps
            </span>
          </button>
        </Section>
      </div>
    </aside>
  )
}

function Section({
  title,
  count,
  children,
}: {
  title: string
  count?: number
  children: React.ReactNode
}) {
  return (
    <section className="section">
      <h3 className="section-title">
        {title}
        {count !== undefined && <span className="count">{count}</span>}
      </h3>
      {children}
    </section>
  )
}

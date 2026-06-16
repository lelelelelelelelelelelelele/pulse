import { useEffect } from 'react'
import type { RiskLevel } from '../types'
import type { ScanDiff, StatDelta } from '../lib/compare'
import { Icon } from '../lib/icons'

interface ComparisonModalProps {
  diff: ScanDiff
  repoName: string
  onClose: () => void
}

function fmt(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return iso
  }
}

function DeltaChip({ stat }: { stat: StatDelta }) {
  const { delta, higherIsWorse } = stat
  let tone = 'neutral'
  if (delta !== 0 && higherIsWorse) tone = delta > 0 ? 'worse' : 'better'
  const sign = delta > 0 ? `+${delta}` : `${delta}`
  return (
    <div className="cmp-stat">
      <div className="cmp-stat-label">{stat.label}</div>
      <div className="cmp-stat-value">
        <span className="cmp-from">{stat.from}</span>
        <span className="cmp-arrow">→</span>
        <span className="cmp-to">{stat.to}</span>
        {delta !== 0 && <span className={`cmp-delta ${tone}`}>{sign}</span>}
      </div>
    </div>
  )
}

function RiskTag({ risk }: { risk: RiskLevel }) {
  return <span className={`badge risk-${risk} dot`}>{risk}</span>
}

export function ComparisonModal({ diff, repoName, onClose }: ComparisonModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="modal-head">
          <Icon name="compare" size={16} />
          <span className="a-label">Scan Comparison</span>
          <span className="sub">{repoName}</span>
        </div>

        <div className="cmp-body">
          <div className="cmp-timeline">
            <Icon name="clock" size={13} />
            <span>baseline {fmt(diff.baselineAt)}</span>
            <span className="cmp-arrow">→</span>
            <span>current {fmt(diff.currentAt)}</span>
          </div>

          {!diff.hasChanges ? (
            <div className="cmp-empty">
              <Icon name="compare" size={28} strokeWidth={1.5} />
              <p>No changes since the baseline snapshot.</p>
            </div>
          ) : (
            <>
              <div className="cmp-stat-grid">
                {diff.statDeltas.map((s) => (
                  <DeltaChip key={s.label} stat={s} />
                ))}
              </div>

              {diff.addedModules.length > 0 && (
                <CmpSection title="Modules added" icon="plus" tone="better">
                  {diff.addedModules.map((m) => (
                    <div className="cmp-row" key={m.id}>
                      <Icon name="plus" size={13} className="cmp-add" />
                      <span className="grow">{m.name}</span>
                      <RiskTag risk={m.risk} />
                    </div>
                  ))}
                </CmpSection>
              )}

              {diff.removedModules.length > 0 && (
                <CmpSection title="Modules removed" icon="minus" tone="worse">
                  {diff.removedModules.map((m) => (
                    <div className="cmp-row" key={m.id}>
                      <Icon name="minus" size={13} className="cmp-remove" />
                      <span className="grow">{m.name}</span>
                      <RiskTag risk={m.risk} />
                    </div>
                  ))}
                </CmpSection>
              )}

              {diff.riskChanges.length > 0 && (
                <CmpSection title="Risk changes">
                  {diff.riskChanges.map((c) => (
                    <div className="cmp-row" key={c.id}>
                      <Icon
                        name={c.direction === 'up' ? 'arrowUp' : 'arrowDown'}
                        size={13}
                        className={c.direction === 'up' ? 'cmp-remove' : 'cmp-add'}
                      />
                      <span className="grow">{c.name}</span>
                      <RiskTag risk={c.from} />
                      <span className="cmp-arrow">→</span>
                      <RiskTag risk={c.to} />
                    </div>
                  ))}
                </CmpSection>
              )}

              {diff.testChanges.length > 0 && (
                <CmpSection title="Test signal changes">
                  {diff.testChanges.map((c) => (
                    <div className="cmp-row" key={c.id}>
                      <Icon
                        name={c.improved ? 'arrowDown' : 'arrowUp'}
                        size={13}
                        className={c.improved ? 'cmp-add' : 'cmp-remove'}
                      />
                      <span className="grow">{c.name}</span>
                      <span className="cmp-mono">
                        {c.from} → {c.to}
                      </span>
                    </div>
                  ))}
                </CmpSection>
              )}

              {diff.todoChanges.length > 0 && (
                <CmpSection title="Open-loop changes">
                  {diff.todoChanges.map((c) => (
                    <div className="cmp-row" key={c.id}>
                      <span className="grow">{c.name}</span>
                      <span className="cmp-mono">
                        {c.from} → {c.to}
                      </span>
                      <span className={`cmp-delta ${c.delta > 0 ? 'worse' : 'better'}`}>
                        {c.delta > 0 ? `+${c.delta}` : c.delta}
                      </span>
                    </div>
                  ))}
                </CmpSection>
              )}

              {diff.newCommits.length > 0 && (
                <CmpSection title={`New commits (${diff.newCommits.length})`} icon="git">
                  {diff.newCommits.slice(0, 12).map((c) => (
                    <div className="cmp-commit" key={c.hash}>
                      <span className="commit-subject">{c.subject}</span>
                      <span className="commit-meta">
                        {c.shortHash} · {c.author} · {c.date || 'n/a'}
                      </span>
                    </div>
                  ))}
                  {diff.newCommits.length > 12 && (
                    <div className="cmp-mono">…and {diff.newCommits.length - 12} more</div>
                  )}
                </CmpSection>
              )}
            </>
          )}
        </div>

        <div className="modal-foot">
          <span className="sub" style={{ color: 'var(--text-faint)', fontSize: 11.5 }}>
            Diff against your saved baseline snapshot
          </span>
          <span className="spacer" />
          <button className="btn btn-primary btn-sm" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  )
}

function CmpSection({
  title,
  icon,
  tone,
  children,
}: {
  title: string
  icon?: Parameters<typeof Icon>[0]['name']
  tone?: 'better' | 'worse'
  children: React.ReactNode
}) {
  return (
    <section className="cmp-section">
      <h4 className={`cmp-section-title${tone ? ' ' + tone : ''}`}>
        {icon && <Icon name={icon} size={13} />}
        {title}
      </h4>
      <div className="cmp-list">{children}</div>
    </section>
  )
}

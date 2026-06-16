import type { ProjectModule, RepoScan } from '../types'
import { Icon, TYPE_COLOR_VAR, TYPE_ICON } from '../lib/icons'
import { AGENT_ACTIONS, type AgentActionDef } from '../lib/agentActions'

interface NodePanelProps {
  module: ProjectModule
  scan: RepoScan
  annotation: string
  onAnnotationChange: (text: string) => void
  onClose: () => void
  onAction: (action: AgentActionDef) => void
}

const TEST_BADGE: Record<ProjectModule['testSignal'], { label: string; cls: string }> = {
  'has-tests': { label: 'tests present', cls: 'risk-low' },
  'missing-tests': { label: 'tests missing', cls: 'risk-high' },
  unknown: { label: 'tests unknown', cls: 'neutral' },
}

export function NodePanel({
  module: m,
  scan,
  annotation,
  onAnnotationChange,
  onClose,
  onAction,
}: NodePanelProps) {
  const accent = TYPE_COLOR_VAR[m.type]
  const test = TEST_BADGE[m.testSignal]

  return (
    <aside className="panel">
      <div className="panel-head">
        <div className="panel-head-top">
          <span className="node-icon" style={{ ['--node-accent' as string]: accent, width: 30, height: 30 }}>
            <Icon name={TYPE_ICON[m.type]} size={18} />
          </span>
          <span className="panel-title">{m.name}</span>
          <button className="panel-close" onClick={onClose} aria-label="Close panel">
            <Icon name="close" size={15} />
          </button>
        </div>
        <div className="panel-desc">{m.description}</div>
        <div className="panel-badges">
          <span className={`badge risk-${m.risk} dot`}>{m.risk} risk</span>
          <span className={`badge ${test.cls}`}>{test.label}</span>
          <span className="badge neutral">{m.type}</span>
          <span className="badge neutral">
            {m.fileCount} file{m.fileCount === 1 ? '' : 's'}
          </span>
        </div>
      </div>

      <div className="panel-body">
        <Section title="Module Summary">
          <p className="kv">
            A <strong>{m.type}</strong> module of {m.fileCount} file{m.fileCount === 1 ? '' : 's'}
            {m.recentCommits.length > 0
              ? `, touched by ${m.recentCommits.length} recent commit${m.recentCommits.length === 1 ? '' : 's'}`
              : ''}
            {m.todos.length > 0 ? `, with ${m.todos.length} open marker${m.todos.length === 1 ? '' : 's'}` : ''}
            .
          </p>
        </Section>

        <Section title="Annotations">
          <textarea
            className="annotation-input"
            value={annotation}
            onChange={(e) => onAnnotationChange(e.target.value)}
            placeholder="Add a manual note — ownership, intent, decisions, acceptance criteria…"
            spellCheck={false}
            rows={3}
            aria-label={`Annotation for ${m.name}`}
          />
          <div className="annotation-hint">
            Saved locally · tags the node with a note badge · injected into agent prompts as authoritative intent
          </div>
        </Section>

        <Section title="Related Files" count={m.fileCount}>
          {m.files.length === 0 ? (
            <div className="empty-line">No files.</div>
          ) : (
            <ul className="file-list">
              {m.files.slice(0, 12).map((f) => (
                <li key={f} title={f}>
                  {f}
                </li>
              ))}
              {m.fileCount > 12 && (
                <li style={{ borderStyle: 'dashed', color: 'var(--text-faint)' }}>
                  …and {m.fileCount - 12} more
                </li>
              )}
            </ul>
          )}
        </Section>

        <Section title="Recent Work" count={m.recentCommits.length || undefined}>
          {m.recentCommits.length === 0 ? (
            <div className="empty-line">
              {scan.isGitRepo ? 'No recent commits touched these files.' : 'No git history available.'}
            </div>
          ) : (
            <ul className="report-list">
              {m.recentCommits.slice(0, 6).map((c) => (
                <li className="report-item commit" key={c.hash}>
                  <span className="commit-subject">{c.subject}</span>
                  <span className="commit-meta">
                    {c.shortHash} · {c.author} · {c.date || 'n/a'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Open Loops" count={m.openLoops.length || undefined}>
          {m.openLoops.length === 0 ? (
            <div className="empty-line">No open loops detected.</div>
          ) : (
            <ul className="loop-list">
              {m.openLoops.map((loop, i) => (
                <li key={i}>{loop}</li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Risk Signals">
          <div className="risk-reasons">
            {m.riskReasons.map((r, i) => (
              <div className={`risk-reason ${m.risk}`} key={i}>
                {r}
              </div>
            ))}
          </div>
        </Section>

        <Section title="Suggested Next Steps">
          <ul className="step-list">
            {m.suggestedNextSteps.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </Section>

        <Section title="Agent Actions">
          <div className="action-grid">
            {AGENT_ACTIONS.map((a) => (
              <button key={a.id} className="action-btn" onClick={() => onAction(a)}>
                <span className="a-label">
                  <Icon name={a.icon} size={14} />
                  {a.label}
                </span>
                <span className="a-desc">{a.description}</span>
              </button>
            ))}
          </div>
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

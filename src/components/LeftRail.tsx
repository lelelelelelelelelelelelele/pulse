import { useMemo } from 'react'
import type { RepoScan, RiskLevel } from '../types'
import { Icon } from '../lib/icons'

type RiskFilter = RiskLevel | 'all'

interface LeftRailProps {
  scan: RepoScan
  riskFilter: RiskFilter
  onRiskFilter: (r: RiskFilter) => void
  search: string
  onSearch: (q: string) => void
  onSelectModule: (id: string) => void
  onExportReport: () => void
  baselineAt: string | null
  onSnapshot: () => void
  onCompare: () => void
  onClearBaseline: () => void
}

const FILTERS: RiskFilter[] = ['all', 'high', 'medium', 'low']

export function LeftRail({
  scan,
  riskFilter,
  onRiskFilter,
  search,
  onSearch,
  onSelectModule,
  onExportReport,
  baselineAt,
  onSnapshot,
  onCompare,
  onClearBaseline,
}: LeftRailProps) {
  const { report } = scan
  const baselineLabel = baselineAt
    ? new Date(baselineAt).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null
  const counts = useMemo(() => {
    const c: Record<RiskFilter, number> = { all: scan.modules.length, high: 0, medium: 0, low: 0 }
    for (const m of scan.modules) c[m.risk]++
    return c
  }, [scan.modules])

  return (
    <aside className="rail">
      <section className="rail-section">
        <div className="search-wrap">
          <Icon name="search" size={14} />
          <input
            className="search-input"
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Search modules & files…"
            spellCheck={false}
            aria-label="Search modules and files"
          />
        </div>
        <div className="filter-row">
          {FILTERS.map((f) => (
            <button
              key={f}
              className="filter-chip"
              data-risk={f}
              data-active={riskFilter === f}
              onClick={() => onRiskFilter(f)}
            >
              {f} ({counts[f]})
            </button>
          ))}
        </div>
      </section>

      <section className="rail-section">
        <div className="rail-title">Timeline</div>
        <button className="btn btn-ghost btn-sm" style={{ width: '100%' }} onClick={onSnapshot}>
          <Icon name="camera" size={14} />
          {baselineLabel ? 'Update baseline snapshot' : 'Snapshot current scan'}
        </button>
        {baselineLabel && (
          <div className="baseline-row">
            <span className="baseline-meta">
              <Icon name="clock" size={12} />
              baseline · {baselineLabel}
            </span>
            <button className="icon-btn" onClick={onClearBaseline} title="Clear baseline" aria-label="Clear baseline">
              <Icon name="trash" size={13} />
            </button>
          </div>
        )}
        {baselineLabel && (
          <button className="btn btn-sm" style={{ width: '100%', marginTop: 6 }} onClick={onCompare}>
            <Icon name="compare" size={14} />
            Compare with current scan
          </button>
        )}
      </section>

      <section className="rail-section">
        <div className="rail-title">Overview</div>
        <div className="stat-grid">
          <Stat value={report.stats.fileCount} label="files" />
          <Stat value={report.stats.moduleCount} label="modules" />
          <Stat value={report.stats.commitCount} label="commits" />
          <Stat value={report.stats.todoCount} label="open loops" />
          <Stat value={report.stats.highRiskCount} label="high risk" alert={report.stats.highRiskCount > 0} />
          <Stat value={report.stats.untestedCodeModules} label="untested" alert={report.stats.untestedCodeModules > 0} />
        </div>
      </section>

      <section className="rail-section">
        <div className="rail-title">Recent Work</div>
        <ul className="report-list">
          {report.recentWork.map((w, i) => (
            <li className="report-item" key={i}>
              {scan.isGitRepo ? (
                <span className="mono">{w}</span>
              ) : (
                w
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="rail-section">
        <div className="rail-title">
          Open Loops
          <span>{report.openLoops.total}</span>
        </div>
        {report.openLoops.total === 0 ? (
          <div className="empty-line">No TODO / FIXME / HACK markers found.</div>
        ) : (
          <ul className="report-list">
            {Object.entries(report.openLoops.byKind).length > 0 && (
              <li className="report-item">
                {Object.entries(report.openLoops.byKind)
                  .map(([k, v]) => `${k} ${v}`)
                  .join('  ·  ')}
              </li>
            )}
            {report.openLoops.items.slice(0, 5).map((item, i) => (
              <li className="report-item" key={i}>
                <span className="mono">{item}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rail-section">
        <div className="rail-title">Highest Risk Modules</div>
        <ul className="report-list">
          {report.highestRiskModules.map((m) => (
            <li
              key={m.id}
              className="risk-row"
              onClick={() => onSelectModule(m.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && onSelectModule(m.id)}
            >
              <span className={`badge risk-${m.risk} dot`}>{m.risk}</span>
              <span className="grow">
                <div className="name">{m.name}</div>
                <div className="reason" title={m.reason}>
                  {m.reason}
                </div>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="rail-section">
        <div className="rail-title">Suggested Stage Plan</div>
        {report.stagePlan.map((s, i) => (
          <div className="stage" key={i} data-active={s.active}>
            <span className="stage-dot" />
            <span>
              <div className="stage-name">{s.stage}</div>
              <div className="stage-rationale">{s.rationale}</div>
            </span>
          </div>
        ))}
      </section>

      <section className="rail-section">
        <div className="rail-title">
          Control Plane
          <Icon name="layers" size={13} />
        </div>
        <div className="cp-list">
          {report.controlPlane.map((s) => (
            <div className="cp-row" key={s.stage} data-status={s.status} title={s.detail}>
              <span className="cp-dot" />
              <span className="cp-stage">{s.stage}</span>
              <span className="cp-status">{s.status}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="rail-section">
        <button className="btn btn-ghost btn-sm" style={{ width: '100%' }} onClick={onExportReport}>
          <Icon name="download" size={14} />
          Export report as Markdown
        </button>
      </section>
    </aside>
  )
}

function Stat({ value, label, alert }: { value: number; label: string; alert?: boolean }) {
  return (
    <div className={`stat${alert ? ' alert' : ''}`}>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  )
}

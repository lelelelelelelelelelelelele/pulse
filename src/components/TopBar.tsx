import { type FormEvent } from 'react'
import type { RepoScan } from '../types'
import { Icon } from '../lib/icons'

export type ViewMode = 'map' | 'episodes'

interface TopBarProps {
  repoPath: string
  onRepoPathChange: (value: string) => void
  onScan: () => void
  scanning: boolean
  scan: RepoScan | null
  view: ViewMode
  onView: (v: ViewMode) => void
}

export function TopBar({
  repoPath,
  onRepoPathChange,
  onScan,
  scanning,
  scan,
  view,
  onView,
}: TopBarProps) {
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!scanning) onScan()
  }

  return (
    <header className="topbar">
      <div className="brand">
        <span className="brand-mark">
          <Icon name="pulse" size={16} strokeWidth={2} />
        </span>
        <span className="brand-name">Pulse</span>
        <span className="brand-sub">Project Pulse Map</span>
      </div>

      {scan && (
        <div className="view-toggle" role="tablist" aria-label="View">
          <button
            role="tab"
            aria-selected={view === 'map'}
            data-active={view === 'map'}
            onClick={() => onView('map')}
          >
            <Icon name="pulse" size={14} />
            Map
          </button>
          <button
            role="tab"
            aria-selected={view === 'episodes'}
            data-active={view === 'episodes'}
            onClick={() => onView('episodes')}
          >
            <Icon name="episodes" size={14} />
            Episodes
            {scan.episodes.length > 0 && <span className="view-count">{scan.episodes.length}</span>}
          </button>
        </div>
      )}

      <form className="repo-form" onSubmit={submit}>
        <div className="repo-input-wrap">
          <Icon name="folder" size={15} />
          <input
            className="repo-input"
            value={repoPath}
            onChange={(e) => onRepoPathChange(e.target.value)}
            placeholder="/path/to/local/repository"
            spellCheck={false}
            autoComplete="off"
            aria-label="Local repository path"
          />
        </div>
        <button className="btn btn-primary" type="submit" disabled={scanning}>
          <Icon name="scan" size={15} strokeWidth={2} />
          {scanning ? 'Scanning…' : 'Scan Repository'}
        </button>
      </form>

      <div className="topbar-meta">
        {scan && (
          <>
            <span className={scan.isGitRepo ? 'ok' : ''}>
              {scan.isGitRepo ? '● git' : '○ no git'}
            </span>
            <span>{scan.files.length} files</span>
            <span>{scan.scanDurationMs} ms</span>
          </>
        )}
      </div>
    </header>
  )
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { DevelopmentEpisode, RepoScan, RiskLevel } from './types'
import { fetchInfo, scanRepo } from './api'
import { TopBar, type ViewMode } from './components/TopBar'
import { LeftRail } from './components/LeftRail'
import { GraphCanvas } from './components/GraphCanvas'
import { EpisodesView } from './components/EpisodesView'
import { NodePanel } from './components/NodePanel'
import { EpisodePanel } from './components/EpisodePanel'
import { PromptModal } from './components/PromptModal'
import { ComparisonModal } from './components/ComparisonModal'
import { Icon } from './lib/icons'
import { type AgentActionDef } from './lib/agentActions'
import {
  exportReportMarkdown,
  generateAgentPrompt,
  generateEpisodeReflectionPrompt,
} from './lib/promptGenerator'
import { type AnnotationMap, loadAnnotations, saveAnnotations } from './lib/annotations'
import {
  type ScanSnapshot,
  clearBaseline as clearBaselineStore,
  diffScans,
  loadBaseline,
  saveBaseline,
  toSnapshot,
} from './lib/compare'

type RiskFilter = RiskLevel | 'all'

const LAST_PATH_KEY = 'pulse:lastPath'

interface ModalState {
  title: string
  subtitle: string
  content: string
  fileName: string
}

function slug(input: string): string {
  return input.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'module'
}

export default function App() {
  const [repoPath, setRepoPath] = useState('')
  const [scan, setScan] = useState<RepoScan | null>(null)
  const [scanning, setScanning] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [view, setView] = useState<ViewMode>('map')
  const [selectedEpisodeId, setSelectedEpisodeId] = useState<string | null>(null)
  const [riskFilter, setRiskFilter] = useState<RiskFilter>('all')
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState<ModalState | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [annotations, setAnnotations] = useState<AnnotationMap>({})
  const [baseline, setBaseline] = useState<ScanSnapshot | null>(null)
  const [compareOpen, setCompareOpen] = useState(false)
  const didInit = useRef(false)

  const showToast = useCallback((message: string) => {
    setToast(message)
    window.setTimeout(() => setToast(null), 2400)
  }, [])

  const runScan = useCallback((path: string) => {
    setScanning(true)
    setError(null)
    scanRepo(path)
      .then((result) => {
        setScan(result)
        setSelectedId(null)
        setSelectedEpisodeId(null)
        setRepoPath(result.repoPath)
        try {
          localStorage.setItem(LAST_PATH_KEY, result.repoPath)
        } catch {
          /* ignore storage errors */
        }
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Scan failed.')
      })
      .finally(() => setScanning(false))
  }, [])

  // Land directly in the cockpit: resolve a default path, then auto-scan it.
  useEffect(() => {
    if (didInit.current) return
    didInit.current = true
    let initialPath = ''
    try {
      initialPath = localStorage.getItem(LAST_PATH_KEY) ?? ''
    } catch {
      /* ignore */
    }

    const start = (path: string) => {
      setRepoPath(path)
      runScan(path)
    }

    if (initialPath) {
      start(initialPath)
    } else {
      fetchInfo()
        .then((info) => start(info.cwd))
        .catch(() => start('.'))
    }
  }, [runScan])

  // When a scan lands on a (new) repo path, load that repo's saved annotations
  // and baseline snapshot from local storage.
  const scanRepoPath = scan?.repoPath
  useEffect(() => {
    if (!scanRepoPath) return
    setAnnotations(loadAnnotations(scanRepoPath))
    setBaseline(loadBaseline(scanRepoPath))
    setCompareOpen(false)
  }, [scanRepoPath])

  const selectedModule = scan?.modules.find((m) => m.id === selectedId) ?? null
  const selectedEpisode = scan?.episodes.find((e) => e.id === selectedEpisodeId) ?? null

  const switchView = useCallback((v: ViewMode) => setView(v), [])

  // Jump from an episode's "modules touched" into the architecture map.
  const openModuleFromEpisode = useCallback((moduleId: string) => {
    setView('map')
    setSelectedId(moduleId)
  }, [])

  const reflectOnEpisode = useCallback(
    (episode: DevelopmentEpisode) => {
      if (!scan) return
      const content = generateEpisodeReflectionPrompt(episode, scan)
      setModal({
        title: 'Episode reflection',
        subtitle: episode.title.slice(0, 60),
        content,
        fileName: `pulse-episode-${slug(episode.title.slice(0, 40))}.md`,
      })
    },
    [scan],
  )

  const setAnnotation = useCallback(
    (moduleId: string, text: string) => {
      if (!scan) return
      setAnnotations((prev) => {
        const next = { ...prev, [moduleId]: text }
        if (!text.trim()) delete next[moduleId]
        saveAnnotations(scan.repoPath, next)
        return next
      })
    },
    [scan],
  )

  const snapshotBaseline = useCallback(() => {
    if (!scan) return
    const snap = toSnapshot(scan)
    const persisted = saveBaseline(snap)
    setBaseline(snap)
    showToast(persisted ? 'Baseline snapshot saved' : 'Baseline set for this session (storage unavailable)')
  }, [scan, showToast])

  const clearBaseline = useCallback(() => {
    if (!scan) return
    clearBaselineStore(scan.repoPath)
    setBaseline(null)
    setCompareOpen(false)
    showToast('Baseline cleared')
  }, [scan, showToast])

  const diff = useMemo(
    () => (baseline && scan ? diffScans(baseline, scan) : null),
    [baseline, scan],
  )

  const openAction = useCallback(
    (action: AgentActionDef) => {
      if (!scan || !selectedModule) return
      const content = generateAgentPrompt(selectedModule, scan, action, annotations[selectedModule.id])
      setModal({
        title: action.label,
        subtitle: selectedModule.name,
        content,
        fileName: `pulse-${slug(selectedModule.name)}-${action.id}.md`,
      })
    },
    [scan, selectedModule, annotations],
  )

  const exportReport = useCallback(() => {
    if (!scan) return
    const md = exportReportMarkdown(scan)
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `pulse-report-${slug(scan.repoName)}.md`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    showToast('Project report exported as Markdown')
  }, [scan, showToast])

  return (
    <div className="app">
      <TopBar
        repoPath={repoPath}
        onRepoPathChange={setRepoPath}
        onScan={() => runScan(repoPath)}
        scanning={scanning}
        scan={scan}
        view={view}
        onView={switchView}
      />

      {!scan ? (
        <div className="center-state">
          {scanning ? (
            <div className="empty-card">
              <div className="spinner" />
              <h2>Scanning repository…</h2>
              <p>Reading the file tree, git history, and open loops locally.</p>
            </div>
          ) : error ? (
            <div className="empty-card">
              <div className="glyph">
                <Icon name="alert" size={40} strokeWidth={1.6} />
              </div>
              <h2>Could not scan that path</h2>
              <p className="error-banner" style={{ margin: '10px 0' }}>
                {error}
              </p>
              <p>Enter a valid local repository path above and press Scan Repository.</p>
            </div>
          ) : (
            <div className="empty-card">
              <div className="glyph">
                <Icon name="pulse" size={40} strokeWidth={1.6} />
              </div>
              <h2>Project Pulse Map</h2>
              <p>
                Enter a local repository path and press <code>Scan Repository</code> to turn it into a
                living architecture map.
              </p>
            </div>
          )}
        </div>
      ) : (
        <div
          className={`app-body${
            (view === 'map' && selectedModule) || (view === 'episodes' && selectedEpisode)
              ? ' has-panel'
              : ''
          }`}
        >
          <LeftRail
            scan={scan}
            riskFilter={riskFilter}
            onRiskFilter={setRiskFilter}
            search={search}
            onSearch={setSearch}
            onSelectModule={(id) => {
              setView('map')
              setSelectedId(id)
            }}
            onExportReport={exportReport}
            baselineAt={baseline?.generatedAt ?? null}
            onSnapshot={snapshotBaseline}
            onCompare={() => setCompareOpen(true)}
            onClearBaseline={clearBaseline}
          />
          {view === 'map' ? (
            <GraphCanvas
              scan={scan}
              selectedId={selectedId}
              onSelect={setSelectedId}
              riskFilter={riskFilter}
              search={search}
              annotations={annotations}
            />
          ) : (
            <EpisodesView
              scan={scan}
              selectedId={selectedEpisodeId}
              onSelect={setSelectedEpisodeId}
              search={search}
            />
          )}
          {view === 'map' && selectedModule && (
            <NodePanel
              module={selectedModule}
              scan={scan}
              annotation={annotations[selectedModule.id] ?? ''}
              onAnnotationChange={(text) => setAnnotation(selectedModule.id, text)}
              onClose={() => setSelectedId(null)}
              onAction={openAction}
            />
          )}
          {view === 'episodes' && selectedEpisode && (
            <EpisodePanel
              episode={selectedEpisode}
              scan={scan}
              onClose={() => setSelectedEpisodeId(null)}
              onReflect={reflectOnEpisode}
              onOpenModule={openModuleFromEpisode}
            />
          )}
        </div>
      )}

      {modal && (
        <PromptModal
          title={modal.title}
          subtitle={modal.subtitle}
          content={modal.content}
          fileName={modal.fileName}
          onClose={() => setModal(null)}
        />
      )}

      {compareOpen && diff && scan && (
        <ComparisonModal diff={diff} repoName={scan.repoName} onClose={() => setCompareOpen(false)} />
      )}

      {scan && error && <div className="toast">Scan error: {error}</div>}
      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}

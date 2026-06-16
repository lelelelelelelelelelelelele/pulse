import { useCallback, useEffect, useMemo } from 'react'
import {
  Background,
  BackgroundVariant,
  Controls,
  type Edge,
  MiniMap,
  type Node,
  type NodeMouseHandler,
  ReactFlow,
  useEdgesState,
  useNodesState,
} from '@xyflow/react'
import type { ProjectModule, RepoScan, RiskLevel } from '../types'
import type { AnnotationMap } from '../lib/annotations'
import { layoutModules } from '../lib/layout'
import { ModuleNode, type ModuleNodeData } from './nodes/ModuleNode'

interface GraphCanvasProps {
  scan: RepoScan
  selectedId: string | null
  onSelect: (id: string | null) => void
  riskFilter: RiskLevel | 'all'
  search: string
  annotations: AnnotationMap
}

const RISK_FILL: Record<RiskLevel, string> = {
  low: '#41b883',
  medium: '#e0a83a',
  high: '#f0555b',
}

function moduleMatches(m: ProjectModule, riskFilter: RiskLevel | 'all', q: string): boolean {
  if (riskFilter !== 'all' && m.risk !== riskFilter) return false
  if (q) {
    const needle = q.toLowerCase()
    const haystack = [m.name, m.type, m.category, ...m.files].join(' ').toLowerCase()
    if (!haystack.includes(needle)) return false
  }
  return true
}

export function GraphCanvas({
  scan,
  selectedId,
  onSelect,
  riskFilter,
  search,
  annotations,
}: GraphCanvasProps) {
  const nodeTypes = useMemo(() => ({ module: ModuleNode }), [])
  const positions = useMemo(() => layoutModules(scan.modules), [scan.modules])
  const scanKey = `${scan.repoPath}@${scan.generatedAt}`

  const [nodes, setNodes, onNodesChange] = useNodesState<Node<ModuleNodeData>>([])
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([])

  // Rebuild the graph when a new scan arrives.
  useEffect(() => {
    const built: Node<ModuleNodeData>[] = scan.modules.map((m) => ({
      id: m.id,
      type: 'module',
      position: positions[m.id] ?? { x: 0, y: 0 },
      data: { module: m, dimmed: false, hasNote: !!annotations[m.id]?.trim() },
      draggable: true,
    }))
    setNodes(built)
    setEdges(
      scan.edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        label: e.label,
        type: 'default',
      })),
    )
  }, [scanKey, scan.modules, scan.edges, positions, setNodes, setEdges])

  // Apply selection + filter/search styling without disturbing positions.
  useEffect(() => {
    const visible = new Map<string, boolean>()
    for (const m of scan.modules) visible.set(m.id, moduleMatches(m, riskFilter, search))

    setNodes((prev) =>
      prev.map((n) => ({
        ...n,
        selected: n.id === selectedId,
        data: {
          ...n.data,
          dimmed: !(visible.get(n.id) ?? true),
          hasNote: !!annotations[n.id]?.trim(),
        },
      })),
    )

    setEdges((prev) =>
      prev.map((e) => {
        const connected = e.source === selectedId || e.target === selectedId
        const faded = !(visible.get(e.source) ?? true) || !(visible.get(e.target) ?? true)
        return {
          ...e,
          animated: connected,
          style: {
            opacity: faded ? 0.18 : 1,
            stroke: connected ? 'var(--accent)' : undefined,
            strokeWidth: connected ? 2 : undefined,
          },
          labelStyle: { opacity: faded ? 0.18 : 1 },
        }
      }),
    )
  }, [selectedId, riskFilter, search, scan.modules, annotations, setNodes, setEdges])

  const onNodeClick = useCallback<NodeMouseHandler>(
    (_evt, node) => onSelect(node.id),
    [onSelect],
  )

  return (
    <div className="graph">
      <div className="graph-hint">
        <b>{scan.repoName}</b> · {scan.modules.length} modules ·{' '}
        click a node to open its report and agent actions.
      </div>
      <ReactFlow
        key={scanKey}
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={onNodeClick}
        onPaneClick={() => onSelect(null)}
        fitView
        fitViewOptions={{ padding: 0.22, maxZoom: 1.1 }}
        minZoom={0.2}
        maxZoom={1.8}
        proOptions={{ hideAttribution: true }}
      >
        <Background variant={BackgroundVariant.Dots} gap={22} size={1} color="#1b2433" />
        <Controls showInteractive={false} />
        <MiniMap
          pannable
          zoomable
          nodeColor={(n) => RISK_FILL[(n.data as ModuleNodeData).module.risk]}
          nodeStrokeWidth={0}
          maskColor="rgba(10,13,20,0.7)"
        />
      </ReactFlow>
    </div>
  )
}

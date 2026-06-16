import { Handle, Position } from '@xyflow/react'
import type { ProjectModule } from '../../types'
import { Icon, TYPE_COLOR_VAR, TYPE_ICON } from '../../lib/icons'

export interface ModuleNodeData {
  module: ProjectModule
  dimmed: boolean
  hasNote: boolean
  [key: string]: unknown
}

const TEST_LABEL: Record<ProjectModule['testSignal'], string> = {
  'has-tests': 'tested',
  'missing-tests': 'no tests',
  unknown: '—',
}

export function ModuleNode({ data, selected }: { data: ModuleNodeData; selected?: boolean }) {
  const { module: m, dimmed, hasNote } = data
  const accent = TYPE_COLOR_VAR[m.type]
  const loopCount = m.openLoops.length

  return (
    <div
      className={`node${selected ? ' selected' : ''}${dimmed ? ' dim' : ''}`}
      style={{ ['--node-accent' as string]: accent }}
    >
      <Handle type="target" position={Position.Left} />
      <div className="node-head">
        <span className="node-icon">
          <Icon name={TYPE_ICON[m.type]} size={14} />
        </span>
        <span className="node-name" title={m.name}>
          {m.name}
        </span>
      </div>
      <div className="node-type">{m.type}</div>
      <div className="node-badges">
        <span className={`badge risk-${m.risk} dot`}>{m.risk}</span>
        {loopCount > 0 && (
          <span className="badge loops">
            <Icon name="loop" size={11} strokeWidth={2} />
            {loopCount}
          </span>
        )}
        {hasNote && (
          <span className="badge note-badge" title="Has a manual annotation">
            <Icon name="note" size={11} strokeWidth={2} />
          </span>
        )}
      </div>
      <div className="node-foot">
        <span>
          {m.fileCount} file{m.fileCount === 1 ? '' : 's'}
        </span>
        <span>{TEST_LABEL[m.testSignal]}</span>
      </div>
      <Handle type="source" position={Position.Right} />
    </div>
  )
}

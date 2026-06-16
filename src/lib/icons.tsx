import type { ModuleType } from '../types'

type IconName =
  | 'pulse'
  | 'scan'
  | 'search'
  | 'folder'
  | 'git'
  | 'components'
  | 'pages'
  | 'backend'
  | 'data'
  | 'shared'
  | 'test'
  | 'docs'
  | 'automation'
  | 'unknown'
  | 'alert'
  | 'loop'
  | 'copy'
  | 'download'
  | 'close'
  | 'analyze'
  | 'plan'
  | 'flask'
  | 'refactor'
  | 'edit'
  | 'file'
  | 'note'
  | 'camera'
  | 'compare'
  | 'arrowUp'
  | 'arrowDown'
  | 'plus'
  | 'minus'
  | 'clock'
  | 'trash'
  | 'episodes'
  | 'route'
  | 'layers'
  | 'check'

const PATHS: Record<IconName, JSX.Element> = {
  pulse: <path d="M2 12h4l2-7 3 14 2-9 2 2h5" />,
  scan: (
    <>
      <path d="M3 7V5a2 2 0 0 1 2-2h2M21 7V5a2 2 0 0 0-2-2h-2M3 17v2a2 2 0 0 0 2 2h2M21 17v2a2 2 0 0 1-2 2h-2" />
      <path d="M3 12h18" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.3-4.3" />
    </>
  ),
  folder: <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
  git: (
    <>
      <circle cx="6" cy="6" r="2.5" />
      <circle cx="6" cy="18" r="2.5" />
      <circle cx="18" cy="9" r="2.5" />
      <path d="M6 8.5v7M18 11.5c0 4-6 1-12 4" />
    </>
  ),
  components: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </>
  ),
  pages: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M3 9h18M9 21V9" />
    </>
  ),
  backend: (
    <>
      <rect x="3" y="4" width="18" height="7" rx="1.5" />
      <rect x="3" y="13" width="18" height="7" rx="1.5" />
      <path d="M7 7.5h.01M7 16.5h.01" />
    </>
  ),
  data: (
    <>
      <ellipse cx="12" cy="5" rx="8" ry="3" />
      <path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" />
    </>
  ),
  shared: (
    <>
      <path d="M12 2 3 7v10l9 5 9-5V7z" />
      <path d="M12 22V12M3 7l9 5 9-5" />
    </>
  ),
  test: (
    <>
      <path d="M12 2 4 5v6c0 5 3.4 8.5 8 11 4.6-2.5 8-6 8-11V5z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  docs: (
    <>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6M8 13h8M8 17h6" />
    </>
  ),
  automation: (
    <>
      <path d="m5 7 4 4-4 4" />
      <path d="M13 16h6" />
      <rect x="2" y="3" width="20" height="18" rx="2" />
    </>
  ),
  unknown: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <path d="M9.5 9.5a2.5 2.5 0 0 1 4.5 1.5c0 1.5-2 2-2 3M12 17h.01" />
    </>
  ),
  alert: (
    <>
      <path d="M10.3 3.3 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.3a2 2 0 0 0-3.4 0z" />
      <path d="M12 9v4M12 17h.01" />
    </>
  ),
  loop: (
    <>
      <path d="M17 2l4 4-4 4" />
      <path d="M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4" />
      <path d="M21 13v1a4 4 0 0 1-4 4H3" />
    </>
  ),
  copy: (
    <>
      <rect x="9" y="9" width="12" height="12" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </>
  ),
  download: <path d="M12 3v12m0 0 4-4m-4 4-4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  analyze: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.3-4.3M11 8v6M8 11h6" />
    </>
  ),
  plan: (
    <>
      <path d="M8 6h13M8 12h13M8 18h13" />
      <path d="M3 6h.01M3 12h.01M3 18h.01" />
    </>
  ),
  flask: (
    <>
      <path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3" />
      <path d="M7 16h10" />
    </>
  ),
  refactor: (
    <>
      <path d="M3 7h6l2 3M3 7l3-3M3 7l3 3" />
      <path d="M21 17h-6l-2-3M21 17l-3 3M21 17l-3-3" />
    </>
  ),
  edit: (
    <>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
    </>
  ),
  file: (
    <>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6" />
    </>
  ),
  note: (
    <>
      <path d="M4 4h16v11l-5 5H4z" />
      <path d="M14 20v-5h5M8 9h8M8 13h4" />
    </>
  ),
  camera: (
    <>
      <path d="M3 8a2 2 0 0 1 2-2h2l1.5-2h7L17 6h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <circle cx="12" cy="12.5" r="3.2" />
    </>
  ),
  compare: (
    <>
      <path d="M6 3v14M6 17a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM18 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 7v10" />
      <path d="M10 5h5a3 3 0 0 1 3 3M14 19H9a3 3 0 0 1-3-3" />
    </>
  ),
  arrowUp: <path d="M12 19V5m0 0-6 6m6-6 6 6" />,
  arrowDown: <path d="M12 5v14m0 0 6-6m-6 6-6-6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  trash: (
    <>
      <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
      <path d="M10 11v6M14 11v6" />
    </>
  ),
  episodes: (
    <>
      <path d="M6 3v18" />
      <circle cx="6" cy="7" r="2.2" />
      <circle cx="6" cy="16" r="2.2" />
      <path d="M11 7h9M11 16h6" />
    </>
  ),
  route: (
    <>
      <circle cx="5" cy="6" r="2.2" />
      <circle cx="19" cy="18" r="2.2" />
      <path d="M5 8.2v3.8a4 4 0 0 0 4 4h7.8" />
    </>
  ),
  layers: (
    <>
      <path d="M12 2 2 7l10 5 10-5z" />
      <path d="m2 12 10 5 10-5" />
      <path d="m2 17 10 5 10-5" />
    </>
  ),
  check: <path d="M20 6 9 17l-5-5" />,
}

export function Icon({
  name,
  size = 16,
  strokeWidth = 1.75,
  className,
}: {
  name: IconName
  size?: number
  strokeWidth?: number
  className?: string
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {PATHS[name]}
    </svg>
  )
}

export const TYPE_ICON: Record<ModuleType, IconName> = {
  frontend: 'components',
  backend: 'backend',
  data: 'data',
  shared: 'shared',
  test: 'test',
  docs: 'docs',
  automation: 'automation',
  unknown: 'unknown',
}

export const TYPE_COLOR_VAR: Record<ModuleType, string> = {
  frontend: 'var(--t-frontend)',
  backend: 'var(--t-backend)',
  data: 'var(--t-data)',
  shared: 'var(--t-shared)',
  test: 'var(--t-test)',
  docs: 'var(--t-docs)',
  automation: 'var(--t-automation)',
  unknown: 'var(--t-unknown)',
}

export type { IconName }

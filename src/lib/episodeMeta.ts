import type { EpisodeKind, MethodologySignal, PatternTier } from '../types'
import type { IconName } from './icons'

export const KIND_META: Record<EpisodeKind, { label: string; colorVar: string; icon: IconName }> = {
  feature: { label: 'Feature', colorVar: 'var(--t-frontend)', icon: 'plus' },
  fix: { label: 'Fix', colorVar: 'var(--risk-high)', icon: 'alert' },
  refactor: { label: 'Refactor', colorVar: 'var(--t-backend)', icon: 'refactor' },
  docs: { label: 'Docs', colorVar: 'var(--t-docs)', icon: 'docs' },
  test: { label: 'Tests', colorVar: 'var(--risk-low)', icon: 'flask' },
  config: { label: 'Config', colorVar: 'var(--t-automation)', icon: 'automation' },
  chore: { label: 'Chore', colorVar: 'var(--t-unknown)', icon: 'edit' },
  mixed: { label: 'Mixed', colorVar: 'var(--t-shared)', icon: 'layers' },
}

export const SIGNAL_META: Record<
  MethodologySignal,
  { label: string; tone: 'healthy' | 'drift' | 'neutral' }
> = {
  'boundary-crossing': { label: 'boundary crossing', tone: 'drift' },
  'untested-change': { label: 'untested change', tone: 'drift' },
  'open-loop-churn': { label: 'open-loop churn', tone: 'drift' },
  'test-paired': { label: 'test-paired', tone: 'healthy' },
  'config-touch': { label: 'config touch', tone: 'neutral' },
  'docs-only': { label: 'docs only', tone: 'neutral' },
}

export const TIER_META: Record<PatternTier, { label: string; note: string }> = {
  local: { label: 'Local', note: 'Seen in this project only.' },
  'cross-project': { label: 'Cross-project', note: 'Promotion target — needs a second project.' },
  core: { label: 'Core Protocol', note: 'Earned only after cross-project recurrence.' },
}

export const TIER_ORDER: PatternTier[] = ['local', 'cross-project', 'core']

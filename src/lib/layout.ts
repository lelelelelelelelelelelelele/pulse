import type { ModuleCategory, ProjectModule } from '../types'

// Architecture reads left → right: entry points, frontend, shared, backend, data.
// Cross-cutting concerns (config, docs, automation) sit in the entry lane.
const LANE: Record<ModuleCategory, number> = {
  source: 0,
  pages: 0,
  config: 0,
  automation: 0,
  docs: 0,
  components: 1,
  hooks: 1,
  styles: 1,
  shared: 2,
  test: 2,
  backend: 3,
  data: 4,
  other: 4,
}

const LANE_X = 250
const LANE_X0 = 40
const NODE_H = 132
const TOP = 24

export interface XY {
  x: number
  y: number
}

/** Deterministic layered layout keyed by module id. */
export function layoutModules(modules: ProjectModule[]): Record<string, XY> {
  const lanes = new Map<number, ProjectModule[]>()
  for (const m of modules) {
    const lane = LANE[m.category] ?? 0
    const arr = lanes.get(lane)
    if (arr) arr.push(m)
    else lanes.set(lane, [m])
  }

  // Tallest lane defines the vertical center the others align around.
  let maxCount = 1
  for (const arr of lanes.values()) maxCount = Math.max(maxCount, arr.length)
  const fieldHeight = maxCount * NODE_H

  const positions: Record<string, XY> = {}
  for (const [lane, arr] of lanes) {
    const laneHeight = arr.length * NODE_H
    const offset = TOP + (fieldHeight - laneHeight) / 2
    arr.forEach((m, i) => {
      positions[m.id] = {
        x: LANE_X0 + lane * LANE_X,
        y: offset + i * NODE_H,
      }
    })
  }
  return positions
}

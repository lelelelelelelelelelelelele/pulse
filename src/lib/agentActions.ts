import type { AgentActionId, ProjectModule, RepoScan } from '../types'
import type { IconName } from './icons'

export interface AgentActionDef {
  id: AgentActionId
  label: string
  description: string
  icon: IconName
  /** The concrete task instruction injected into the generated prompt. */
  task: (module: ProjectModule) => string
}

export const AGENT_ACTIONS: AgentActionDef[] = [
  {
    id: 'analyze',
    label: 'Analyze this module',
    description: 'Map responsibilities, dependencies, and risks',
    icon: 'analyze',
    task: (m) =>
      `Analyze the "${m.name}" module. Summarize its responsibilities, key files, internal and external dependencies, and any architectural risks or smells you find. Do not change any code — produce an analysis only.`,
  },
  {
    id: 'plan',
    label: 'Draft implementation plan',
    description: 'Stepwise plan to resolve open loops',
    icon: 'plan',
    task: (m) =>
      `Draft a concrete, ordered implementation plan that resolves the open loops listed above for the "${m.name}" module. For each step, state the files involved, the expected change, and how it will be verified. Do not write code yet — produce the plan only.`,
  },
  {
    id: 'find-tests',
    label: 'Find missing tests',
    description: 'Identify untested paths and propose tests',
    icon: 'flask',
    task: (m) =>
      `Identify the most important untested behaviors in the "${m.name}" module. List the specific functions/paths lacking coverage, ranked by risk, and propose concrete test cases (inputs, expected outputs). If a test framework is already configured, scaffold the highest-priority tests.`,
  },
  {
    id: 'refactor',
    label: 'Refactor safely',
    description: 'Improve structure without behavior change',
    icon: 'refactor',
    task: (m) =>
      `Refactor the "${m.name}" module to improve clarity and structure WITHOUT changing observable behavior. Make small, reviewable changes. After each change, confirm existing tests still pass (or add characterization tests first if coverage is missing).`,
  },
  {
    id: 'update-docs',
    label: 'Update documentation',
    description: 'Sync docs with recent changes',
    icon: 'edit',
    task: (m) =>
      `Update the documentation for the "${m.name}" module so it reflects the current code and recent commits. Cover its purpose, public interface, and how it connects to neighboring modules. Keep it concise and accurate.`,
  },
]

export function getAction(id: AgentActionId): AgentActionDef {
  return AGENT_ACTIONS.find((a) => a.id === id) ?? AGENT_ACTIONS[0]
}

export interface PromptContext {
  module: ProjectModule
  scan: RepoScan
}

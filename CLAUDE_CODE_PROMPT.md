# Claude Code Prompt: Build Project Pulse Map Demo

You are building a local-first prototype called **Project Pulse Map**.

Short nickname / codename: **Pulse**.

Use "Pulse" as the informal project name in the UI where a short name feels better, and use "Project Pulse Map" when describing the full product concept.

## Product Thesis

Build a small but convincing demo of an architecture-aware project tracking cockpit.

The product should show that:

> Architecture is not a static diagram. It can become the operating surface for project tracking, reporting, and agent dispatch.

This is not a generic AI assistant and not a task manager. The core interaction is:

1. User selects or enters a local repository path.
2. The app scans the repository.
3. The app generates a simple architecture graph.
4. Each architecture node carries project state: files, recent commits, TODOs, tests, risk, and suggested next actions.
5. User clicks a node and sees a structured report.
6. User clicks an agent action and receives a ready-to-copy task prompt for Claude Code / Codex.

The first prototype can be heuristic. It does not need perfect architecture inference. It needs to make the product direction feel real.

## Build Target

Create a local web app that runs on the user's machine.

Preferred stack:

- Vite
- React
- TypeScript
- React Flow for the architecture graph
- Node.js backend or Vite server API for local repository scanning
- Plain CSS or Tailwind, whichever fits the existing setup best

If there is no existing repo, scaffold a new app.

The app should be runnable with:

```bash
npm install
npm run dev
```

## Core Demo Flow

### 1. Repo Input

First screen should be the actual tool, not a landing page.

Provide an input field for a local repository path, defaulting to the current project root if possible.

Primary action:

- Scan Repository

After scanning, show the cockpit.

### 2. Repository Scanner

Implement a local scanner that collects:

- file tree
- top-level folders
- important config files
- README or docs files
- TODO / FIXME / HACK comments
- test files
- package files
- recent git commits if the directory is a git repo

Use practical heuristics. Do not over-engineer.

Ignore:

- node_modules
- .git
- dist
- build
- coverage
- .next
- .cache
- vendor
- lockfiles except for metadata

Limit scanning to a reasonable number of files so the demo stays fast.

### 3. Architecture Node Inference

Infer architecture nodes from top-level folders and recognizable patterns.

Examples:

- `src/components` -> Components
- `src/pages` or `app` -> Routes / Pages
- `src/api`, `server`, `backend` -> Backend API
- `src/lib`, `utils` -> Shared Utilities
- `db`, `prisma`, `models` -> Data Layer
- `tests`, `__tests__` -> Tests
- `docs` -> Documentation
- `scripts` -> Scripts / Automation

Each node should include:

- name
- type
- description
- related files
- recent commits touching those files
- TODO/FIXME count
- test coverage signal: has tests / missing tests / unknown
- risk level: low / medium / high
- open loops
- suggested next steps

Risk heuristic can be simple:

- High: many TODOs, recent churn, no tests, important folder.
- Medium: some TODOs or recent churn.
- Low: stable or docs-only.

### 4. Architecture Graph UI

Use React Flow or a similar graph library.

The graph should be the center of the experience.

Node design:

- Show node name.
- Show small badges for risk and open loops.
- Use distinct visual treatment for node types.
- Clicking a node opens a side panel.

Edges can be heuristic:

- frontend/routes -> components
- components -> shared utilities
- backend/api -> data layer
- tests -> tested modules
- scripts -> project root or automation

The graph can be approximate. The demo should clearly communicate that the graph is a living project map.

### 5. Node Detail Panel

When a user clicks a node, show:

- Module Summary
- Related Files
- Recent Work
- Open Loops
- Risk Signals
- Suggested Next Steps
- Agent Actions

Agent actions:

- Analyze this module
- Draft implementation plan
- Find missing tests
- Refactor safely
- Update documentation

Clicking an action should generate a copyable prompt.

### 6. Agent Task Prompt Generator

For each action, generate a task prompt that includes structured context:

```text
You are working on the module: <module name>

Project context:
- Repo path:
- Module type:
- Related files:
- Recent commits:
- Open loops:
- Risk signals:

Task:
<specific action>

Constraints:
- Preserve existing behavior unless explicitly changing it.
- Read related files before editing.
- Add or update tests when behavior changes.
- Report what changed and what remains.
```

The prompt does not need to execute the agent. The first demo only needs to package the context well.

### 7. Project-Level Report

Add a project report section with:

- Recent Work Summary
- Open Loops Summary
- Highest Risk Modules
- Suggested Stage Plan

Stage plan should reflect the product philosophy:

- Explore quickly when project is small.
- Formalize boundaries as complexity grows.
- Add contracts and audits only for high-risk modules.

## Human-AI Collaboration Philosophy

The app should embody this workflow:

> Agents execute and explore. The platform tracks, reports, and progressively formalizes. Humans define reporting needs, acceptance criteria, and staged development paths.

Do not force heavy architecture or specs before development.

Instead, design the app around progressive formalization:

- Early project: lightweight tracking and reports.
- Growing project: architecture graph and module boundaries.
- Multi-agent or multi-human work: clearer interfaces and ownership.
- High-risk modules: contracts, tests, state audit, permissions.

## UI Direction

The app should feel like a serious developer cockpit, not a marketing website.

Design requirements:

- First screen is the working tool.
- Use a dense but clear layout.
- Graph area should dominate.
- Use a right side panel for node details.
- Use a top bar for repo path and scan action.
- Use compact cards only for repeated report items.
- Avoid oversized hero sections.
- Avoid decorative gradients and empty marketing copy.
- Use clear badges, icons, and status indicators.

Suggested layout:

- Top bar: app name, repo path input, scan button.
- Left rail: project report summary and filters.
- Center: architecture graph.
- Right panel: selected node report and agent actions.

## Data Model

Use types similar to:

```ts
type RepoScan = {
  repoPath: string;
  generatedAt: string;
  files: RepoFile[];
  commits: GitCommit[];
  todos: TodoItem[];
  modules: ProjectModule[];
  edges: ProjectEdge[];
  report: ProjectReport;
};

type ProjectModule = {
  id: string;
  name: string;
  type: "frontend" | "backend" | "data" | "shared" | "test" | "docs" | "automation" | "unknown";
  description: string;
  files: string[];
  recentCommits: GitCommit[];
  todos: TodoItem[];
  risk: "low" | "medium" | "high";
  openLoops: string[];
  suggestedNextSteps: string[];
  testSignal: "has-tests" | "missing-tests" | "unknown";
};
```

## Implementation Notes

Use Node filesystem APIs for scanning local repos.

Use `git log --name-only` or equivalent child process calls when available. If git is unavailable or the folder is not a git repo, degrade gracefully.

Use simple regexes for TODO extraction:

- TODO
- FIXME
- HACK
- XXX

Do not send repository contents to any external service in the first version.

Do not require authentication.

Do not require GitHub OAuth.

Do not build multi-agent execution yet. Only generate prompts.

## Acceptance Criteria

The demo is successful when:

1. A user can scan a local repo.
2. The app displays an architecture graph.
3. Graph nodes show risk and open-loop signals.
4. Clicking a node shows a useful report.
5. Agent action buttons generate copyable task prompts.
6. A project-level report summarizes recent work, open loops, and next stages.
7. The UI makes the core thesis obvious within 30 seconds.

## Nice-to-Have Features

Add only if the core flow is complete:

- Save last scanned repo path in local storage.
- Filter graph by risk.
- Search files/modules.
- Export project report as Markdown.
- Export selected agent prompt as Markdown.
- Compare two scans.
- Manual annotations on nodes.

## Important Product Boundary

Do not build a generic chatbot.

Do not build a full project management tool.

Do not build a complete spec-first system.

The demo should focus on one idea:

> A local repository can become a living architecture map, and that map can be used to track progress and dispatch coding agents with the right context.

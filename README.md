# Pulse — Project Pulse Map

An **architecture-aware project tracking cockpit**. Point it at a local repository and
Pulse turns it into a living architecture map: each node carries project state — files,
recent commits, maintained task docs, code markers, test signals, risk — and can dispatch a
ready-to-copy task prompt for a coding agent (Claude Code / Codex).

> Architecture is not a static diagram. It can become the operating surface for project
> tracking, reporting, and agent dispatch.

Pulse has two views, toggled in the top bar:

- **Map** — the architecture graph (modules, risk, tasks/open loops, agent dispatch).
- **Episodes** — a *Development Workflow Harness*: it reads commit history into
  **Development Episodes**, surfaces drift/methodology signals, and ranks recurring
  **workflow patterns** on a Local → Cross-project → Core ladder.

Everything runs **locally**. No external services, no auth, no GitHub OAuth — repository
contents never leave your machine.

## Run it

```bash
npm install
npm run dev
```

Then open the printed URL (default <http://localhost:5173>). Pulse auto-scans the project
root on load; change the path in the top bar and press **Scan Repository** to map any other
local repo. Your last path is remembered in local storage.

## What you get

- **Architecture graph** (React Flow) — modules inferred from folder structure, wired by
  heuristic edges (pages → components → shared, backend → data, tests → modules, …). Nodes
  show risk and open-loop badges.
- **Left rail** — project report: stats, recent work, open-loops summary, highest-risk
  modules, and a suggested **stage plan** (explore → formalize boundaries → contracts/tests
  → audit high-risk). Risk filter + module/file search.
- **Right panel** — per-module report: summary, related files, recent work, tasks/open loops,
  risk signals, suggested next steps, and **agent actions**.
- **Agent task prompts** — every action (Analyze / Plan / Find tests / Refactor / Update
  docs) generates a structured, copyable prompt with the module's context baked in.
  Per-module **annotations** (ownership, intent, acceptance criteria) are injected into
  those prompts as authoritative context.
- **Markdown export** — export the full project report or any single agent prompt.

## Development Workflow Harness (Episodes view)

The harness treats commit history as a source of reusable workflow knowledge — observe →
extract episodes → reflect → induce patterns.

- **Development Episodes** — commits are the anchor; an *episode* is the analysis unit.
  Adjacent same-author, same-day commits that share a module (or are tiny follow-ups) are
  grouped into one episode, classified by kind (feature / fix / refactor / docs / test /
  config / chore / mixed) and mapped to the modules they touched.
- **Methodology signals & drift** — each episode is tagged heuristically:
  `boundary-crossing` (wide blast radius), `untested-change`, `open-loop-churn`,
  `test-paired` (healthy), `config-touch`, `docs-only`.
- **Episode reflection (Stage 2)** — one click generates a copyable retrospective prompt
  (what solved · where drift · which rules · reusable workflow · evidence gaps). Local-only:
  Pulse never sends the episode anywhere; you paste the prompt into your own agent.
- **Pattern ladder (Stage 3)** — recurring shapes (fix-on-fix, ship-then-patch, untested
  velocity, change-paired-with-tests) surface as **Local** patterns. `execute → verify →
  report` and the `Intent → … → Memory` control protocol sit on the ladder as
  **Cross-project** / **Core** promotion targets — a single repo can't earn them, because
  *约束是挣来的* (constraint is earned, not assumed).
- **AI Coding Control Plane readout** — the left rail maps the repo's current state onto
  Intent → Context → Boundary → Action → Evidence → Verdict → Memory (covered / partial / gap).

## How it works

A Vite dev-server plugin (`vite-plugin-pulse.ts`) exposes a local `/api` surface backed by
Node filesystem + `git` calls:

| Path | Purpose |
| --- | --- |
| `GET /api/info` | server cwd (default scan target) |
| `GET /api/scan?path=…` | walk the repo, read git log + maintained task docs + code markers, infer modules/edges/report |

The scanner (`server/`) ignores `node_modules`, `.git`, `dist`, `build`, `coverage`, etc.,
caps the number of files for speed, and degrades gracefully when a folder is not a git repo.

```
server/
  walk.ts        file tree (ignore noise, cap count)
  git.ts         recent commits via `git log --name-only`
  todos.ts       Markdown task-doc + TODO / FIXME / HACK / XXX extraction
  inference.ts   module classification, risk, edges, report, control plane
  episodes.ts    commit grouping → episodes, signals, workflow patterns
  scan.ts        orchestrates a full RepoScan
src/
  components/    TopBar, LeftRail, GraphCanvas, ModuleNode, NodePanel, PromptModal,
                 EpisodesView, EpisodePanel, ComparisonModal
  lib/           agent actions, prompt generator, layout, icons, episode meta,
                 compare (baseline diff), annotations
  types.ts       shared RepoScan data model
```

## Scripts

- `npm run dev` — start the cockpit (dev server + local scan API)
- `npm run build` — production build
- `npm run preview` — preview the build (scan API still served locally)
- `npm run typecheck` — TypeScript check

## Scope (first prototype)

Heuristic, local-only, prompt-generating. It does **not** execute agents, require auth, or
send anything to the network. The point is to make one idea concrete: *a local repository
can become a living architecture map for tracking, staged planning, and agent dispatch.*

---

The original build brief lives in [`CLAUDE_CODE_PROMPT.md`](./CLAUDE_CODE_PROMPT.md).

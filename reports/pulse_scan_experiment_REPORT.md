# Pulse Scan Experiment Report

Date: 2026-07-04  
Scope: Apply the current Pulse scanner to three local projects with different shapes.

## Verdict

Pulse is already useful as a local project cockpit, especially after adding maintained task-document parsing. The strongest signal from this experiment is that project intent should live in a dedicated TODO/task document, while code TODO/FIXME markers should remain secondary evidence.

The current scanner separates three useful layers:

- Git history: what happened.
- Repository scan: what exists now.
- Maintained task docs: what the project still intends to do.

## Projects Scanned

| Project | Path | Files | Modules | Commits | Tasks / Open Loops | Episodes | Patterns | Main Signal |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Pulse | `/Users/lele/Documents/Projects/Pulse` | 37 | 6 | 5 | 10 | 1 | 2 | New `docs/TODO.md` is recognized as first-class `TASK` input. |
| Focus-Flow | `/Users/lele/Documents/Projects/Focus-Flow` | 223 | 12 | 80 | 0 | 25 | 4 | Strong history and structure, but no maintained TODO layer. |
| youshu-ledger-app | `/Users/lele/Documents/Projects/youshu-ledger-app` | 56 | 8 | 10 | 17 | 3 | 2 | Existing `docs/todo.md` becomes a useful planning layer. |

## Detailed Findings

### Pulse

- Open loops are all `TASK` items from `docs/TODO.md`.
- Medium-risk modules: Components, Shared Utilities, Backend API.
- No high-risk modules were detected.
- The TODO-doc feature works on Pulse itself and creates a clear project-level plan surface.

### Focus-Flow

- Pulse detected a larger, real application shape: 223 files, 12 modules, 80 commits.
- It found 25 development episodes and 4 workflow patterns.
- It found 0 tasks/open loops, which is probably not the same as "nothing remains to do".
- This shows the limit of relying only on git, structure, and code markers: project intent is invisible without a maintained task document.

### youshu-ledger-app

- Pulse recognized 17 `TASK` items from `docs/todo.md`.
- The demo module is medium risk; docs carry the active planning layer.
- This is a good proof case because the project is a static demo, not a standard app structure.

## Interpretation

The maintained TODO layer is important enough to be treated as part of the Pulse model, not as incidental metadata. A repo without task docs can still be mapped, but Pulse cannot know the project’s intended next work. A repo with `TODO.md`, `TASKS.md`, or `ROADMAP.md` gives Pulse a much better project-management signal.

## Risks And Gaps

| Gap | Impact | Suggested Fix |
| --- | --- | --- |
| UI still presents tasks and code markers mostly as one bucket. | Users may over-trust weak code comments or miss maintained tasks. | Add visual labels for `task-doc` vs `code-marker`. |
| Task docs are assigned to the Documentation module when they live in `docs/`. | Cross-module tasks may not appear on the most relevant code module. | Parse file/module references or add lightweight module tags. |
| Focus-Flow has no visible maintained task layer. | Pulse can summarize history but not current intent. | Add `docs/TODO.md` or `.pulse/tasks.md` to that repo and re-scan. |
| No tests yet for task-doc parsing. | Future parser changes could regress silently. | Add scanner unit tests around Markdown checkbox parsing. |

## Recommended Next Steps

1. Update the UI copy to call this layer "Tasks" or "Project TODOs", not just "open loops".
2. Add a small source badge: `TASK DOC` vs `CODE MARKER`.
3. Let users configure preferred task files, starting with `TODO.md`, `TASKS.md`, `ROADMAP.md`, and `docs/TODO.md`.
4. Try a second pass on Focus-Flow after adding a maintained TODO document.
5. Decide whether Pulse should later introduce `.pulse/` for annotations, task docs, baselines, and module metadata.

## Validation

- `npm run typecheck`: passed.
- `npm run build`: passed.
- API smoke test via `GET /api/scan?path=...`: passed for all three projects.
- Pulse self-scan detected 10 `TASK` items from `docs/TODO.md`.
- youshu-ledger-app scan detected 17 `TASK` items from `docs/todo.md`.


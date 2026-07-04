# Pulse TODO

This is the maintained task layer for Pulse. Keep durable product and engineering work here instead of relying on scattered code comments. Code TODO/FIXME/HACK markers are still scanned as weak local signals, but this document is the project-level source of truth.

## Product Direction

- [ ] Promote repo-local task documents as the preferred TODO source in the UI copy.
- [ ] Decide whether Pulse should recognize a conventional `.pulse/` folder for module notes, task docs, and baselines.
- [ ] Add a visible distinction between maintained tasks and code markers in the left rail and node panel.
- [ ] Define how task docs should map to modules when a task references multiple files or no file.

## Engineering

- [ ] Add tests for Markdown checkbox parsing in dedicated task documents.
- [ ] Add tests that code comments in ordinary Markdown prose are not misclassified as maintained tasks.
- [ ] Consider persisting annotations and baselines to repo-local files instead of only browser localStorage.
- [ ] Add an import/export path for Pulse metadata so state can move between machines.

## Documentation

- [ ] Document the supported task-doc filenames: `TODO.md`, `TODOS.md`, `TASKS.md`, and `ROADMAP.md`.
- [ ] Explain the state model: git history for what happened, scan results for current structure, task docs for intent, and code markers for weak evidence.

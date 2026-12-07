# iodisUI agent instructions

iodisUI is an independent, design-led, AI-native design system. Preserve its approved design decisions and existing assets. Work only within a task the Creative Director has authorized; production component work and architecture migration need separate approval.

## Roles

Approved role distribution:

- The Creative Director has final authority over design and architecture and approves significant changes.
- Design and product direction: the Creative Director, advised by ChatGPT (independent design systems advice).
- Routine technical decisions: Claude Code, which leads implementation within the approved scope.
- Independent technical assessment: Codex, which audits architecture and reviews technical work.
- Every agent communicates with the Creative Director in Bulgarian. Repository documentation and code stay in English.

## Session startup

- Read only this file, [the project state](docs/PROJECT_STATE.md) and [the roadmap](docs/ROADMAP.md). The project state is the operational checkpoint: status, active task, authorization boundaries, blockers and outstanding obligations. The roadmap is the product-level progress reference; it is not task authorization and cannot override an approved decision.
- At the start of every substantial session, reconcile the roadmap's priority, active task, owner, authorization and evidence against the latest repository state, and report any discrepancy. If live repository access fails, report the last verified revision and do not assume a snapshot is current.
- Retrieve the rest only when the task needs it: [the manifesto](docs/MANIFESTO.md) for design or architecture judgments, [the decision register](docs/DECISIONS.md) and [ADRs](docs/adr/) when touching a decided area, [audits](docs/audits/) for evidence, [the project history](docs/PROJECT_HISTORY.md) for past narrative, and [the reference index](docs/REFERENCES.md) for external sources.
- Treat `.references/` as read-only research material and do not index it recursively. Load only the external skills the task needs.

## Working rules

- Prefer deterministic scripts, validation and CI for repeatable operations. Exclude stock shadcn/ui styles, themes and composition defaults.
- Record significant decisions in `docs/DECISIONS.md` or an ADR, labelled approved, proposed, rejected or unresolved.
- Keep technical communication concise and tie findings to evidence.
- Divide substantial tasks into small, independently verifiable steps. Assign one bounded step at a time, with explicit acceptance criteria and a stopping condition. Review its results before authorizing the next step. Avoid loading context needed only for later steps.

## Tasks and handoff

- **Briefs.** A brief states the objective, scope, out of scope, acceptance criteria and validation. Every authorized task has one in the repository: a multi-checkpoint brief as `docs/tasks/NNN-name.md`, or, for a small task, a concise summary of its scope, acceptance criteria and validation in the project state's *Active task* table.
- **Ownership.** The authorized task owner maintains the checkpoint. Read-only reviewers and advisors report findings to the Creative Director and do not modify repository files.
- **Handoff.** The owner updates the project state's *Active task* table whenever the scope, status, blockers or next action materially changes, and at the end of every session, finished or not: owner, status, base commit, what is done, the next step and blockers. Keep the project state a short checkpoint: put evidence in an audit, and move superseded task detail to a dated entry in the project history.
- **Roadmap.** Mandatory for every agent. The owner checks the roadmap at every handoff and, in the same change as the project state, updates it whenever verified product capability, accepted deliverables, approved priorities or material blockers change, following [its maintenance protocol](docs/ROADMAP.md#4-permanent-maintenance-protocol). Do not modify unchanged content. Read-only reviewers and advisors report discrepancies and proposed updates; they do not write. Strategic or other significant roadmap changes need Creative Director approval.
- **Completion.** The owner updates the project state, the roadmap where affected, and any other affected documentation, then reports the changed files, validation results, branch, commit hash, push status and unresolved issues. A reviewer reports findings only. Stop and await acceptance.

## Repository synchronization

The shared remote is `origin` at [nedyo/iodisui-beta](https://github.com/nedyo/iodisui-beta). These rules apply to every implementation and review agent.

- Before making changes, verify the current branch, the working tree, and the remote status (`git fetch`, then compare with the upstream).
- Never overwrite another agent's work. Leave unrelated uncommitted changes untouched and out of your commits.
- Commit only task-related, validated changes, with descriptive commit messages, and push authorized commits to `origin`.
- Never force-push, rewrite shared history, or resolve conflicting changes automatically. Stop and report conflicts.
- Respect read-only review assignments. Do not commit or push changes outside the authorized scope.
- Keep `.references/`, dependencies, generated caches, credentials, and proprietary reference materials out of the repository.
- If synchronization fails, report the blocker instead of working around it.

# iodisUI agent instructions

iodisUI is an independent, design-led, AI-native design system. Preserve its approved design decisions and existing assets as you improve the engineering workflow. Phase 0A covers workspace setup, reference acquisition, documentation, and reproducible validation. Production component work and architecture migration require separate approval from the Creative Director.

## Roles

- The Creative Director has final authority over design and architecture. Obtain explicit approval before making significant architectural changes.
- ChatGPT provides independent design systems advice.
- Claude Code leads implementation within the approved scope.
- Codex audits architecture and reviews technical work.

## Working rules

- At the start of substantial tasks, read [the manifesto](docs/MANIFESTO.md) and [the project state](docs/PROJECT_STATE.md). Retrieve additional documents and references only when they are relevant.
- Treat repositories in `.references/` as read-only research material and follow the instructions in this workspace. Avoid recursive indexing of `.references/` by default. Load only the external skills needed for the task.
- Prefer deterministic scripts, validation, and CI for repeatable operations. Exclude stock shadcn/ui visual defaults, including its styles, themes, and composition defaults.
- Update `docs/PROJECT_STATE.md` after completed work. Record significant decisions in `docs/DECISIONS.md` or a dedicated ADR. Label each decision as approved, proposed, rejected, or unresolved.
- Keep technical communication concise and tie findings to evidence.

## Repository synchronization

The shared remote is `origin` at [nedyo/iodisui-beta](https://github.com/nedyo/iodisui-beta). These rules apply to every implementation and review agent.

- Read `AGENTS.md` and `docs/PROJECT_STATE.md` at the start of each substantial task.
- Before making changes, verify the current branch, the working tree, and the remote status (`git fetch`, then compare with the upstream).
- Never overwrite another agent's work. Leave unrelated uncommitted changes untouched and out of your commits.
- When an authorized task is complete, update the relevant project documentation.
- Commit only task-related, validated changes, with descriptive commit messages.
- Push authorized commits to `origin`.
- Report the branch, commit hash, validation results, and push status.
- Never force-push, rewrite shared history, or resolve conflicting changes automatically. Stop and report conflicts.
- Respect read-only review assignments. Do not commit or push changes outside the authorized scope.
- Keep `.references/`, dependencies, generated caches, credentials, and proprietary reference materials out of the repository.
- If synchronization fails, report the blocker instead of working around it.

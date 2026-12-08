@AGENTS.md

# Claude Code

## Every task
- Work from one issue on its own branch. Use plan mode: show the plan before editing.
- Run only the fast local checks; heavy suites (visual, all browsers) run in CI.
- Run `pnpm install --frozen-lockfile`, then `pnpm run check` and `pnpm test` (token package) when token paths change.
- At the end: update `STATUS.md`, push the branch, open the PR with `.github/pull_request_template.md`.
- After opening the PR, always watch CI and Codex; fix failures within the issue's scope without asking.
- Merge conflicts in append-only lists (`registry.json`, `index.ts`, `index.css`, `DESIGN.md`, `STATUS.md`): keep both sides.

## Git identity
- Agent commits use `Claude <noreply@anthropic.com>`. Never use or write a personal e-mail in commits or files.

## Never
- Merge a PR, approve it, or add or remove labels (including `gates-approved`).
- Push to `master`, force-push, or edit visual baselines locally (they are generated in CI on Linux).
- Read `docs/archive/`, `.references/` or `evidence/` folders unless the issue asks.

## Report to the Creative Director (Bulgarian, short)
Changed files, check results, branch, commit, PR link, open issues. Then stop once CI is green.

## Component work
Follow the Definition of Done in `docs/PLAN.md` §7.2 until the `/new-component` skill exists.

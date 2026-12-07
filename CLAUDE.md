@AGENTS.md

# Claude Code

## Every task
- Work from one issue on its own branch. Use plan mode: show the plan before editing.
- Run only the fast local checks; heavy suites (visual, all browsers) run in CI.
- Until the Stage 0 workspace exists, run `npm run check` and `npm test` with `--prefix tooling/tokens` when token paths change.
- At the end: update `STATUS.md`, push the branch, open the PR with `.github/pull_request_template.md`.

## Never
- Merge a PR, approve it, or add or remove labels (including `gates-approved`).
- Push to `master`, force-push, or edit visual baselines locally (they are generated in CI on Linux).
- Read `docs/archive/`, `.references/` or `evidence/` folders unless the issue asks.

## Report to the Creative Director (Bulgarian, short)
Changed files, check results, branch, commit, PR link, open issues. Then stop.

## Component work
Follow the Definition of Done in `docs/PLAN.md` §7.2 until the `/new-component` skill exists.

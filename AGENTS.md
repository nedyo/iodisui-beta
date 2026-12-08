# iodisUI agent rules

iodisUI is a design-led, AI-native design system: DTCG tokens → `@iodisui/tokens` · `@iodisui/css` (framework-agnostic) · `@iodisui/react` · shadcn registry `@iodis`. Architecture and process: `docs/adr/ADR-0003-*.md`.

## Start
Read `STATUS.md` and your issue or PR. Also read `DESIGN.md` to use components, `docs/DECISIONS.md` before touching a decided area, `docs/PLAN.md` for the plan. Read `docs/archive/` only if the issue asks.

## Roles
- Creative Director: design authority, visual approval; the only one who merges or labels.
- Claude Code: sole implementer. One issue = one branch = one PR.
- Codex: reviews every PR diff as PR comments; writes no files.
- Talk to the Creative Director in Bulgarian. Code, docs, commits, PRs in English.

## Rules
- Preserve approved design decisions and assets. No stock shadcn/ui styles, themes or composition.
- Every CSS value from an `--io-*` property. Never hand-edit generated token files; change `tokens/` only if the issue says so.
- Behavior: native HTML where the browser provides it; Base UI for overlays, focus management, positioning, typeahead.
- New dependency: exact pin, one-line justification in the PR.
- Change CI, test or lint config or visual baselines only if the issue says so, and state it in the PR.
- No audit files: evidence goes in the PR and CI.
- Figma writes only if the issue says so. `.references/` is read-only, never committed.

## Git
- Fetch first. Never push to `master`, force-push, rewrite shared history or auto-resolve conflicts (except the append-only lists in `CLAUDE.md`): stop and report.
- Commit only validated, task-related changes; no secrets, dependencies or caches.
- Done = PR open, required checks green, `STATUS.md` updated in the same PR.

## Code Review Rules
- Flag any CSS value that is not an --io-* custom property.
- Flag stock shadcn/ui styles, themes or composition, and UI library imports other than @iodisui/* and @base-ui/react.
- Flag changes to CI workflows, test/lint configs or visual baselines that the PR description does not declare under "Checks changed?".
- Flag edits to generated token files or to tokens/ that the linked issue does not authorize.
- Flag interactive components without keyboard tests or Storybook stories for every state.
- Behavior rule: native HTML where the browser provides it; Base UI for overlays, focus management, positioning and typeahead. Flag violations.

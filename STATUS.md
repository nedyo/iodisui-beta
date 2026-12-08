# iodisUI — STATUS

Updated: 2026-12-08 · `master` @ `bd7fd25`

## Now
Stage 0 · Step 0.3 Storybook (`apps/docs`) with Link stories, axe and keyboard tests · PR open for issue #4, awaiting Creative Director review and merge.

## Stage 0 steps
- [x] 0.1 ADR-0003, process files, partial archive, `docs/PLAN.md` (merged, PR #1)
- [x] 0.2 pnpm workspace: `packages/tokens`, `packages/css` (merged, PR #3)
- [ ] 0.3 Storybook, Link stories, a11y and keyboard tests (in review; Storybook 10.6.10, see Open obligations)
- [ ] 0.4 Required CI checks, visual baselines (Linux CI), `gate-guard`, Bulgarian PR report
- [ ] 0.5 `packages/react` Link, `@iodis` registry, Next.js smoke app, Tailwind and Bootstrap bridges
- [ ] 0.6 Per-PR preview (no GitHub Pages), `master` ruleset steps
- Agent push identity with code-owner approval: proposal in 0.4 or 0.6

## Delivered components
Link (inline, `packages/css/src/components/link.css`): accepted 2026-12-07; not yet through the Stage 0 pipeline.

## Decisions (newest first, one line each)
- 2026-12-07 Product architecture and delivery process (ADR-0003)
- 2026-12-07 Partial archive; this file replaces the project state and roadmap
- 2026-12-07 Reusable Link accepted; closes the Sofia Sans rendering obligation

## Blockers
None.

## Open obligations
Storybook is pinned to 10.6.10, not 11.x: `@storybook/test-runner` 0.26.1 supports only Storybook ≤10.6 and is marked end-of-support upstream. Decide before 0.4 whether to move to the Vitest addon on Storybook 11.

Stage-end manual check and token obligations: `docs/DECISIONS.md`.

# iodisUI — STATUS

Updated: 2026-12-08 · `master` @ `df92498`

## Now
Stage 0 · Step 0.2 pnpm workspace (`packages/tokens`, `packages/css`) · PR open for issue #2, awaiting Creative Director review and merge.

## Stage 0 steps
- [x] 0.1 ADR-0003, process files, partial archive, `docs/PLAN.md` (merged, PR #1)
- [ ] 0.2 pnpm workspace: `packages/tokens`, `packages/css` (in review)
- [ ] 0.3 Storybook, Link stories, a11y and keyboard tests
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
Stage-end manual check and token obligations: `docs/DECISIONS.md`.

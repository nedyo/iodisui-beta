# iodisUI — STATUS

Updated: 2026-12-08 · `master` @ `a1791c2`

## Now
Stage 0 · Step 0.6 Registry hosting and per-PR Storybook preview on GitHub Pages, `master` ruleset spec · PR open for issue #10, awaiting Creative Director review. Changes `.github/**`: needs `gates-approved`. The deploy job skips with a ⚠ until the repository is public (#12 check, then the Creative Director makes it public and sets Pages to the `gh-pages` branch). After publication the advisor applies the `master` ruleset from the PR description; Stage 0 is complete then. Next is Stage 1 components with Figma review.

## Pre-publication check
Issue #12: `docs/PUBLICATION-CHECK.md`. No secret in history; no blocker. Open for the Creative Director: author e-mail in commit metadata, no LICENSE.

## Stage 0 steps
- [x] 0.1 ADR-0003, process files, partial archive, `docs/PLAN.md` (merged, PR #1)
- [x] 0.2 pnpm workspace: `packages/tokens`, `packages/css` (merged, PR #3)
- [x] 0.3 Storybook, Link stories, a11y and keyboard tests (merged, PR #5; Storybook 10.6.10, see Open obligations)
- [x] 0.4 Required CI checks, visual baselines (Linux CI), `gate-guard`, Bulgarian PR report (merged; one `ci.yml` replaces `storybook.yml` and `token-validation.yml`)
- [x] 0.5 `packages/react` Link, `@iodis` registry, Next.js smoke app, Tailwind and Bootstrap bridges (merged, PR #9)
- [ ] 0.6 Registry hosting, per-PR preview (GitHub Pages), `master` ruleset to apply after publication (in review, PR for #10)
- Agent push identity with code-owner approval: not needed while only the advisor merges; revisit if that changes (`docs/DECISIONS.md`)

## Delivered components
Link (inline, `packages/css/src/components/link.css`, `packages/react/src/link.tsx`): accepted 2026-12-07; React wrapper and registry item `@iodis/link` added in 0.5.

## Decisions (newest first, one line each)
- 2026-12-08 Repository becomes public after the #12 check; registry and per-PR Storybook preview are hosted on GitHub Pages (`gh-pages` branch, no authentication); `master` is protected by the enforced ruleset
- 2026-12-08 Token bridges `tailwind.css` and `bootstrap.css` are generated next to the three Audit 011 artifacts; their hashes are unchanged
- 2026-12-08 Sofia Sans is loaded by an `<IodisFonts />` component (Google Fonts `<link>`), not a CSS `@import url()`, which Tailwind and Turbopack drop
- 2026-12-07 Product architecture and delivery process (ADR-0003)
- 2026-12-07 Partial archive; this file replaces the project state and roadmap
- 2026-12-07 Reusable Link accepted; closes the Sofia Sans rendering obligation

## Blockers
None.

## Open obligations
Storybook is pinned to 10.6.10, not 11.x: `@storybook/test-runner` 0.26.1 supports only Storybook ≤10.6 and is marked end-of-support upstream. Decide before 0.4 whether to move to the Vitest addon on Storybook 11.

Stage-end manual check and token obligations: `docs/DECISIONS.md`.

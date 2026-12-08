# iodisUI — STATUS

Updated: 2026-12-08 · `master` @ `a1791c2`

## Now
Stage 0 · Step 0.6 Registry hosting (Cloudflare Pages, token-protected `/r/`), per-PR Storybook preview, `master` ruleset spec · PR open for issue #10, awaiting Creative Director review. Changes `.github/**`: needs `gates-approved`. The deploy job skips with a ⚠ until the Cloudflare secrets exist (one-time steps in the PR). The `master` ruleset is not applied (plan limitation, procedural protection decided 2026-12-08); Stage 0 is complete when this merges; next is Stage 1 components with Figma review.

## Stage 0 steps
- [x] 0.1 ADR-0003, process files, partial archive, `docs/PLAN.md` (merged, PR #1)
- [x] 0.2 pnpm workspace: `packages/tokens`, `packages/css` (merged, PR #3)
- [x] 0.3 Storybook, Link stories, a11y and keyboard tests (merged, PR #5; Storybook 10.6.10, see Open obligations)
- [x] 0.4 Required CI checks, visual baselines (Linux CI), `gate-guard`, Bulgarian PR report (merged; one `ci.yml` replaces `storybook.yml` and `token-validation.yml`)
- [x] 0.5 `packages/react` Link, `@iodis` registry, Next.js smoke app, Tailwind and Bootstrap bridges (merged, PR #9)
- [ ] 0.6 Registry hosting, per-PR preview (Cloudflare Pages, no GitHub Pages), `master` ruleset spec, not applied (in review, PR for #10)
- Agent push identity and `master` ruleset: deferred until a GitHub Team organization exists (`docs/DECISIONS.md`)

## Delivered components
Link (inline, `packages/css/src/components/link.css`, `packages/react/src/link.tsx`): accepted 2026-12-07; React wrapper and registry item `@iodis/link` added in 0.5.

## Decisions (newest first, one line each)
- 2026-12-08 `master` protection stays procedural (rulesets are not enforced on a private repo with a personal account); revisit with a Team organization
- 2026-12-08 Registry and per-PR Storybook preview are hosted on Cloudflare Pages (free): `/r/` needs a bearer token (Pages Function), the Storybook preview is protected by Cloudflare Access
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

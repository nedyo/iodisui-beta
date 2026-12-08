# ADR-0003: Product architecture and delivery process

**Status:** Approved by the Creative Director, December 7, 2026. **Plan:** [docs/PLAN.md](../PLAN.md).

## Context

Two foundations are accepted: the DTCG token layer ([ADR-0002](ADR-0002-style-dictionary-canonical-token-compiler.md)) and the native CSS core ([ADR-0001](ADR-0001-native-css-and-framework-independent-core.md)). One component, Link, is delivered. The process produced evidence faster than product, and the architecture questions below stayed open. This ADR closes them and replaces the process.

## Decision: architecture

- **Layers and packages.** `@iodisui/tokens` (DTCG → CSS, plus Tailwind v4 and Bootstrap bridges), `@iodisui/css` (framework-agnostic component CSS, `--io-*` values only) and `@iodisui/react` (thin React components). Distribution: the shadcn registry `@iodis`. Stock shadcn/ui styles stay excluded.
- **Primary consumer.** Next.js, through a smoke app. Next.js is not a core dependency.
- **Behavior, system-wide.** Native HTML wherever the browser provides the behavior. Base UI for overlays, focus management, positioning and typeahead. React Aria is dropped. There is no Dialog pilot; Dialog is built as a normal component in Stage 3.
- **Stage 0 dependencies, exact pins:** pnpm, TypeScript, Vite, React, `@base-ui/react`, Storybook with addon-a11y and test-runner, axe, Playwright (the existing `1.65.1` pin), Next.js and Tailwind v4 (smoke app only), shadcn CLI, ESLint, Stylelint. Any other dependency needs a one-line justification in its PR.

This resolves the open items on the system-wide behavior engine, reference implementation, package boundaries and registry. ADR-0001 stands: the core stays framework-independent CSS, and behavior is the React layer.

## Decision: process

- **Creative Director:** design authority, visual approval, and the only person who merges or applies labels.
- **Claude Code:** sole implementer. One issue = one branch = one PR. It never merges and never labels.
- **Codex:** independent reviewer of every PR diff, as PR comments. No separate audit documents.
- **Claude chat advisor:** the next step, issue texts and plain-language plan review. **ChatGPT:** optional design critique, outside the delivery path.
- **Acceptance** = all required CI checks green + the Creative Director's visual approval + their merge. No new audit files.
- **State and decisions.** `STATUS.md` replaces the project state and roadmap. `docs/DECISIONS.md` is a one-page list of active decisions and open obligations. Earlier audits, briefs, history and the full register move to `docs/archive/`, read only when an issue asks.
- **Stage 0** runs as steps 0.1–0.6 in `STATUS.md`. Until the agent pushes under a separate identity with code-owner approval on `master` (proposed in 0.4 or 0.6), the agent's restraint is procedural, not technical. Visual baselines are generated only in CI on Linux. No GitHub Pages for previews.

## Consequences

- The deferred Phase 0C checks (real Safari, screen readers, real forced-colors modes, wrapped-fragment validator gaps) move to a manual check at the end of each stage. They are not waived.
- Approved design decisions, tokens and WCAG 2.2 AA are unchanged.

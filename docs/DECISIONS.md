# iodisUI — Active decisions and open obligations

One page. Add one line per decision, newest first within each section, and record architecture changes as an ADR. The full register up to December 7, 2026 is [archived](archive/DECISIONS.md).

## Active decisions

**Product and process**
- 2026-12-07 · Product architecture and delivery process: packages, `@iodis` registry, system-wide behavior rule, Stage 0 dependencies, roles and PR-based acceptance ([ADR-0003](adr/ADR-0003-product-architecture-and-delivery-process.md)).
- 2026-12-08 · The repository becomes public after the pre-publication check (#12); `master` is protected by the enforced ruleset, applied by the advisor after publication. The `@iodis` registry and the per-PR Storybook preview are hosted on GitHub Pages (`gh-pages` branch, no authentication). Until the repository is public the deploy job skips with a ⚠.
- 2026-12-08 · Repository moved to a fresh public repo `nedyo/iodisui-beta` with e-mail-free history (noreply identity only); the old repository is archived privately as `nedyo/iodisui-beta-archive`; the `master` ruleset is applied and active.
- 2026-12-07 · Partial archive: audits, task briefs, history, project state, roadmap and the full register are in `docs/archive/`; `STATUS.md` is the single state file.
- 2026-12-07 · **Reusable Link accepted** (`packages/css/src/components/link.css`, PAGE example, `DESIGN.md`). It closes the Phase 0C Sofia Sans rendering obligation.
- 2026-12-07 · Button foundation: native `<button>` with a minimal unavailable-state guard.
- Repository workflow: shared remote `origin` (nedyo/iodisui-beta); no force-push, history rewrite or automatic conflict resolution.
- Figma writes only when an issue explicitly authorizes them and targets iodisUI Beta ([references](REFERENCES.md#figma-references-and-migration-target)). `.references/` and the legacy checkout are read-only.

**Design**
- Preserve approved visual, token, component and accessibility contracts; evolve, do not redesign. Practical UI is the primary external reference.
- Preserved language: Warm Ground, Sofia Sans, Ink & Signal, contextual surfaces (`data-surface`), the two-band focus recipe.
- WCAG 2.2 AA is the target. Interaction mechanics are delegated to the browser or mature libraries wherever sufficient ([manifesto](MANIFESTO.md) principle 13).
- No stock shadcn/ui styles, themes or composition defaults; no framework-specific styling as design authority.

**Tokens and core**
- Native CSS and CSS custom properties are the framework-independent core ([ADR-0001](adr/ADR-0001-native-css-and-framework-independent-core.md)).
- 17 canonical DTCG inputs in `tokens/` (migrated byte for byte from legacy `8ec83455`), compiled by Style Dictionary `5.8.0` ([ADR-0002](adr/ADR-0002-style-dictionary-canonical-token-compiler.md)); generated artifacts are tracked and hash-checked; `px` shadow geometry. [Structure](../packages/tokens/README.md).
- Validation-only pins: Playwright `1.65.1`; PostCSS `8.5.34`, `postcss-custom-media` `12.0.4`, `@csstools/postcss-global-data` `4.0.0`.

## Open obligations (not waived)

- **Stage-end manual check:** real Safari (including Tab and Shift+Tab with link tabbing), screen readers, real platform forced-colors modes (e.g. Windows Contrast Themes), and the recorded validator gaps such as unasserted meeting edges between wrapped fragments.
- **Design review:** the opaque inner focus band (`--io-color-focus-inner`) on coloured surfaces. The approved focus recipe is unchanged.
- **Tokens:** keep exact pins and reassess the four moderate npm advisories in the Style Dictionary `glob`/`minimatch` chain. Any build consuming `media.css` must include the ADR-0013 custom-media output check. Source gaps: the four ADR-0031 Spinner paths, `breakpoint.min`, `grid.offset`; the ADR-0038 foreground-pair check needs the colour plan.
- **Deferred production validation:** additional brands, WebKit at a 32px default font, the browser support floor, a real application build (minification, class hashing, ADR-0014 compatibility lints).
- **Process:** closed 2026-12-08: the `master` ruleset is applied and agent push identity with code-owner approval is not needed while only the advisor merges. Closed 2026-12-07: the Creative Director confirmed that the Figma plan supports Code Connect.

## Still unresolved

- The workflow for changing canonical token inputs, and the contract for authoring new tokens.
- Figma-to-code mapping beyond Link (Code Connect is planned in [PLAN.md](PLAN.md)).

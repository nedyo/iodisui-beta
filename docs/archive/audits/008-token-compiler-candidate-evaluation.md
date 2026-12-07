# Audit 008 — Token compiler candidate evaluation

- **Date** December 2, 2026
- **Beta revision** `cc80e9aa5b6a09b81d1d33de613ad9969103ffc2` (`master`, equal to `origin/master` after `git fetch`)
- **Pinned legacy revision** `8ec83455c018ecb914affea4132c95381e7f85e0` (read through Git objects only)
- **Candidates** Style Dictionary `5.8.0` and Terrazzo `2.11.0`
- **Scope** Read-only evaluation of two candidates against the [approved acceptance fixture](007-token-pipeline-independent-review.md#approved-acceptance-fixture). No dependency was installed. No compiler, fixture, token or Figma asset was created or changed.
- **Review status** Pending Creative Director review. The recommendation is **proposed**. Compiler selection remains unresolved. [Decision register](../DECISIONS.md#unresolved-technical-decisions)

**Verdict.** Use Style Dictionary `5.8.0` for the first reduced-fixture experiment. It is the only candidate with verified behaviour on the pinned snapshot's DTCG forms, and its gaps are explicit iodisUI code behind stable, documented hooks. Terrazzo is stronger on standards and built-in typed alias validation, but its CSS plugin has implicit behaviours that touch mandatory contracts. This is a recommendation for an experiment, not an adoption decision.

Labels: **[V]** verified by reading documentation or source at the pinned tag, **[P]** prior evidence, **[D]** documented but not checked in source, **[I]** inferred, **[U]** unverified.

## Method

- Read `AGENTS.md`, the [manifesto](../../MANIFESTO.md), the [project state](../PROJECT_STATE.md), the [decision register](../DECISIONS.md), [Audit 006](006-token-pipeline-assessment.md) and [Audit 007](007-token-pipeline-independent-review.md).
- Credited the [Style Dictionary 5.8.0 smoke test](007-token-pipeline-independent-review.md#prior-evidence) from `reviews/packets/2026-11-29-tokens-r2/PACKET.md`, sections 3.3–3.4, at the pinned legacy revision. It was not repeated.
- Read the value forms in the pinned `tokens/` snapshot: colour objects with 4-decimal components, `alpha` and `hex`; dimension and duration objects; `fontFamily` with an `io.iodis.fallback` extension; layered shadows whose fields are all references.
- Queried the npm registry for versions, licences, engines and release dates, and GitHub for tags, contributors and recent activity.
- Fetched selected source files and official documentation at the release tags into a session scratch directory: [Style Dictionary `v5.8.0`](https://github.com/style-dictionary/style-dictionary/tree/v5.8.0) and [Terrazzo `@terrazzo/parser@2.11.0`](https://github.com/terrazzoapp/terrazzo/tree/%40terrazzo/parser%402.11.0). Paths and line numbers below are relative to those tags.
- Read `.references/kickstartDS/packages/tools/style-dictionary/` (`3d7c59f`) for integration patterns only.
- Both repositories were clean before and after the evaluation.

## 1. Versions, licensing and maintenance

| | Style Dictionary | Terrazzo |
| --- | --- | --- |
| Version | `style-dictionary@5.8.0`, published 2026-11-03, tag `v5.8.0` | `@terrazzo/cli`, `parser`, `plugin-css` and `token-tools` `2.11.0`, published 2026-11-27. 2.0.0 shipped 2026-03-17. |
| Licence | Apache-2.0 | MIT |
| Runtime | `engines.node >=22.0.0`, ESM [V] | No `engines` field. The CLI depends on `vite ^8.4.0`, which requires Node `^20.19.0 \|\| >=22.12.0` [V/I]. Local Node is v24.13.0. |
| Dependencies | 13 runtime dependencies, including colorjs.io, tinycolor2 and prettier | The CLI adds vite, tsx, chokidar and a YAML toolchain. The parser alone is light. |
| Maintainers | Two long-term core maintainers (229 and 124 commits). 51 commits since June 2026. Project started in 2017. | One dominant maintainer (606 of about 720 commits). 68 commits since June 2026. |
| Stability | v5 adds DTCG 2025.10 support incrementally: colour objects in 5.3.0, dimension objects in 5.4.0, duration objects in 5.7.0 (`CHANGELOG.md`) [V]. | 11 minor releases in 8 months. Earlier releases changed CSS colour output as "minor breaking" changes (`packages/plugin-css/CHANGELOG.md`) [V]. Pin exact versions. |

**DTCG claims and demonstrated support.**

- **Style Dictionary.** Its documentation states that the 2025.10 format "does not have full support yet" (`docs/src/content/docs/info/DTCG.mdx`, issue #1590) [V]. The 5.8.0 smoke test nevertheless processed the snapshot's colour, dimension, duration and shadow forms [P].
- **Terrazzo.** It advertises full DTCG 2025.10 support, including resolvers (`packages/parser/CHANGELOG.md`) [D]. It has never been run against the iodisUI snapshot [U].

## 2. Capability comparison

| Capability | Style Dictionary 5.8.0 | Terrazzo 2.11.0 |
| --- | --- | --- |
| Alias resolution | Built in. Missing aliases and cycles are collected and thrown by default (`lib/utils/references/resolveReferences.js:108-169`, `lib/StyleDictionary.js:542-556`) [V]. Resolved every snapshot alias in the smoke test [P]. | Built in. Missing alias, cycle and alias type mismatch all throw during parsing, before any build step (`packages/parser/src/parse/token.ts:470-570`, `packages/parser/src/logger.ts:123-140`) [V]. |
| Wrong-type alias | No `$type` check on references [V] | Built in [V] |
| Composite shadow | `shadow/css/shorthand` handles layered shadows with nested references (`lib/common/transforms.js:1495-1535`) [V]. Two-layer output with alpha `0.0588` and `0.0392` [P]. | Built in, but every partial alias becomes `var()` to the referenced token (`packages/token-tools/src/css/shadow.ts:13-35`) [V]. That requires Primitive properties, which legacy ADR-0006 forbids. |
| Colour output | Opaque colours become hex. Alpha colours become `rgba(int, int, int, a)` with alpha kept as written (`lib/common/transforms.js:488-502`) [V/P]. | colorjs.io default `serialize()`, or hex with `legacyHex` (`packages/token-tools/src/css/color.ts:16-41`) [V]. Computed-value equality with the fixture's hex and alpha values is [U]. |
| Custom transforms | Stable public API for transforms, formats, preprocessors and filters [V] | One `transform(token, options)` override per plugin or permutation (`www/src/pages/docs/integrations/css.md`) [V/D] |
| Theme permutations | None built in. One instance per permutation, as in the official multi-brand example (`docs/src/content/docs/getting-started/examples.md`) [V]. | DTCG Resolver Module and plugin-css `permutations` with a `prepare()` wrapper for any selector or `@media` block [D/V]. Resolver orthogonality is a source-level check that only warns (`packages/parser/src/resolver/load.ts:103-150`) [V]. |
| CSS generation | `css/variables` with nesting selector arrays, which allows `@media` wrappers (`lib/common/formats.js:144-193`) [V]. | Plain CSS. Aliases are always `var()` (`packages/plugin-css/src/transform.ts:59-78`) and are redeclared in each block (`packages/plugin-css/src/build.ts:290-298`) [V]. |
| CSS-name collision | Detected per file. Throws only with `log.warnings: 'error'` (`lib/StyleDictionary.js:699-783`) [V]. | Silently dropped: the first declaration wins (`packages/plugin-css/src/lib.ts:293-300`) [V]. |
| Determinism | No timestamp by default (`lib/common/formatHelpers/fileHeader.js:18`). Order follows the source [V]. Repeated runs untested [U]. | Tokens sorted alphabetically (`packages/parser/src/parse/process.ts:300-312`). No header [V]. Repeated runs untested [U]. |

## 3. Acceptance criteria classification

**B** built in, **C** configurable, **X** requires iodisUI-specific code, **N** unsupported, **U** unverified.

| Criterion | Style Dictionary | Terrazzo |
| --- | --- | --- |
| **Theme and fallback** | | |
| Link colour values for iodis and the synthetic brand, Light and Dark | B. Same transform path as the prior output. The Link values themselves are U. | B for resolution. Serialization U. |
| Brand and mode fallback, exactly one matching block, `color-scheme` | X: selectors, per-permutation instances, and `color-scheme`, which is not a token | C (`prepare` strings) plus X (selector model) |
| Each mode resolved separately | X (one instance per permutation) | B (resolver) |
| **Transforms and ownership** | | |
| `space/gap/sm` is `0.5rem` / `0.25rem`; density fallback | C (`size/pxToRem`) plus X (exception list) | X (no px-to-rem conversion built in) |
| `size/target/min` stays `24px`; unitless letter spacing | X. `size/pxToRem` returns a unitless `0` only incidentally (`lib/common/transforms.js:1113`). | X |
| Text stack from the `io.iodis.fallback` extension | X | X |
| Two-layer shadow with pinned alpha | B. Light alpha is P. Dark alpha is U. | X (`var()` to Primitives) plus U (alpha) |
| Raised shadow owned by the colour blocks and fallback | X | X |
| **Viewport** | | |
| Six exclusive `em` intervals | C (nested `@media` selector) plus pinned constants | C (`prepare`) plus pinned constants |
| `tokens.css` loads directly in plain HTML | B | B |
| `media.css` with the five `@custom-media` aliases | X (custom format) | X (custom plugin) |
| **Surface inheritance** | | |
| Five surface rules; each declaration one `var()` to an emitted property | C (`outputReferences` as a function). See [probe question 1](#6-questions-that-justify-a-technical-probe). | B for `var()`, plus X to prevent `var()` to non-emitted properties |
| PAGE literal `initial` | X (path override) | X |
| Nearest recognized host, status weight `600`, inherited `500` | Browser behaviour. Engine-independent. | Same |
| **Validation and repeatability** | | |
| Missing alias; same-type cycle | B; B | B; B |
| Wrong-type alias | N, so X (reuse the legacy validator) | B |
| CSS-name collision | C | N, so X |
| Segment-prefix conflict | X | X. Parser behaviour U. |
| Path claimed by two owners | X | X. Orthogonality is source-level and only warns. |
| Failure before output is written | C (`formatPlatform()` builds in memory) | B for parser errors. X for custom checks. |
| Property list contains exactly the public names and owners | X | X. `@terrazzo/plugin-token-listing` exists at 0.1.3, pre-1.0. |
| Byte-identical repeated runs | B. U across concatenated instances. | B. U. |
| Reversed rule order preserves computed results | Depends on the selector model. Engine-independent. | Same |

## 4. Integration burden

Owner assignment, the selector model, the surface exceptions, the viewport intervals, `media.css` and the property list are iodisUI code with either engine, as Audits 006 and 007 found. The line counts below are estimates [I].

- **Style Dictionary: about 350–500 lines of JavaScript plus constants.** Its own share is permutation orchestration (about 18 instances, concatenated in a fixed order) and about five small transforms. All behaviour is explicit and goes through stable, documented hooks. Complexity is moderate. Maintenance risk is low.
- **Terrazzo: about 250–400 lines plus resolver and configuration data.** Permutations come built in. The iodisUI code must work against implicit plugin behaviour: alias redeclaration, `var()` by default, first-wins deduplication and colour serialization. These touch mandatory contracts, including owner isolation, the exact property list and the exclusion of Primitive and Brand properties, and they have changed between minor releases. Maintenance risk is higher because of that coupling and the concentration on one maintainer.

**Validation is close to even.** Terrazzo's typed alias validation is largely offset because Audit 007 already requires reusing the legacy validator and independent cycle and ownership checks with any engine.

**Ownership requires a pass after alias resolution with either engine.** [V] `font/weight/*` is declared in both density files with identical resolved values, so legacy ADR-0013 assigns it to base. Terrazzo's modifier structure would place it in the density blocks.

**kickstartDS** (`packages/tools/style-dictionary`, Style Dictionary 3.x API) [V].

- **Reusable patterns.** One custom format that assembles base, theme and responsive rule groups (`formats/css/kds-variables.js`). JSON Schema validation of token data with ajv (`createTokens.js`).
- **Not reusable.** Its `min-width` media queries are not exclusive intervals. It deduplicates declarations by property name in a `Map`, which hides collisions. It reorders media queries with PostCSS. Its synchronous `formatter` API was replaced in Style Dictionary v4.

## 5. Recommendation

**Status: proposed. Pending Creative Director review. No experiment is authorized.**

Use Style Dictionary `5.8.0` for the first reduced acceptance fixture experiment.

- It is the only candidate with verified behaviour on the pinned snapshot's DTCG forms, including the fixture's Light shadow alpha values.
- Its gaps are explicit iodisUI code behind stable hooks, not implicit engine behaviour that touches mandatory contracts.
- Its maintenance base is broader.

Terrazzo remains stronger on standards (the Resolver Module) and on built-in typed alias validation. It is the comparison candidate if the orchestration code proves heavy.

## 6. Questions that justify a technical probe

1. **Style Dictionary: references and fatal collisions.** Can `outputReferences` as a function emit exactly one `var()` per surface declaration and resolve Semantic-to-Brand aliases to literal values, while CSS-name collisions remain fatal? The filtered-reference warning and the name-collision warning share `log.warnings` (`lib/StyleDictionary.js:699-800`), so `'error'` may make the intended filtered references fatal. The answer decides whether collision detection is configuration or iodisUI code.
2. **Style Dictionary: selector arrays or a custom format.** Can nested `css/variables` selector arrays express the full legacy ADR-0006 model: (0,3,0) colour selectors, `prefers-color-scheme` partitions, the plain fallback and exclusive `@media` intervals? Or is one custom format needed, given that `color-scheme` is not a token? This mainly changes the integration estimate.
3. **Terrazzo, only if a comparison run is authorized.** Does its default or `legacyHex` colour output reproduce `#482EC7` and alpha `0.0588` / `0.4784` as computed values? An 8-digit hex rounds `0.0588` to 15/255. Does alias redeclaration combined with per-permutation `include` keep every property in exactly one owner block?

Dark alpha, the Link hex values and byte-identical reruns are checks inside the fixture run itself, not reasons for a separate probe.

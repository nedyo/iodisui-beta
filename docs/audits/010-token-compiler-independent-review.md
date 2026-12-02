# Audit 010 — Independent review of the Phase 1B token compiler pilot

- **Date** December 2, 2026
- **Reviewer** Codex
- **Beta revision reviewed** `28157151b0eb246c0f1e5b9944fa8a70ab2f06a8` on `master`, equal to `origin/master` after fetch
- **Pinned legacy revision** `8ec83455c018ecb914affea4132c95381e7f85e0`
- **Scope** The [approved reduced fixture](007-token-pipeline-independent-review.md#approved-acceptance-fixture), the [candidate probes](008-token-compiler-candidate-evaluation.md#6-questions-that-justify-a-technical-probe), and the [implementation and evidence in Audit 009](009-token-compiler-acceptance-pilot.md)

## Independent reproduction

On Windows with Node `24.13.0`, npm `11.6.2`, Python `3.13.8` and Chrome `158.0.8127.36`, Codex reran the committed pilot harnesses with temporary output paths. The expected-value generator resolves the full pinned legacy inputs independently of the compiler. Audit 009, the tracked pilot evidence, and the implementation were preserved unchanged.

| Check | Independent result |
| --- | --- |
| Static validation and provenance | 16/16 passed. Both `--check` regenerations matched the tracked fixture and expected values from the pinned Git objects. Two fresh builds matched all three tracked outputs byte for byte. The property names and owners and the five `media.css` aliases matched. All six fixture mutations failed before output. |
| Chromium | 383/383 passed on normal and reversed rule order. The harness covers the 128-state theme matrix, 14 viewport cases and surface inheritance across all eight valid brand × mode × density states. All 150 computed-value snapshots were stable under reversal. |
| Negative controls | 8/8 detected. The density overlap failed 64 checks and the within-step alpha mutation failed 128 checks, as expected. |
| Style Dictionary probes | Results matched Audit 009. Nested selector arrays express the selector model, and the colour formatter adds `color-scheme`. The filtered-reference warning becomes fatal in strict mode. The built-in name check detects collisions within one file. The pilot checks names across runs and validates alias types in iodisUI code. |

The four regenerated reports were byte-identical to the tracked evidence. The first sandboxed runs could not read the pinned legacy checkout or start the local Chrome DevTools session. The authorized reruns with access to those resources produced the results above. Audit 009's separate density-control run with no results file remains unexplained. The runner captures stderr for that failure mode, and the independent rerun did not reproduce it.

## Scope decisions and integration cost

- **Link roles, approved for the pilot.** `context/link/default` and `context/link/inline-weight` are the colour and weight roles exercised by the approved surface criteria. The hover and outer-focus roles remain full-snapshot coverage. The reproduced CSS uses a single `var()` for each applicable surface declaration and literal `initial` for PAGE weight, where the label inherits `500` in the fixture.
- **Shadow geometry, approved for the pilot.** The two layers use `px` geometry consistent with the legacy ADR-0011 recipe. This approval is limited to the experiment. Chromium serializes computed `box-shadow` alpha at 8-bit precision, so the harness asserts computed geometry and alpha steps and checks the four exact pinned alphas in `--io-shadow-raised`.
- **Surface warnings, approved for the completed pilot.** Suppression is limited to the five surface runs. Those runs check targets against emitted owners, and the separate global name check covers collisions. During full-snapshot integration, replace suppression with a narrow surface formatter that emits a single validated `var()` per applicable role and literal `initial` for PAGE inline weight. Keep other Style Dictionary warnings visible and fatal.
- **Integration cost.** Audit 009 reports 202 dense code lines, or 374 formatted code lines, using a preprocessor, two transforms and one formatter. That is within the Audit 008 estimate. Engine hooks handle DTCG processing, alias resolution and most CSS serialization. iodisUI owns the selector and ownership rules, cross-run name checks, typed aliases, surface exceptions and the public output contract. The reduced fixture supports a further evaluation of this split. The cost of the missing full-snapshot rules is still open.

## Locked dependencies and npm findings

`npm ci` restored 106 packages to the ignored `experiments/002-token-compiler/node_modules/`. Style Dictionary resolved to `5.8.0`. The SHA-256 of `package-lock.json` was `D1B3C7CB53A197CED97C142D1BDF8F0B50FD0169D888B3ACEC1BCF7DB8843C71` before and after restoration. The dependency manifest and lockfile were preserved.

The registry audit on December 2 reported four moderate-severity package findings in one dependency chain. `style-dictionary@5.8.0` and `@bundled-es-modules/glob@13.0.6` are flagged through their dependencies. `glob@13.0.7` has an advisory on expansion limits for ignored patterns, and `minimatch@10.2.6` has advisories on denial of service and escaping correctness. The audit suggested changing Style Dictionary to `5.3.2`. The experimental pin remains in place, and the findings remain open for evaluation before any production dependency decision. [Glob advisory](https://github.com/advisories/GHSA-qxr8-q827-836c), [minimatch denial-of-service advisory](https://github.com/advisories/GHSA-g3hv-75wg-m249), [minimatch escaping advisory](https://github.com/advisories/GHSA-c859-jr93-m5j4)

## Remaining validation

- Port the legacy value-form check (`literal_ok`), the ADR-0013 Viewport-to-Primitives-only alias rule, the ADR-0038 allowed-alias table and mode-file path parity. Carry over the remaining unit exceptions, including `radius/full` and `px` strokes. Verify owner assignment against full-snapshot values. The pilot's type-based colour rule covers the tested types and needs review if other composites are present.
- Use an independent resolver to compare the full pinned snapshot's names, owners, CSS values and order independence against the legacy build contracts. Report missing Spinner paths and other source gaps. Preserve the separation between a Chromium evaluation and production browser and brand contrast acceptance.
- The pilot ran in Chromium on one Windows machine and one Node version. Firefox and WebKit coverage and the ADR-0013 PostCSS `@custom-media` development and production checks remain open. The deferred Phase 0C production obligations remain open, including the full PAGE visual comparison and Figma Dark hover and focus bindings, Sofia Sans rendering, real Safari with link tabbing enabled, screen-reader and other assistive technology checks, real platform forced colours, and the previously recorded validator gaps. [Phase 0C closure](../PROJECT_STATE.md#phase-0c-closure)

## Disposition

The Creative Director accepts Phase 1B as a completed, successful architecture experiment at the reviewed revision. Style Dictionary `5.8.0` is the preferred candidate for the next [full-snapshot evaluation](006-token-pipeline-assessment.md#5-smallest-recommended-next-experiment). Production compiler selection and dependency adoption remain unresolved. Terrazzo evaluation is deferred unless a concrete limitation justifies reconsideration. No subsequent implementation task is authorized. [Decision register](../DECISIONS.md#approved-in-phase-1b)

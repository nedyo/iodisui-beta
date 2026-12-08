# Audit 009 — Token compiler acceptance pilot (Style Dictionary 5.8.0)

- **Date** December 2, 2026
- **Beta base revision** `f3c9a029c63aa6202cfa239d2f28b1a3b1488e44` (`master`, equal to `origin/master` after `git fetch`)
- **Pinned legacy revision** `8ec83455c018ecb914affea4132c95381e7f85e0` (read through hash-checked Git objects only; the checkout was clean before and after)
- **Candidate** `style-dictionary` `5.8.0`, pinned exactly with its lockfile (106 packages, none with install scripts) in [`experiments/002-token-compiler/`](../../../experiments/002-token-compiler/README.md)
- **Scope** [Task 003](../tasks/003-token-compiler-acceptance-pilot.md): the [Audit 007 reduced fixture](007-token-pipeline-independent-review.md#approved-acceptance-fixture) and the two Style Dictionary questions in [Audit 008, section 6](008-token-compiler-candidate-evaluation.md#6-questions-that-justify-a-technical-probe). An experiment, not production adoption. No legacy file, canonical token, Figma asset or acceptance criterion changed. Terrazzo was not installed.
- **Review status** Pending independent Codex review and Creative Director approval. Compiler selection remains unresolved.

**Verdict.** Style Dictionary 5.8.0 passes every acceptance criterion of the reduced fixture. The iodisUI integration layer is one file of 202 dense code lines, or 374 lines after Prettier formatting at 100 columns. That is inside the 350–500 line estimate from Audit 008. Every mandatory contract was met through documented Style Dictionary hooks plus explicit iodisUI code. No contract needed a workaround against implicit engine behaviour. Two Style Dictionary behaviours need iodisUI code or a narrower configuration than Audit 008 hoped for: CSS name collision detection and the filtered-reference warning (probe 1).

## Method

1. **Fixture.** `scripts/extract-fixture.py` slices the 17 pinned DTCG files into the Audit 007 fixture: 8 Semantic tokens per mode, 6 per density, all 6 viewport files and two Link roles in all five surface files, plus every Brand and Primitive token they reference (34 primitives). Values, aliases and `$type` are copied unchanged, and `io.iodis.fallback` is kept. `$description` and `io.iodis.pairs` are dropped. The test-only brand `synthetic` points `brand.accent.<mode>.11` at `primitive.color.gray.<mode>.11`. `--check` regenerates the files byte-identically.
2. **Independent expectations.** `scripts/expected.py` resolves the public tokens from the full pinned snapshot, not from the fixture files. It uses its own resolver, its own CSS value rules taken from legacy ADR-0006, 0009, 0011, 0013, 0020, 0038 and 0041, the ADR-0013 owner order and its own definition of the synthetic brand. The browser probe also asserts the Audit 007 literals directly: `#482EC7` / `#B1B7FE`, `#5E5E68` / `#BDBDC3`, the four alphas, `0.5rem` / `0.25rem` and the 4 → 8 column switch.
3. **Candidate.** `compiler/build.mjs` runs 19 Style Dictionary instances: 8 brand × mode × density, 6 viewport ranges and 5 surfaces. It writes `tokens.css`, `media.css` and `properties.json` only after every run and check has passed. A build takes about 0.65 s.
4. **Checks.** `tests/static.mjs` has 16 deterministic checks, including the six mutations. `tests/chromium.mjs` runs 383 checks in Chrome 158.0.8127.36, on the CSS as built and with its 23 top-level rules reversed. `tests/negative-controls.mjs` applies eight CSS regressions that the probe must catch. `probes/sd-probes.mjs` holds the Audit 008 probes. Results are in `experiments/002-token-compiler/evidence/`.

## Results

**B** built in, **C** configuration, **X** iodisUI code (the Audit 008 classes). Every row passed.

| Criterion | Evidence | Class (Audit 008 → observed) |
| --- | --- | --- |
| Link colour `#482EC7` / `#B1B7FE` (iodis), `#5E5E68` / `#BDBDC3` (synthetic) | Computed `color` through `--io-context-link-default` equals the literal in every state of the matrix | B → B |
| Missing or unknown brand → iodis with mode kept; missing or invalid mode → system; one colour block and one density block; `color-scheme` follows the mode | 128 states: brand {iodis, synthetic, missing, `acme`} × mode {light, dark, missing, `sepia`} × system {light, dark} × density {default, compact, missing, `cozy`}. Exactly one colour, density, base and viewport block match in every state. The plain `:root` fallback is excluded. | X → X (selectors) + C (selector arrays) + X (`color-scheme` format) |
| `space/gap/sm` `0.5rem` / `0.25rem`; missing or invalid density → Default | Raw and computed values in all 128 states | C → X (see limitation 4) |
| `size/target/min` `24px`, letter spacing `0`, `"Sofia Sans", system-ui, sans-serif` | Exact raw strings for the dimensions. The family serializes with single quotes and its computed `font-family` equals the expected literal. | X → X |
| Raised shadow owned by the colour blocks and fallback; both layers with `0.0588` / `0.0392` (Light) and `0.4784` / `0.3216` (Dark) | The four-decimal alphas are exact in `--io-shadow-raised`. The computed `box-shadow` has two layers with the expected geometry and the same 8-bit alpha step (limitation 1). | B → B (built-in `shadow/css/shorthand`) |
| Six exclusive `em` intervals; 639/640 px at 16 px default and 1279/1280 px at 32 px default switch 4 → 8 columns and `1rem` → `1.5rem` | 14 widths (the ADR-0013 list plus the two 32 px cases). Exactly one viewport block matches, values follow the expected range and the root font measures 32 px in the 32 px cases. | C → C |
| `tokens.css` loads directly in plain HTML; five aliases in `media.css` | `<link>` in static HTML with attributes in markup gives the `xl` values at 1300 px. `media.css` has exactly the five `@custom-media` lines and `tokens.css` has none. | B, X → B, X |
| Five surface rules with both Link roles; nearest recognized host; status weight `600`; PAGE literal `initial`, empty computed value, inherited `500`; every other declaration one `var()` to an emitted property | CSSOM shows `initial` literally on `:root, [data-surface="page"]` and nine single `var()` declarations whose targets are colour or base owned. In all 8 brand × mode × density states: info beside danger, PAGE in info, danger in that PAGE, unknown in info, success, warning and root. The custom property is empty on `<html>` and on PAGE in info, and the label weight is `500` there. | C, X → C (`outputReferences` function) + X (`io/initial`) |
| Mutations fail before any output: missing alias, wrong-type alias, same-type cycle, CSS name collision, segment-prefix conflict, path claimed by two owners | Each mutation exits 1 with its own message, and the output directory is never created | B, N, B, C, X, X → B, X, B, X, X, X |
| Property list exactly matches the public names and owners | `properties.json` equals the 19 independent names and owners (7 colour, 5 base, 1 density, 3 viewport, 2 surface). `tokens.css` declares exactly those 19. | X → X |
| Byte-identical reruns; reversed rule order | Two fresh builds and the tracked `generated/` files are identical. All 150 value snapshots are identical with the rules reversed. | B, engine-independent → B |

**Negative controls.** The probe caught all eight regressions: a brand selector overlap, a non-exclusive density block (computed values stayed right, but two density blocks matched), PAGE weight `400`, an overlapping interval, equal densities, a wrong `color-scheme`, an alpha change within one 8-bit step (caught only by the exact custom property check) and a surface `var()` to a property that is not emitted.

## Probe answers (Audit 008, section 6)

1. **References and fatal collisions.** `outputReferences` emits exactly one `var(--io-<target>)` per surface role, and a function form can exclude a single token (1b, 1d). Without `outputReferences`, Semantic → Brand → Primitive resolves to a literal (1c). Two warnings conflict, as Audit 008 suspected.
   - A `var()` to a token outside the file raises the filtered-reference warning. With `log.warnings: "error"` that warning is fatal (1a). The surface runs therefore use `"disabled"`.
   - The name collision check only sees the tokens of one output file. It is fatal with `"error"` (1e), only a warning with `"warn"` (1f), and blind to colliding names in two files of the same platform even with `"error"` (1g). Every iodisUI block is its own file, so collision detection is **iodisUI code**: a 7-line pass over all 19 runs. A wrong-type alias is emitted silently, for example colour → `600` (1h).
2. **Selector arrays or a custom format.** Nested `css/variables` selector arrays express the whole selector model: (0,3,0) colour selectors, the `prefers-color-scheme` partitions, the plain fallback, (0,2,0) density blocks, exclusive `@media` intervals and the (0,1,0) surface rules (2a). `color-scheme` is not a token, and `css/variables` emits only token declarations (2b). It needs one custom format, `io/color-block`, of 8 lines using the public `formattedVariables` helper. Every other block uses the built-in `css/variables`.

## Integration complexity

`compiler/build.mjs` has 233 physical lines and 202 code lines. Thirty of them exceed 120 characters. After Prettier (3.10.1, bundled with Style Dictionary) at 100 columns it is 406 lines, of which 374 are code.

| Part | Code lines | Notes |
| --- | --- | --- |
| Pinned rules, inputs, setup | 27 | ADR constants: brands, modes, densities, the ADR-0013 interval table, the unit exceptions, ADR-0041 path |
| Validation Style Dictionary lacks | 39 | Duplicate path, segment prefix, typed alias (shadow fields included) |
| Style Dictionary hooks and the `compile` helper | 52 | 1 preprocessor (font fallback), 2 transforms (`io/dimension`, `io/initial`), 1 format (`io/color-block`), and a verbose retry for errors |
| Theme runs and selectors | 21 | 8 instances, brand and mode selectors, fallback, density and base files |
| Owners | 13 | One collection per path; colour by type; density when Default ≠ Compact; invariance checks |
| Viewport runs | 10 | 6 instances from the pinned interval table |
| Surface runs | 16 | Alias target check, `outputReferences` function, PAGE `initial` |
| Name check, assembly, outputs | 24 | Global collision and ADR-0005 name check, fixed block order, `media.css`, property list, atomic write |

- **Built in and used unchanged:** DTCG parsing, alias resolution with missing and circular detection, `name/kebab`, `color/css`, `fontFamily/css`, `shadow/css/shorthand`, `css/variables` with selector arrays and `outputReferences`. `name/kebab` matches the legacy `css_name` rule on all 205 public paths of the pinned snapshot, and a guard enforces it.
- **Complexity.** Control flow is linear: no class, no plugin layer, four small hooks. The fixture-specific parts are the path sets `PX_PATHS`, `UNITLESS_PATHS` and `PAGE_INITIAL`, and the type-based colour rule. A full snapshot needs the remaining unit exceptions from legacy ADR-0009 and ADR-0010, such as `radius/full` as `9999px` and `px` strokes, as data in those sets.
- **Maintenance burden.** Low to moderate. The version-sensitive dependencies are the transitive-transform semantics, the `outputReferences` function, `formattedVariables`, the `log.warnings` behaviour and `getPlatformTokens`. All are documented hooks or helpers that the probes exercise.
- **Not candidate code (separate):** `scripts/` (extraction, expectations and pinned reads: 343 code lines in Python) and `tests/` and `probes/` (409 code lines).

## Failures, limitations and workarounds

No acceptance check failed in the final runs. During development, four defects were found and fixed before the final run:

- PAGE `initial` was first emitted as `400`, because a non-transitive transform never reaches an alias token.
- The `2xl` interval first serialized as `(96em <= width)`.
- The collision check first scanned only one theme run.
- Chrome hides `cssRules` of `file://` stylesheets, so the probe now serves the page over loopback HTTP.

1. **Chromium alpha precision.** Computed `box-shadow` keeps 8-bit alpha: `0.0588` → `0.06`, `0.4784` → `0.48`. The pinned four-decimal values are only observable in the custom property, and are asserted there. The computed layers are asserted by 8-bit step and geometry. This is browser behaviour and independent of the candidate.
2. **Error reporting.** At `silent` verbosity, Style Dictionary reports a cycle only as "Some token references (1) could not be found". The build retries a failing run once at `verbose`, which names the cycle.
3. **Surface runs disable Style Dictionary warnings** (probe 1). The global iodisUI name check covers collisions. Any other Style Dictionary warning in those five runs is not surfaced.
4. **Units need a transitive transform.** The built-in `size/pxToRem` converts primitives before resolution. `primitive.size.24` serves both `size/target/min` (`24px`) and `size/icon/lg` (`1.5rem`) in the full snapshot, so units are applied after resolution by path in `io/dimension`. Primitives keep their DTCG objects.
5. **Serialization differs but is equivalent.** Hex is lowercase and the family uses single quotes. `color/css` derives colour from `components`, not `hex`; when the two disagree the components win (probe observation). They agree throughout the fixture. Computed values match in every check.
6. **Owner rule.** "Contains a colour" is implemented as `$type` colour or shadow. That is sufficient for the fixture's types. A future composite type such as border would need a value-based rule.
7. **Validation not ported.** Not ported, because the fixture does not need it:
   - the legacy value-form check (`literal_ok`);
   - the ADR-0013 rule that Viewport tokens alias only Primitives;
   - the ADR-0038 allowed-alias table;
   - path parity between mode files.
   A full snapshot would require them.
8. **Harness transient.** One of four full negative-control runs recorded exit 1 with no results file for the density control. The same control then passed in three direct runs and two further full runs. The cause is unknown. A second session was active in the workspace at the time. The runner now records stderr when results are missing.
9. **Coverage.** Chromium only, on one Windows machine and one Node version. Firefox and WebKit, the PostCSS `@custom-media` consumption of `media.css` (ADR-0013 dev and production test), Safari and assistive technology remain later gates, as does the deferred Phase 0C evidence.

## Reproduction from a clean clone

A second Claude Code session reran the README commands at `a1c7e6f` in a fresh clone, read-only and with `npm ci`. Every result matched:

- builds byte-identical to `generated/`
- static 16/16, Chromium 383/383 and negative controls 8/8 (the density control failed 64 checks as intended)
- the probes, and both `--check` regenerations against `8ec83455`

It found two discrepancies, corrected in the follow-up commit:

- The formatted total is 406 lines, not 407.
- `evidence/chromium.json` recorded the absolute CSS path. It now records the path relative to the experiment.

This rerun is not the independent Codex review.

## Unresolved questions

- **Fixture interpretation.** "Both inline Link roles" was read as `context/link/default` and `context/link/inline-weight`, the roles whose colour and weight the criteria test. `context/link/hover` and `context/focus/outer` are outside the slice. The reviewer should confirm this reading.
- **Shadow geometry unit.** Shadow geometry is emitted in `px`, following the legacy ADR-0011 recipe. No ADR fixes a CSS unit (Audit 006, gap 6).
- **Suppressed warnings.** Should `log.warnings: "disabled"` in the surface runs be accepted, or replaced by emitting surface rules through a custom format that never triggers the filtered-reference warning? That would add about 5 lines.
- **Next step.** Whether the [full-snapshot experiment](006-token-pipeline-assessment.md#5-smallest-recommended-next-experiment) and the Terrazzo comparison run should be authorized. Both remain proposals.

## Recommendation

**Proposed.** Style Dictionary 5.8.0 meets the reduced fixture with a maintainable integration layer. It can be considered for the separately authorized full-snapshot experiment. That experiment should first port the validation listed in limitation 7 and settle the open questions above. This is evidence for a candidate, not an adoption decision.

# Audit 013 — Phase 2D.1 independent expected-value validation

- **Date** December 3, 2026
- **Beta base revision** `8d5c6c208fe2178fdbf31d917d87c8e51de6b9f6` (`master`, equal to `origin/master` after `git fetch`)
- **Inputs** The 17 canonical DTCG files in `tokens/`, unchanged since Phase 2A, and the pinned legacy ADRs at `8ec83455c018ecb914affea4132c95381e7f85e0`, consulted selectively and read only from Git objects: ADR-0006, 0009, 0010, 0011, 0012, 0013, 0020, 0024, 0031, 0038 and 0041.
- **Scope** Subtask 2D.1 of the [Phase 2 brief](../tasks/004-phase-2-token-foundations.md#checkpoints): a permanent independent resolver under `tooling/tokens/` and the comparison of the tracked artifacts with it. The compiler, its rules, the canonical inputs, the generated artifacts, Style Dictionary and its lockfile, the experiments, audits 000 to 012, the legacy repository and Figma are unchanged.
- **Status** Phase 2D is not complete. Subtask 2D.2, browser regression validation, is pending. Phases 2B and 2C still await independent review.

**Verdict.** An independent resolver derives every expected name, owner and value from the canonical inputs and restated legacy contracts. It reads no compiler code or output. The tracked `src/tokens/` artifacts match it in every check: 313,733 of 313,733 pass. These cover all 205 public properties and their owners, and the resolved values in 96 document states at 14 viewport conditions. They also cover 28 surface trees, the ADR-0041 page exception, the exclusion of private and Figma-only names and the five `@custom-media` definitions. All 27 artifact and 5 input negative controls fail in their named check group.

## What was built

| File | Role | Lines |
| --- | --- | --- |
| `tooling/tokens/independent/resolver.py` | Reads the 17 inputs, resolves aliases with its own walk, derives public names, owners and expected CSS values from contracts restated from the ADRs | 364 |
| `tooling/tokens/independent/cascade.py` | Strict reader and cascade evaluator for the CSS subset the artifacts use: selectors, specificity, media, inheritance, `var()` and `initial` | 252 |
| `tooling/tokens/independent/verify.py` | CLI: offline provenance, then expectations, then comparison with `src/tokens/`, grouped results and an optional JSON report | 364 |
| `tooling/tokens/tests/independent.test.mjs` | 37 tests: two positive runs, 32 negative controls, two provenance guards and an independence guard | 161 |
| `tooling/tokens/package.json` | Adds `npm run verify`. No dependency change. | +1 |

**Independence.** The verifier is written in Python with only the standard library. It shares no code, configuration or data with `compile.mjs`, `rules.mjs` or `validate.mjs`. A test fails if `resolver.py` or `cascade.py` mentions the compiler, Style Dictionary or an artifact file, or imports anything but `re`, `json` or `os`. It reuses only the Phase 2A provenance verifier, which it runs before reading any input. Each contract is restated from the ADR it cites, so the compiler and the expectation would both need the same error to agree on a wrong value. Expectations are recomputed on every run and never read from the artifacts.

## Contracts restated from the legacy ADRs

- **Names and exclusion** (ADR-0005, 0006, 0013, 0016). Public: Semantic, Density, Viewport and Surface paths, as `--io-` plus the path with `-` between segments. Private: every `primitive.*` and `brand.*` path. Not exported: `breakpoint.min` and `grid.offset`. Mode files must hold the same paths and types, and no path may belong to two collections.
- **Owners** (ADR-0006, 0013, 0038), in order: a resolved value containing a colour, composites included, is `color`. A Viewport path is `viewport`. A value that differs between Default and Compact is `density`, and every other value is `base`. Surface paths are `surface`. A value that varies by brand or mode without a colour fails.
- **Values** (ADR-0006, 0009 to 0012, 0020, 0024). Opaque colours are `#rrggbb`. Translucent colours are `rgba(r, g, b, a)`, with the alpha as pinned to four decimals. Dimensions are `rem` (px / 16), except `size.target.min`, `radius.full` (`9999px`) and `stroke.*` in `px`, and `font.letter-spacing.default`, which is unitless. Durations are in `ms` and easings are `cubic-bezier()`. Weights and numbers are unitless. A family is the quoted name followed by its `io.iodis.fallback` items. Shadows keep their layers in order, with `px` geometry and resolved colours.
- **States** (ADR-0006). A missing or unknown `data-brand` resolves to iodis. A missing or invalid `data-mode` follows `prefers-color-scheme`. Any `data-density` other than `compact` is Default. The plain `:root` fallback is iodis Light.
- **Viewport** (ADR-0013). The six literal `em` intervals. Viewport tokens alias Primitives only and never resolve to a colour. The `@custom-media` lower bounds are cross-checked against `primitive.breakpoint.<px>` / 16.
- **Surfaces** (ADR-0038, 0041). Five rules with specificity (0,1,0). Each role is one `var()` to the Semantic or Density property its input aliases. `context.link.inline-weight` on page is the literal `initial`. The nearest known `data-surface` applies, and no known value means page.

**Serialization equivalence.** The comparison ignores only hex case, quote style and whitespace, under the approved Phase 1A rule. Units and numbers must match exactly, so `0.12s` for `120ms`, `0rem` for `0` letter spacing and `1.5rem` for `24px` all fail.

## Checks and results

On Windows with Python `3.13.8`, Node `24.13.0` and npm `11.6.2`, `npm run verify --prefix tooling/tokens` passed in about 3 s:

| Group | Passed | What it covers |
| --- | --- | --- |
| provenance | 1/1 | Offline `verify-provenance.py` (20/20) before any input is read |
| artifacts | 3/3 | `tokens.css`, `media.css` and `properties.json` present |
| inventory | 206/206 | All 205 names and owners in `properties.json` equal the expectation, and `tokens.css` declares exactly that set. Owners: 97 colour, 65 base, 19 density, 3 viewport, 21 surface. |
| private | 15/15 | No Primitive, Brand, `--io-breakpoint-min` or `--io-grid-offset` name in any artifact |
| media | 12/12 | `media.css` holds exactly the five ADR-0013 `@custom-media` definitions (`sm` 40em to `2xl` 96em). `tokens.css` holds none. |
| blocks | 239/239 | 19 rules. Each holds exactly one owner's complete set. Specificity: fallback (0,1,0), colour (0,3,0), density (0,2,0), surface (0,1,0). The fallback equals iodis Light with `color-scheme: light`. Viewport rules equal the six intervals and their range values. |
| surface-rules | 105/105 | 5 × 21 declared values: the expected `var()` target per role and `initial` for page inline weight |
| exclusivity | 4,032/4,032 | Exactly one colour, one density and one viewport rule match in each context |
| order | 4,032/4,032 | Computed values are identical with the rules reversed, for every root context and surface tree |
| values | 248,640/248,640 | Every computed root property, and `color-scheme`, equals the expectation |
| surfaces | 56,448/56,448 | 21 roles × 28 trees × 96 states, resolved through `var()` on the host |

- **Contexts.** The ADR-0006 build-test matrix is used, with an explicit `default` density added: brand {iodis, missing, unknown} × mode {light, dark, missing, invalid} × system {light, dark} × density {compact, default, missing, invalid}, making 96 states. Each is evaluated at the ADR-0013 test widths 320, 639, 640, 767, 768, 1023, 1024, 1279, 1280, 1535, 1536 and 1920 px with a 16 px root, and at 1279 and 1280 px with a 32 px root, which gives `base` and `sm`. That makes 1,344 contexts.
- **Surface trees** (ADR-0038 build test), evaluated at 1280 px in each state: `<html>` alone, each of the five surfaces, page inside each status, a status inside page inside another status (12), an unknown value inside each status, an unknown value alone and inside page. The page inline weight resolves to the guaranteed-invalid value, so `var(--io-context-link-inline-weight, inherit)` falls back to `inherit`. On a status it resolves to `600`.
- **Source gaps, reported and not failing.** The four ADR-0031 Spinner paths `primitive.duration.1000`, `primitive.easing.linear`, `motion.duration.spin` and `motion.easing.linear` are absent from the inputs. `breakpoint.min` and `grid.offset` are absent too, so the exclusion rule is enforced on the artifacts only.
- **Regression suite.** `npm test --prefix tooling/tokens` passed 94/94: the 57 earlier tests and the 37 new ones. `npm run check --prefix tooling/tokens` reported `src/tokens/` equal to a fresh build with the Audit 011 hashes. Provenance passed 20/20 offline and 22/22 with `--legacy`, and the legacy checkout stayed clean at `8ec83455`.

## Negative controls

Each control runs the verifier on a mutated scratch copy and must exit 1 with FAIL in the named group or groups.

- **Artifacts (27).** They cover:
  - a dark colour value and an alpha rounded to three decimals;
  - the units: `size.target.min`, `radius.full` and a stroke in `rem`, letter spacing with a unit, a duration in `s`, and shadow geometry in `rem`;
  - an easing, the order of the font fallbacks and a dropped shadow layer;
  - a fallback that is not iodis Light;
  - a surface alias retargeted, page inline weight changed from `initial`, and a status weight given as a literal;
  - a Primitive, a Brand or a `grid.offset` name leaked into the output;
  - a property dropped from a block, overlapping density selectors, a non-ADR viewport interval, and two colour rules that tie and depend on source order;
  - a wrong owner or a missing entry in `properties.json`;
  - a changed, missing or extra `@custom-media`.
- **Inputs (5).** These run on a scratch `tokens/` copy with `--skip-provenance`. They are a changed Primitive, an alias cycle, an alias of the wrong type, mode files that differ, and Spinner tokens added to the inputs only, which the inventory then reports as missing from the artifacts.
- **Guards.** A mutated input without `--skip-provenance` fails at provenance only. `--skip-provenance` is refused for the canonical `tokens/`.
- **Positive control.** Uppercase hex and double-quoted family names still pass.

## Limits and open items

- **Static evaluation.** `cascade.py` models the browser cascade for the subset the artifacts use, and it rejects anything else. It is not browser evidence. Chromium, Firefox and WebKit exclusivity and reverse-order runs, plain-HTML loading of `tokens.css`, and the ADR-0013 PostCSS `@custom-media` development and production checks belong to 2D.2.
- **Fallback in legacy browsers.** The fallback block is checked statically for its contents. Its effect in a browser without `:not()` selector lists or `prefers-color-scheme` is not modelled.
- **Single brand.** The unknown-brand states resolve to iodis. The multi-brand path stays untested, as recorded in Audit 011.
- **Contrast.** The ADR-0038 foreground-pair check and the brand contrast acceptance need the legacy colour plan and are out of scope.
- **Shared dependency.** The verifier and the compiler both depend on `verify-provenance.py`. A defect in it would affect both equally, and its Phase 2A negative controls still apply.
- **Carried forward.** The npm findings, the proposed stricter-than-ADR alias rules, the deferred Phase 0C obligations and the unresolved workflow for changing inputs.

## Reproduce

From the workspace root:

```powershell
npm run verify --prefix tooling/tokens
```

```powershell
python -I tooling/tokens/independent/verify.py --report "$env:TEMP\iodis-independent.json"
```

```powershell
npm test --prefix tooling/tokens
```

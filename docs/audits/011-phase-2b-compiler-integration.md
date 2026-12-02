# Audit 011 — Phase 2B compiler integration and input validation

- **Date** December 2, 2026
- **Beta base revision** `bcea8b1ed486dbe2ca5744d1dedbc6d989c18b5a` (`master`, equal to `origin/master` after `git fetch`)
- **Inputs** The 17 canonical DTCG files in `tokens/`, migrated in Phase 2A from legacy `8ec83455c018ecb914affea4132c95381e7f85e0`. Compilation reads only these files. It does not read the legacy repository, Figma or any network resource.
- **Dependency** `style-dictionary` `5.8.0`, pinned exactly with its lockfile in `tooling/tokens/` (106 packages, none with install scripts)
- **Scope** Checkpoint 2B of the [Phase 2 brief](../tasks/004-phase-2-token-foundations.md#checkpoints). Nothing is written to `src/tokens/`. No canonical token, experiment, audit, legacy file or Figma asset changed.
- **Review status** Pending independent review and Creative Director approval. Production adoption of the compiler and its dependency remains unresolved.

**Verdict.** The accepted Experiment 002 integration compiles the full snapshot: the iodis brand, Light and Dark, Default and Compact, six viewport ranges and five surfaces. The output has 205 properties in 19 blocks from 15 Style Dictionary runs. Every check passes: provenance, all input validation rules, strict Style Dictionary warnings with no suppression, and byte-identical repeated builds. Every listed validation rule has a targeted negative control that fails before output, and all 34 controls pass. No mandatory contract had to be relaxed.

## What was built

| File | Role | Lines (code / total) |
| --- | --- | --- |
| `tooling/tokens/rules.mjs` | Pinned contracts as data: modes, densities, surfaces, the ADR-0013 interval table, unit exceptions, the ADR-0016 name rule, allowed alias targets | 50 / 72 |
| `tooling/tokens/validate.mjs` | Input validation, run before any Style Dictionary run. It has no dependencies. | 142 / 165 |
| `tooling/tokens/compile.mjs` | Orchestration: provenance, validation, Style Dictionary hooks and runs, owners, checks, staged write | 213 / 254 |
| `tooling/tokens/tests/` | 34 negative controls, 9 contract and determinism checks, helpers (`node:test`, no extra dependency) | 245 / 283 |
| `tooling/tokens/verify-provenance.py` | Phase 2A verifier with an added `--tokens <dir>` option for scratch copies. Default behaviour unchanged. | +15 / −6 |

Integration code is 405 dense code lines in three files. The pilot had 202 lines in one file, and the Audit 008 estimate was 350 to 500. Validation accounts for most of the increase. The compiler code itself grew by 11 lines over the pilot. Style Dictionary hooks: one preprocessor (font fallback), three transforms (`io/name`, `io/dimension`, `io/duration`) and two formats (`io/color-block`, `io/surface-block`). Built-in transforms cover colour, `cubic-bezier()`, font families and shadows.

## Integration with Experiment 002

- **Retained** The theme, viewport and surface run structure, the ADR-0006 selector arrays, owner assignment and invariance checks, the cross-run CSS name check and the staged write.
- **Surface formatter (Audit 010)** The five surface runs keep `log.warnings: "error"` like every other run. `io/surface-block` writes each role as one `var()` to the property its alias names. That target must be an emitted colour, density or base property, checked before formatting and again in the formatter. The page `context.link.inline-weight` is written as the literal `initial`. Output references are never used, so Style Dictionary's filtered-reference warning cannot occur. The pilot's `io/initial` transform and warning suppression are removed.
- **Names** `io/name` implements the legacy `css_name` (`--io-` plus the path with `.` replaced by `-`) and no longer depends on Style Dictionary's case conversion.
- **Unit exceptions** `size.target.min` and `radius.full` (`9999px`) and every `stroke.*` token are emitted in `px`. `font.letter-spacing.default` is unitless and every other dimension is in `rem` (px / 16). Durations stay in `ms`, easings use `cubic-bezier()`, weights, numbers, layers and `grid.columns` are unitless, and shadow geometry is in `px`.
- **Comments** The full snapshot carries `$description`, which `css/variables` would write as CSS comments. Every block sets `commentStyle: "none"`, matching the pilot output and avoiding a description that could end a comment early.
- **Provenance** `compile.mjs` runs `python -I tooling/tokens/verify-provenance.py` (offline: 20 checks) before reading any input and stops if it fails. Python 3 is required, and `PYTHON` overrides the interpreter.
- **Output safety** `--out` is required. The compiler refuses `src/tokens/`, `tokens/` and `tooling/tokens/` as output locations, and any existing directory that holds other files. It also checks that the installed Style Dictionary is `5.8.0`.

## Input validation rules

All rules run on the parsed inputs before Style Dictionary. Build-run rules cover every brand × mode × density × surface set (20 runs) and every viewport set (6 runs), following the legacy `validate_set`.

| Rule | Source | Negative control |
| --- | --- | --- |
| DTCG 2025.10 value forms (`literal_ok`); `$type` among the eight legacy types | Legacy exporter | colour hex, dimension unit, unknown `$type` |
| Dimension inputs in `px` only. The unit rules are defined for `px`. | Unit rules | `rem` input |
| Only Primitives hold literals. Primitives never alias. Shadow layer fields must be references. | Legacy exporter | literal in Density, shadow literal |
| Missing references and typed aliases, including shadow layer fields | Legacy `validate_set` | missing alias, wrong-type alias, wrong-type shadow field |
| Alias cycles, reported with the cycle path | Audit 006 gap | two-token cycle |
| Allowed aliases: Brand → colour Primitives; Semantic → Brand or colour Primitives, shadow layers → `color.shadow.*` and Primitives; Density → Primitives | Legacy exporter | Brand and Density violations |
| ADR-0013: Viewport aliases Primitives only, never resolves to a colour, and `breakpoint.min` and `grid.offset` are never exported | ADR-0013 | three controls |
| ADR-0038: page aliases only role-table tokens of ADR-0038 and ADR-0039; a status aliases its own `color.status.<s>.*` or `font.weight.semibold` | ADR-0038, ADR-0039 | outside the table, other status, role → role |
| ADR-0038: each `color.status.<s>.text-hover` keeps its `color.status.<s>.surface` pair at 4.5 | ADR-0038 export check | pair removed |
| ADR-0023: `stroke.focus.total` = inner + outer in each density | Legacy exporter | Compact total |
| Mode-file parity: same paths and `$type` across the brand, semantic, density, viewport and surface mode files | ADR-0038, Audit 010 | Semantic, Surface, Viewport, Density `$type` |
| CSS name collisions across the export set | ADR-0005 | `link-default` / `link.default` |
| Segment-prefix conflicts in each build run and across the export set | ADR-0016 | `color.text.link` |
| One collection per public path; no path defined twice in one build run | ADR-0006, ADR-0013 | two owners, defined twice |
| ADR-0016 naming: lowercase segments joined by `-`. Each collection's paths stay in their namespace (`primitive.`, `brand.`, public) | ADR-0016 | camelCase segment, `primitive.` in Semantic |
| Inputs present and parseable | Compiler | missing file, invalid JSON |
| Provenance: size, SHA-256 and blob id of every input against `tokens/provenance.json`, and the exact directory contents | Phase 2A | changed byte, extra file (through the CLI) |

After the Style Dictionary runs, the compiler also checks owner invariance (colour does not vary by density, other owners do not vary by brand or mode), a single owner per CSS name, surface targets and every block's presence.

## Results

On Windows with Node `24.13.0`, npm `11.6.2` and Python `3.13.8`:

- **Provenance.** The offline verification passed 20/20 checks, and with `--legacy` it passed 22/22.
- **Validation.** All 17 inputs passed with 0 problems across the 26 build-run sets.
- **Compilation.** The build passed with 205 properties: 97 colour, 65 base, 19 density, 3 viewport and 21 surface. It ran 15 Style Dictionary runs into 19 blocks in about 2.4 s, including provenance.
- **Tests.** 43/43 passed in `npm test --prefix tooling/tokens`.
  - Negative controls: 34/34 failed with their specific message, and no output or staging directory was left.
  - Contract checks: 9/9 passed. They check two byte-identical builds, the exact block order and selectors, one owner per property and exactly its owner's blocks, the ADR-named owners, and the unit rule of every Density and Viewport value against its Primitive. They also check the ADR-0009/0010/0012/0013/0020 table literals, two-layer `px` shadows, the five complete surface rules, the five `media.css` aliases and the output guards.
- **Determinism.** Two separate CLI builds produced identical SHA-256 hashes:
  - `tokens.css` `29db26a7e443045d0695ce7a4486043e823d2736a22d5136f4767d162f29af1a`
  - `media.css` `c43fbfb962580bc44b1b09f0616ebe550eb61cd180b24112229fe74f98c75495`
  - `properties.json` `1f2928fa11275ae3728575b7e4f77dd0802ff0806079f535bc884c64b1724ccb`

## Dependency and npm audit

`npm install --save-exact` resolved the same 106 packages as the reviewed Experiment 002 lockfile, with the same version and integrity hash for every package. The lockfile's SHA-256 is `88F6E00C96ED80BD01FC2748A1E603BE3098B28E2A9AD9CD954B451336ABFD18`. It differs from the experiment's only in the root package name. `npm ci --prefix tooling/tokens` restored the tree from it.

A fresh `npm audit` on December 2 reported four moderate findings. There were no low, high or critical findings, and nothing changed materially from Audit 010:

- the packages are `style-dictionary` (`>=5.3.3`), `@bundled-es-modules/glob`, `glob` and `minimatch`;
- the advisories are GHSA-qxr8-q827-836c, GHSA-g3hv-75wg-m249 and GHSA-c859-jr93-m5j4;
- npm still suggests `5.3.2` and flags it as a major change.

The authorized pin is unchanged. The compiler passes only fixed, explicit file names to Style Dictionary and uses no glob `source` or `include` patterns. Whether the glob code is reachable in this use has not been verified.

## Unresolved source gaps and limits

- **Spinner tokens (legacy ADR-0031).** `primitive.duration.1000`, `primitive.easing.linear`, `motion.duration.spin` and `motion.easing.linear` are absent from the inputs. They are reported, not invented.
- **ADR-0038 foreground pairs.** "Every colour foreground role has its pairs" cannot be checked from the inputs. A background role has no `io.iodis.pairs` entry, and the role kind lives only in the legacy colour plan. The exporter's checks of the Figma dump against the plan (descriptions, scopes, WEB syntax, contrast cross-check) also need the authoring sources and are outside compilation.
- **Stricter than ADR text.** The Brand, Semantic and Density alias rules and "only Primitives hold literals" come from how the legacy exporter writes files, not from explicit ADR wording. The ADR-0038 check follows the ADR's set rule, not a mapping per role. Both are proposed for review.
- **Single brand.** The multi-brand selector path (`:not([data-brand="…"])`) is implemented but exercised only by the pilot's synthetic brand.
- **Owner rule.** "Contains a colour" means `$type` colour or shadow, which covers every type in the snapshot.
- **`radius.none`** is emitted as `0rem` under the general `rem` rule, which is computed-equal to `0`.
- **Open for 2C and 2D.** Tracked artifacts in `src/tokens/` (2C); the independent resolver, Chromium, Firefox and WebKit exclusivity and reverse-order checks, and the ADR-0013 `@custom-media` build checks (2D); and the deferred Phase 0C obligations.

## Reproduce

From the workspace root:

```powershell
npm ci --prefix tooling/tokens
```

```powershell
node tooling/tokens/compile.mjs --out "$env:TEMP\iodis-tokens"
```

```powershell
npm test --prefix tooling/tokens
```

```powershell
npm audit --prefix tooling/tokens
```

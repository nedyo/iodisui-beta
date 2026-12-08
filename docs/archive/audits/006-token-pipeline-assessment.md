# Audit 006 — Phase 1A token pipeline assessment

- **Date** December 2, 2026
- **Beta revision** `44714ae916fedda4d46675696743ede8cb4905f2` (`master`, equal to `origin/master` after `git fetch`)
- **Legacy revision** `8ec83455c018ecb914affea4132c95381e7f85e0` (`main`, clean, two commits ahead of `origin/main`; not fetched)
- **Scope** Read-only assessment of the legacy token pipeline before a production token compiler is selected or built. It does not repeat the [Phase 0B audit](001-legacy-architecture-audit.md).
- **Review status** Pending independent review. The proposed experiment in section 5 also requires Creative Director approval.

**Verdict.** The legacy exporter is a strong input validator, but no emitter for the full token set exists in either repository. A production compiler must be built new, on top of the reusable legacy validation and the pilot's pinned-input reading. The colour tiers can be regenerated offline. Density, Viewport, non-ramp primitives and shadow geometry can only be re-exported from live Figma.

Phase 0C was confirmed closed ([decision register](../DECISIONS.md#approved-in-phase-0c)), and no conflicting task was active. Labels: **[V]** verified by reading or running, **[I]** inferred from code, **[A]** assumption.

## Method

- Read every file in the pinned legacy `tokens/` directory (19 files; see [Input file reconciliation](#input-file-reconciliation)), `scripts/export-tokens.py`, `scripts/figma-read-variables.js`, the headers of `scripts/generate-ramps.py` and `scripts/semantic-colors.py`, `docs/CONVENTIONS.md` → Variables, `docs/FIGMA-MAP.md` collection IDs, `STATUS.md`, `.claude/skills/ds-tokens/SKILL.md` and `.github/workflows/ds-checks.yml`.
- Read the decision sections of legacy ADR-0005, 0006, 0009–0013, 0020, 0021, 0024, 0031, 0038, 0041 and 0044, and beta [ADR-0001](../../adr/ADR-0001-native-css-and-framework-independent-core.md).
- Ran `generate-ramps.py` and `semantic-colors.py` with `python -I` (Python 3.13.8), writing only to a scratch directory, and compared their plan and report with the committed snapshots.
- Read the pilot builder `experiments/001-native-link/scripts/build-tokens.py` as supporting evidence only.
- Live Figma was not read. Both repositories were clean before and after the assessment.

## 1. Current pipeline and source of truth

```
generate-ramps.py ─► semantic-colors.py ─(plan + contrast)─┐
                                                           ├─► export-tokens.py ─► tokens/*.json + contrast-report.md
Figma variables ─► figma-read-variables.js (use_figma, 2 parts) ─┘
                                             no CSS consumer exists (src/tokens/ is absent)
```

- **[V] The source of truth is split by tier.**
  - Colour tiers (Primitives ramps, Brand, Semantic, Surface) are defined by the Python plan. Figma must match it, and `export-tokens.py:232-341` fails the export on any mismatch.
  - Density, Viewport, non-ramp primitives, shadow geometry and the Density and Viewport descriptions are read from Figma with no independent plan. The only cross-check is `stroke/focus/total = inner + outer` (`export-tokens.py:311`).
- **[V] The JSON snapshots are derived output** (`tokens/README.md`). Data flows one way, Figma → JSON. Nothing flows JSON → Figma or JSON → CSS.
- **[V] Only the colour half can be reproduced offline.** The Figma dump parts are not tracked. The regenerated ramps and plan match the committed primitive ramps, the brand file, both semantic files and all five surface files with zero mismatches, and the regenerated contrast report body is byte-identical to `tokens/contrast-report.md`. The generators report 438 Semantic and 274 Surface pairs with no failures.
- **[V] Snapshot contents.** Primitives 271, brand 78, semantic 97 per mode (94 colours and 3 shadow composites), density 84 per mode, surface 21 per mode across five modes, viewport 3 per mode across six modes. There is one brand and no component tier.

### Input file reconciliation

**[V]** `git ls-tree 8ec83455 tokens/` lists 19 files. An earlier draft of this assessment reported 18, which counted the DTCG files and the contrast report but not the README.

| Group | Files | Count | Role |
| --- | --- | --- | --- |
| Primitives | `primitives.json` | 1 | Compilation input |
| Brand | `brand.iodis.json` | 1 | Compilation input |
| Semantic | `semantic.light.json`, `semantic.dark.json` | 2 | Compilation input |
| Density | `density.default.json`, `density.compact.json` | 2 | Compilation input |
| Surface | `surface.{page,info,success,warning,danger}.json` | 5 | Compilation input |
| Viewport | `viewport.{base,sm,md,lg,xl,2xl}.json` | 6 | Compilation input |
| **DTCG subtotal** | | **17** | |
| Contrast evidence | `contrast-report.md` | 1 | Validation evidence, not compiled |
| Documentation | `README.md` | 1 | Not an input |
| **Total** | | **19** | |

### Authoring sources and compilation inputs

**Design authoring sources** are where approved values are created and changed. A compiler never reads them directly.

- **[V]** Figma variables in the Primitives, Brand, Semantic, Density, Surface and Viewport collections, and the elevation effect styles (`docs/FIGMA-MAP.md`).
- **[V]** The Python colour plan, `scripts/generate-ramps.py` and `scripts/semantic-colors.py`. It defines the colour tiers that Figma must match.
- **[V]** Accepted legacy ADRs and the beta ADR. They define the rules the compiler applies but carry no token values: units, selectors, owners, viewport intervals and the surface exceptions.

**Canonical compilation inputs** are what a compiler reads.

- **[V]** The 17 DTCG JSON files listed above, read from a pinned legacy revision. Legacy ADR-0005 and ADR-0024 name `tokens/*.json` as the code pipeline's input, and the native Link pilot consumed a subset in the same way.
- **[I]** Build rules from the ADRs, encoded in the compiler as pinned constants. The legacy ADR-0013 viewport interval table is one example. Encoding them as data would require a legacy ADR-0024 amendment.
- **[V]** `contrast-report.md` is generated evidence for validation and cross-checks. It is not a compilation input.

The authoring sources feed the compilation inputs only through `export-tokens.py`, which validates before it writes anything.
- **[V] Shadow is the only composite type.** Typography is split into separate size and line-height tokens, and text styles exist only in Figma. The focus ring is a component CSS recipe (outline and box-shadow, legacy ADR-0010), not a token.

## 2. Reusable tooling

| Asset | Reuse | Evidence |
| --- | --- | --- |
| `validate_set`, `flatten`, `prefix_conflicts`, `literal_ok` and `css_name` in `export-tokens.py` | **Adapt** as the compiler's input validator. They check DTCG 2025.10 forms, typed references, segment-prefix conflicts and CSS name collisions. They currently run inside `main()` on the Figma dump and need to run on snapshot files. | `export-tokens.py:135-206`, `:367-372`. 26 build runs: 20 colour × density × surface and 6 viewport. |
| `semantic-colors.py` and `generate-ramps.py` | **Keep** as the colour plan and contrast source. Deterministic and offline. | Rerun reproduced the committed colour tiers and contrast report. |
| `read_pinned` and `load_module` in the pilot builder | **Adopt the pattern** for provenance: inputs come from Git objects at a pinned full revision, with object hashes checked. | [Audit 005](005-native-link-provenance-verification.md) |
| `css_value` in the pilot builder | **Reference only.** Its unit rules are correct for a subset: `rem`, `px` strokes, unitless letter-spacing, `ms` and `cubic-bezier()`. It rejects alpha colours and has no rule for shadows, numbers or layers. | `build-tokens.py:116-143` |
| `.github/workflows/ds-checks.yml` | **Not reusable** for tokens. It has no token step, and changes under `scripts/**` do not trigger it. | Full file |

## 3. Gaps and limitations

1. **[V] No CSS emitter exists for the full set.** The pilot emits 11 base, 6 colour per mode and 4 surface properties from hard-coded lists (`build-tokens.py:44-60`).
2. **[V] The pilot's selectors do not follow legacy ADR-0006.** Colour blocks have specificity (0,2,0) instead of (0,3,0), there is no brand selector, an invalid `data-mode` falls back to light instead of the system preference, and density is emitted as base (`build-tokens.py:315-324`). The pilot cannot be grown into the production compiler.
3. **[V] The four-owner classification** (base, colour, density, viewport) required by legacy ADR-0006 and ADR-0013 is not implemented anywhere.
4. **[V] The exporter is hard-wired to one brand and fixed mode names.** `BRAND = "iodis"` and `brandN == 78` (`export-tokens.py:25, 261`); density modes are the literal `["Default", "Compact"]` (`:427`). Multi-brand output and the unknown-brand fallback have never been exercised.
5. **[V] The viewport-to-breakpoint mapping is not data.** `breakpoint/min` is excluded by design, and the `em` intervals exist only as a table in legacy ADR-0013. Legacy ADR-0024 provides for an amendment if the generator needs the mapping as data.
6. **[V] Unit rules are spread across legacy ADR-0009, 0010, 0012, 0013 and 0020,** with special cases: `size/target/min` in `px`, `radius/full` as `9999px`, `px` strokes, and unitless weights, letter-spacing, grid columns and layers.
   - **[A]** No rule was found for the CSS unit of shadow geometry. Legacy ADR-0011 gives its recipe in `px` only.
   - **[A]** No rule was found for the CSS form of translucent colours. Ten primitives carry alpha (shadows and scrims).
7. **[V] The surface rules are declared exceptions:** one `var()` per role (legacy ADR-0038) and the literal `initial` for the PAGE inline weight (legacy ADR-0041). The pilot hard-codes both by path.
8. **[V] The Spinner motion tokens are missing.** Legacy ADR-0031 is Accepted and requires `duration/1000`, `easing/linear`, `motion/duration/spin` and `motion/easing/linear`. None appears in the snapshots, the scripts, `docs/FIGMA-MAP.md` or `docs/CONVENTIONS.md`. `STATUS.md:18` lists them as a pending token session.
   - **[I]** The exporter should accept them unchanged. Its type rules and description pattern cover them (`export-tokens.py:94-103`, `:305`).
   - **[A]** They are assumed to be absent from Figma as well. Figma was not read.
9. **[V] Documentation inconsistencies.**
   - Legacy ADR-0024 is Accepted in `decisions/INDEX.md:30`, but `export-tokens.py:11` and `tokens/README.md:5` still label it Proposed.
   - The export step in `.claude/skills/ds-tokens/SKILL.md` lists only primitives and semantic files.
   - The same step offers Figma's native export as a fallback, which would skip every validation check.
   - `tokens/README.md` names Style Dictionary as the pipeline, which beta ADR-0001 has partially superseded.
10. **[V] The snapshot is not final.** `STATUS.md:7, 18` queue further token sessions: Textarea `size/textarea/input` (legacy ADR-0052, Proposed), the ADR-0036 descriptions and the specimen `78:2` ring rebinding.

## 4. Requirements for a production compiler

These follow from accepted decisions, not preference.

- **Inputs.** The 17 DTCG JSON files only, read from a pinned revision with checked provenance. The compiler never reads Figma or the Python plan. Primitives and Brand are never emitted (legacy ADR-0006).
- **Runs.** Each brand × mode × density combination is resolved separately, and modes are never merged (legacy ADR-0005, ADR-0024). Six viewport runs and five complete surface rules.
- **Owners.** After alias resolution, assign each property to colour, viewport, density or base, in that order, and fail when a property has two owners (legacy ADR-0013).
- **Selectors.**
  - Colour blocks at (0,3,0), partitioned by brand and by `prefers-color-scheme`, each setting `color-scheme`.
  - A plain `:root` fallback at (0,1,0).
  - Density blocks at (0,2,0).
  - Surface rules at (0,1,0).
  - Viewport blocks as mutually exclusive `em` intervals.
- **Outputs.** A browser-ready `tokens.css`, a separate `media.css` holding only the `@custom-media` definitions, and the semantic property list for the token-tier lint (legacy ADR-0005, ADR-0013).
- **Failures.** Unresolved or circular aliases, CSS name collisions and segment-prefix conflicts.
- **Determinism.** Byte-identical `tokens.css` and `media.css` for the same input (legacy ADR-0014 scope).
- **Tests.** A resolver independent of the emitter, plus exclusivity, reverse-order and computed-value checks (legacy ADR-0006, 0013, 0038, 0041).
- **[I] Tooling.** Most of this logic (selectors, owners, surface exceptions, viewport intervals) is custom whichever tool is chosen. Style Dictionary is therefore a narrower choice than legacy ADR-0005 assumed. The compiler choice remains unresolved.

## 5. Smallest recommended next experiment

**Status: proposed. Pending independent review of this assessment and Creative Director approval. Not authorized.** A disposable compile of the full pinned `8ec83455` snapshot for the iodis brand: Light and Dark × Default and Compact × six viewport ranges × five surfaces, producing `tokens.css`, `media.css` and the property list.

- An independent resolver runs the legacy ADR-0006, 0013, 0038 and 0041 build tests in Chromium only: exclusivity, reverse order, and computed values equal to the resolver.
- The viewport mapping is the legacy ADR-0013 table, pinned as a constant.
- Shadows, alpha colours and the missing Spinner tokens are reported, not invented.

The experiment tests the owner and selector model on real data before a compiler tool or multi-brand output is chosen. It selects no compiler and changes no tokens or Figma assets. Fixing the Spinner tokens and the documentation inconsistencies is legacy Figma and documentation work outside this assessment.

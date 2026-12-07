# Audit 007 — Independent review of Audit 006 and acceptance fixture

- **Date** December 2, 2026
- **Reviewed Beta revision** `2e41143b30409ddb64c44fbda3ab219e914cbc2f`
- **Pinned legacy revision** `8ec83455c018ecb914affea4132c95381e7f85e0`
- **Decision** The Creative Director approved the reduced fixture scope and pass criteria. Implementation requires separate authorization. [Decision register](../DECISIONS.md#approved-in-phase-1a)

## Independent review

- The review accepted [Audit 006](006-token-pipeline-assessment.md)'s inventory and authoring findings. The pin contains 17 DTCG JSON compilation inputs, plus the contrast report and README. In-memory regeneration matched 168 primitive ramp values, all Brand, Semantic colour and Surface aliases, and all 712 contrast rows. Re-exporting the remaining Figma-derived data requires the source dump or live Figma. The four Spinner paths from legacy ADR-0031 are absent from the pinned snapshot.
- All 26 snapshot sets passed the legacy validator. Its 205 public paths had no CSS-name or segment-prefix collisions. A missing alias failed validation, and a synthetic same-type cycle passed. Reuse the existing checks and require independent cycle and cross-axis ownership checks. The upstream exporter assigns Default and Compact by collection order, so a reordered Figma collection could swap their exported filenames.
- Neither reviewed tree contains a full CSS emitter. The evidence supports an iodisUI-specific integration layer and leaves the underlying token engine open. The full-snapshot proposal covers only one brand and leaves shadow output and nested surface inheritance untested. The reduced fixture covers those cases first. [Audit 006, sections 2–5](006-token-pipeline-assessment.md#2-reusable-tooling) · [Beta ADR-0001](../../adr/ADR-0001-native-css-and-framework-independent-core.md)

## Prior evidence

The legacy Style Dictionary `5.8.0` smoke test used the built-in `css` transform group with the `io` prefix. Light/Default, Dark/Compact and viewport `md` built without warnings or errors and resolved all aliases in those runs. Output included a two-layer shadow with nested references and alpha colours. This is prior evidence for generic processing. Custom unit conversions, font fallbacks, owner assignment, the approved cascade and compatibility with the final snapshot still need evidence. The preserved source is `reviews/packets/2026-11-29-tokens-r2/PACKET.md`, sections 3.3–3.4, at the pinned legacy revision above.

## Approved acceptance fixture

Use a reduced slice of the pinned DTCG snapshot. Retain the referenced tokens and font fallback metadata, both modes, both densities, all six viewport ranges and both inline Link roles across all five surfaces. Add a test-only brand that points the Link accent slots at the existing gray ramps.

| Check | Pass criteria |
| --- | --- |
| Theme and fallback | Link colour is `#482EC7` / `#B1B7FE` for iodis Light/Dark and `#5E5E68` / `#BDBDC3` for the synthetic brand. Missing or unknown brand uses iodis with the valid mode preserved. Missing or invalid mode follows system Light/Dark. Exactly one colour block and one density block match, apart from the plain iodis Light fallback. `color-scheme` follows the winning mode. |
| Transforms and ownership | `space/gap/sm` is `0.5rem` in Default and `0.25rem` in Compact. Missing or invalid density uses Default. `size/target/min` stays `24px`, letter spacing is unitless `0`, and the text stack is `"Sofia Sans", system-ui, sans-serif`. The raised shadow belongs to the colour blocks and fallback. Verify both layers and the pinned alpha values (`0.0588` / `0.0392` in Light, `0.4784` / `0.3216` in Dark) through `box-shadow` on an element. |
| Viewport | All six approved `em` intervals are present and mutually exclusive. At 639/640 CSS px with a 16px browser default, columns change from `4` to `8` and the gutter from `1rem` to `1.5rem`. The same switch occurs at 1279/1280 CSS px with a 32px browser default. `tokens.css` loads directly in plain HTML. The five named breakpoint aliases live in `media.css`. |
| Surface inheritance | All five surface rules emit both Link roles. Test Info beside Danger, PAGE inside Info, Danger inside that PAGE, and an unknown surface inside Info. Link colour follows the nearest recognized host. Status weight is `600`. PAGE emits literal `initial`, the custom property computes to empty there, and a label using the approved fallback inherits a parent weight of `500`. Every other surface declaration is one `var()` to an emitted property. |
| Validation and repeatability | Separate mutations for a missing alias, wrong-type alias, same-type cycle, CSS-name collision, segment-prefix conflict and a path claimed by two owners each fail before output is written. The property list contains exactly the fixture's public names and owners. Identical runs produce byte-identical output. Reversed CSS rule order preserves computed results. |

**Mandatory contracts.** Preserve the approved `--io-` public names, selector model, per-axis fallbacks, mode isolation, exclusive viewport intervals, ownership across base, colour, density and viewport plus a separate surface owner, and the surface alias and PAGE weight rules. Preserve deterministic browser-ready CSS, breakpoint aliases and the semantic lint property list. The pinned legacy sources are ADR-0006, ADR-0013, ADR-0020, ADR-0024, ADR-0038 and ADR-0041, with their Beta disposition governed by [Beta ADR-0001](../../adr/ADR-0001-native-css-and-framework-independent-core.md).

**Replaceable conventions.** The token engine, number of process invocations and mechanism used to read and verify pinned inputs are implementation choices. Semantically equivalent CSS serialization passes when computed values and behavior are preserved and the approved browser floor is met. Byte-for-byte repeatability applies to repeated runs of the same candidate with identical inputs. The approved breakpoint values are fixed. Moving the viewport mapping into build data follows the amendment provision in legacy ADR-0024.

**Candidate evaluation.** Establish expected results independently of candidate output. Review documented capabilities first and use a Chromium probe for gaps that affect the decision. For each check, record whether support is built in, configurable, requires iodisUI code or is unavailable. Assess the amount, complexity and maintenance burden of iodisUI-specific integration code alongside the functional results. A candidate must pass the reduced fixture before the full-snapshot experiment can be considered for separate authorization. Production browser validation and brand contrast acceptance remain later gates.

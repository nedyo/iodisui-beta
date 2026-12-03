# Audit 022 — Task 008 full variable parity baseline

- **Date** December 3, 2026
- **Owner** Claude Code. This is investigation evidence, not a review. The independent Codex review is [Audit 023](023-task-008-independent-review.md). Its four corrections, F1 to F4, are applied below; the evidence files are unchanged.
- **Mandate** [Task 008](../tasks/008-full-variable-parity-baseline.md), approved by the Creative Director. Read-only.
- **Base** `feec40c6cd112411264141c4d0a8b9ca3a4857e1`. Extraction ran on `5895df7348258226b4c803345508b6d5f1458c73` (`master`, in sync with `origin/master`), where Task 008 was registered.
- **Targets** Beta `VJL5k5tsvOXUysEA3pgVNC` is the primary target. Legacy `O4Zl7Rog77r6MCzweL6z03` was screened only. Both were extracted on December 3, 2026, between 10:13:52Z and 10:33:45Z.
- **Method** One `create_session`, then 13 `use_figma` Plugin API reads (one failed before returning anything) and one `get_libraries`. No write API was called. The comparison ran against the 17 canonical DTCG files in `tokens/` and against `src/tokens/tokens.css` and `properties.json`. It reused the independent resolver and cascade model in `tooling/tokens/independent/` as read-only imports.
- **Evidence** [`evidence/022-task-008/`](evidence/022-task-008/): the extraction script, the verbatim payloads, `verify_integrity.py`, `compare.py`, `results.json`, and a [README](evidence/022-task-008/README.md) with reproduction commands, the call log, the normalization rules and the snapshot limits.
- **Legacy references** ADR citations refer to the read-only legacy checkout at `8ec83455c018ecb914affea4132c95381e7f85e0`.

## Verdict

**Beta's variable graph is in full parity with the canonical inputs and the generated CSS. No genuine discrepancy, missing mapping or unresolved item was found.**

- All 553 variables in all six collections and all 17 modes map to the 17 DTCG files in both directions.
- Every alias edge, typed literal, WEB code syntax and description either matches or has a stated classification. The same holds for every terminal value in all 120 cross-collection contexts.
- Of the 572 classified differences, 565 are omissions the ADRs require or representation differences the ADRs or the legacy exporter define. Six are observations of an effect-style description convention that no ADR defines (§4, Audit 023 F1). One is float32 storage.
- All 18 negative controls are detected. The comparator has documented blind spots (§8).
- The existing variable architecture can be preserved. **No variable migration or rebinding is necessary** on this evidence.
- The baseline does not establish visual, accessibility or runtime equivalence.

## 1. Evidence integrity

- **The integrity chain.** Each payload carries a SHA-256 computed inside Figma over `JSON.stringify(data)`, and an in-Figma self-test on `"abc"` passed. `verify_integrity.py` re-serializes every stored payload and reproduces each hash and byte length: 10 payloads, 0 problems. The six Beta record parts reassemble to the record-list SHA-256 `5dfcc0eb451b61bb…`, which every Beta call reported. The data was not transcribed by hand.
- **What the hashes establish** (corrected by Audit 023 F2):
  - **Payload consistency, not provenance.** The hashes come from the same script that produced the data, and nothing signs them. They show that each stored payload is internally consistent and unaltered since it was hashed. They do not independently establish that Figma produced it. Independent corroboration of the Figma source is limited to Codex's targeted live reads in Audit 023.
  - **Present files only.** `verify_integrity.py` checks the payload files that are present. It does not require the expected set: with both `plan.json` files removed, it exits 0 on eight payloads.
  - **Record list only.** `allRecordsSha256`, earlier called the whole-graph hash, covers the ordered variable records. It excludes the collection descriptors, including default modes, and the effect styles, which only `graph.json`'s own payload hash covers.
- **One earlier script revision.** The Beta `plan` call used the revision of `extract.js` immediately before the committed one. Its `plan` branch, record builder and hashing were identical. The [README](evidence/022-task-008/README.md#figma-call-log) records the diff. Every other call used the committed script unchanged, apart from line 1.
- **Reproducibility.** `compare.py` reproduces `results.json` byte for byte: SHA-256 `b5321ce8ede41ef0397b72974a01a2c9cf6b6bcf2cbac080d933e9275fba9f3e`, LF. Two consecutive runs gave identical bytes. `results.json` → `inputs` pins the hashes of every input:
  - the Figma payloads;
  - every file in `tokens/`: the 17 token files, `provenance.json` and `.gitattributes`;
  - `tokens.css` `29db26a7…` and `properties.json` `1f2928fa…`, which match the project-state baseline;
  - the three imported tooling modules.

## 2. Inventory

| Collection | Variables | Modes | DTCG files | Canonical tokens per file |
|---|---|---|---|---|
| Primitives | 271 | Value | `primitives` | 271 |
| Brand | 78 | iodis | `brand.iodis` | 78 |
| Semantic | 94 | Light, Dark | `semantic.light`, `semantic.dark` | 97 (94 + 3 shadow composites) |
| Density | 84 | Default, Compact | `density.default`, `density.compact` | 84 |
| Viewport | 5 | base, sm, md, lg, xl, 2xl | `viewport.<mode>` | 3 (2 Figma-only variables excluded, ADR-0013) |
| Surface | 21 | page, info, success, warning, danger | `surface.<mode>` | 21 |

Other facts from the extraction:

- **Counts.** Beta has 553 local variables. The verdict does not assume this number: Figma reported it, and no local variable sits outside a listed collection (`unlisted: []`). Every variable has a value for every mode of its collection.
- **Effect styles.** There are three, `Elevation/Raised`, `/Floating` and `/Overlay`, with two layers each.
- **Remote aliases.** All 553 records are local (`remote: false`), and no alias targets a remote variable (`remoteAliasTargets: {}`).
- **Library subscriptions.** `get_libraries` reports nine community libraries subscribed in Beta: Material 3 Design Kit, Simple Design System, and the Apple kits iOS and iPadOS 18, 26 and 27, watchOS 26, visionOS 26, and macOS 26 and 27. None of them supplies a variable to this graph. Cleaning them up is out of scope.

## 3. Coverage and results

The table counts per-check comparisons from `results.json` → `coverage`. A comparison is either matched exactly or classified.

| Check | What it compares | Compared | Matched | Classified |
|---|---|---|---|---|
| inventory | collections, modes, counts, per-mode values, remote dependencies | 555 | 555 | 0 |
| modes | Figma modes ↔ DTCG files, both directions | 17 | 17 | 0 |
| coverage | every (variable, mode) ↔ a token in the mapped file, both directions | 846 | 828 | 18 |
| records | per (variable, mode): type, alias edge or typed literal at full precision | 1,656 | 1,650 | 6 |
| descriptions | per (variable, mode): description | 828 | 806 | 22 |
| web | extracted WEB code syntax against `tokens.css` and `properties.json`, and its absence on private and Figma-only variables | 553 | 202 | 351 |
| web-reverse | each of the 205 public properties → exactly one Figma source | 205 | 205 | 0 |
| effects | `Elevation/*` styles ↔ shadow composites, per layer, field and mode | 66 | 36 | 30 |
| resolution | terminal value in all 120 contexts vs the independent resolver's expectation | 6,876 | 6,804 | 72 |
| static-css | the same values vs a static evaluation of `tokens.css` | 6,876 | 6,804 | 72 |
| surfaces | the five `[data-surface]` rules' declarations vs the Figma Surface alias edges | 105 | 104 | 1 |

**Totals by class:**

| Class | Count |
|---|---|
| intentional export omission | 363 |
| approved representation difference | 208 |
| unsupported Figma representation | 1 |
| missing mapping | **0** |
| genuine discrepancy | **0** |
| unresolved | **0** |

**What the resolution checks cover.** Each of the 120 contexts combines one Semantic mode, one Density mode, one Viewport mode and one Surface mode (2 × 2 × 6 × 5). The Figma alias chain is walked with each collection's context mode, and the terminal literal is converted with the resolver's ADR rules. The result is compared with two references:

- the independent resolver's expectation, built from `tokens/`;
- the value that `cascade.py` computes for `tokens.css` on a root element and a `data-surface` child.

The static-css check is a static model of the stylesheet. It is not a browser result.

## 4. Classified differences

Each finding has exactly one class. `results.json` → `findings` lists every one, and `groups` summarizes them.

### Intentional export omission (363)

| Group | n | Basis |
|---|---|---|
| `breakpoint/min` and `grid/offset`, all six Viewport modes, absent from `viewport.*` | 12 | ADR-0013 and ADR-0024 keep both Figma-only variables out of the token files. The check does more than accept their absence: it verifies their values against ADR-0013. `breakpoint/min` equals each range's lower bound (0, 640, 768, 1024, 1280 and 1536 px), and `grid/offset` is 0. Both are hidden from publishing and have no WEB code syntax |
| Primitives and Brand variables without WEB code syntax and without a CSS property | 349 | ADR-0006 and ADR-0016 make these collections private |
| `breakpoint/min` and `grid/offset` without WEB code syntax | 2 | ADR-0013 |

### Approved representation difference (208 in `results.json`: 202, plus 6 observations of a convention)

`results.json` labels all 208 *approved representation difference*. After Audit 023 F1, six of them are counted as observations of a convention, not as approved differences; the comparator and `results.json` are unchanged.

| Group | n | Basis |
|---|---|---|
| `shadow.raised/floating/overlay` exist only in DTCG, in Light and Dark | 6 | ADR-0011: the exporter builds the composites from the `Elevation/*` effect styles. They are compared field by field under *effects* |
| Effect fields `offsetX` and `spread` hold an unbound literal 0, where DTCG references `{primitive.space.0}` (3 styles × 2 layers × 2 fields × 2 modes) | 24 | ADR-0011 says x-offset and spread are 0 and are not bound. ADR-0024 and the exporter write `{primitive.space.0}`. The literal equals that primitive |
| Effect-style description = the canonical description + ` Code: var(--io-shadow-<level>).` (3 styles × 2 modes) | 6 | **Observed convention, not an approved contract** (Audit 023 F1). No ADR defines the suffix, and the legacy exporter takes `$description` from its own `SHADOW_DESC` constant, not from the style. The basis for the shadow mappings is ADR-0011: the `Elevation/<Level>` styles, their bindings, and the composite `shadow/<level>` emitted as `--io-shadow-<level>`. The description text otherwise equals the canonical `$description`. *web-reverse* uses the suffix as the Figma source of the three shadow property names, so the comparator enforces the convention as if it were a contract |
| Descriptions stored HTML-escaped (`&quot;`, `&gt;`) | 22 | ADR-0024 says `$description` is the Figma description with HTML entities decoded. The descriptions match after `html.unescape` |
| `easing/*`: Figma STRING `cubic-bezier(…)`, DTCG `cubicBezier` array | 3 | ADR-0024. The four numbers are equal |
| `font/family/sans` and `mono`: the family matches, and the fallback list exists only in DTCG `io.iodis.fallback` | 2 | ADR-0020: a Figma font-family variable holds one family |
| Resolved `font/family/*` values carry the canonical fallback list (2 Density roles × 2 modes × 2 densities × 6 viewports, × 2 checks) | 96 | ADR-0020. The Figma STRING holds only the family. The comparison takes the fallback list from canonical DTCG and records that it did, so on the Figma side these comparisons check the family name only |
| `context/link/inline-weight` on `page`: Figma aliases `font/weight/regular` (400), CSS declares `initial` (2 modes × 2 densities × 6 viewports, × 2 checks) | 48 | ADR-0041: in code only, `page` emits `initial` so the link inherits the host's weight |
| The same role in the `page` surface rule | 1 | ADR-0041 |

### Unsupported Figma representation (1)

`scale/98` is stored as `0.9800000190734863`, which is exactly the float32 of the canonical `0.98`. Figma's FLOAT is 32-bit. ADR-0024 rounds exported numbers to 4 decimals, which gives the canonical value. Float32 equality is the only numeric tolerance the comparison accepts, and every use of it is reported. Of the 1,656 records comparisons, this is the only one that needed it.

## 5. Negative controls

`compare.py` mutates copies of the inputs in memory, 18 times, and reruns every check. A control counts as detected only when it produces a new **genuine discrepancy** or **missing mapping** finding that is absent from the baseline. When a mutation makes the resolver refuse the canonical inputs, the baseline expectations are used instead, so that the parity checks themselves must detect it. The refusal is recorded. All 18 are detected.

| Control | Mutation | New findings | Detected by |
|---|---|---|---|
| wrong_alias | Semantic `color/text/default` Light retargeted from brand neutral 12 to 11 | 25 | records, resolution, static-css |
| wrong_value | one 8-bit step in a primitive's red channel | 25 | records, resolution, static-css |
| wrong_alpha | a translucent primitive's alpha | 25 | records, resolution, static-css |
| wrong_number | `scale/98` 0.98 → 0.97 | 49 | records, resolution, static-css |
| wrong_type | a canonical dimension primitive retyped as `number` | 2 | records (the resolver also refused) |
| wrong_unit | `primitive.radius.8` unit px → ms | 1 | records (the resolver also refused) |
| mode_swap | Density `size/control/md` Default ↔ Compact | 50 | records, resolution, static-css |
| surface_mode_swap | Surface `context/link/default` info ↔ success | 100 | records, resolution, static-css, surfaces |
| missing_variable | one Density variable removed from the extract | 3 | coverage, web-reverse |
| missing_token | one canonical token removed from one mode file | 1 | coverage (the resolver also refused) |
| renamed | a Figma variable renamed | 29 | coverage, resolution, web |
| detached | Density `radius/inline` Default: its alias replaced by the literal 4, where the alias resolves to 6, so a detachment plus a value change (corrected by Audit 023 F4) | 25 | records, resolution, static-css |
| wrong_web | a WEB string pointing at another property | 2 | web, web-reverse |
| leaked_web | a private Brand variable given WEB syntax | 1 | web |
| wrong_css | one generated Dark rule value changed | 12 | static-css |
| wrong_surface_rule | one surface rule declaration changed | 25 | surfaces, static-css |
| wrong_effect | an effect layer bound to the wrong blur primitive | 10 | effects, resolution, static-css |
| wrong_description | a description changed | 2 | descriptions |

The controls do not exhaust every possible error. They cover the classes the brief names: aliases, values, types, units, modes, missing mappings, WEB syntax and CSS.

- **Equal-value detachment.** The committed `detached` control also changes the value. Codex replaced the same alias with its actual resolved literal, 6, and the comparator still detected it, by one *records* genuine discrepancy only (Audit 023 F4).
- **Mutations that escape.** Codex's probes found four kinds of change that produce no actionable finding. They are listed in §8.

## 6. Legacy screening

The check is screening only. For each record, it compares the hash of the record without its key, and separately the hash of the key. The screen uses truncated hashes: the first 16 hex characters (64 bits) of SHA-256 (Audit 023 F2).

- **Record bodies.** All 553 Beta record-body hashes equal the Legacy hashes, matched by variable ID.
- **Keys.** None of the 553 key hashes is equal.
- **Collections.** The same holds for the six collections: each body is equal (name, modes, default mode, `hiddenFromPublishing`, variable order), and each key differs.
- **Record list.** The two full record-list hashes differ only because keys are part of each record: Beta `5dfcc0eb451b61bb…`, Legacy `ada347c1fa3a60fb…`.

This extends Task 007's Link-scoped finding to the whole variable graph. Beta duplicates Legacy's extracted variable fields under new keys. Equal hashes show that these fields serialize identically. They do not prove that the files are linked, or equivalent beyond those fields. No Legacy difference needed investigation.

## 7. Gaps reported, not invented

- **Spinner tokens.** The four ADR-0031 Spinner paths (`primitive.duration.1000`, `primitive.easing.linear`, `motion.duration.spin`, `motion.easing.linear`) are absent from both `tokens/` and the Beta graph. The resolver reports them as gaps. They are a known source gap, already an outstanding obligation in the project state, not a parity difference.
- **Figma-only metadata.** Variable `scopes` were extracted but not compared, because they have no DTCG counterpart. `hidden` was compared only for the two ADR-0013 variables.

## 8. Limits

- **Snapshot.** Both files were captured during the extraction window. The Plugin API exposes no file version, so a later edit to the variable records is detectable only by re-extracting and comparing `allRecordsSha256`. Collection descriptors and effect styles are not part of that hash.
- **Integrity.** The hashes establish payload consistency, not independent provenance, and the verifier accepts an incomplete set of payloads (§1, Audit 023 F2).
- **Comparator blind spots** (Audit 023 F3). These mutations produce no actionable finding:
  - **Required effect bindings.** An unbound effect field whose literal equals the referenced terminal is classified as an approved representation difference, for any field. Removing a binding that ADR-0011 requires (colour, y-offset or blur) while keeping its value therefore goes undetected. Codex confirmed that all six committed shadow layers carry those bindings.
  - **Collection default modes.** These are compared only inside the Legacy screen's collection hash.
  - **Registry owners.** `properties.json` is checked for names and paths, not owners.
  - **Shadow CSS above `base`.** Shadow composites are compared only at the `base` viewport (320px) on the `page` surface, so a `--io-shadow-*` override at a wider range escapes.
  - **Font fallbacks.** The fallback lists in resolved `font/family/*` values come from canonical DTCG, not from Figma.
  - **Suffix as contract.** The comparator treats a missing effect-style description suffix as a missing mapping and a genuine discrepancy, although the suffix is only an observed convention (§4).
- **Scope of the extract.** It covers local variables, collections and effect styles only. It does not cover components, node bindings, other styles or published library state. No component anatomy was audited.
- **Static CSS is not browser evidence.** *static-css* uses `cascade.py`, a Python model of the cascade, at fixed widths: 320, 640, 768, 1024, 1280 and 1536 px. The accepted browser and custom-media suites were not rerun, as the brief requires.
- **Colour precision.** Raw Figma floats are kept in the evidence. Colours are compared in the representation ADR-0024 defines: 4-decimal components, 8-bit hex, and alpha to 4 decimals when below 1. No other tolerance applies.
- **Legacy.** Legacy was screened only. It was not compared against `tokens/`.
- **No equivalence claims.** Nothing here establishes visual, accessibility or runtime equivalence.

## 9. Recommendation

- **Preserve the architecture.** Preserve the existing Beta variable architecture as it is. No variable migration, rebinding or renaming is necessary to reach parity with `tokens/` and `src/tokens/`. Every difference has a classification and its basis, and none needs a Figma change.
- **Representation differences.** The float32 storage and the representation differences are properties of Figma's value types, not defects.
- **Effect-style description suffix.** An observed convention, not an approved contract (§4). It needs no Figma change. Adopting it as a contract would need a separate decision.
- **Next action.** The independent review is complete ([Audit 023](023-task-008-independent-review.md)), and Codex confirmed this recommendation. Creative Director acceptance is pending. Migration, a comparator repair or any other task needs separate authorization.

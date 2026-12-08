# Task 008 evidence — full variable parity baseline

Machine-readable evidence for [Audit 022](../../022-task-008-full-variable-parity-baseline.md) under the [Task 008 brief](../../../tasks/008-full-variable-parity-baseline.md). Everything here is task-specific and isolated. Nothing here is production tooling, CI or a reusable automation.

The independent review is [Audit 023](../../023-task-008-independent-review.md), with its own evidence in [`../023-task-008-review/`](../023-task-008-review/). It changed no file in this folder except this README. See [Corrections after independent review](#corrections-after-independent-review).

## Contents

| Path | What it is |
|---|---|
| `figma/extract.js` | The read-only Plugin API script sent to the official Figma MCP `use_figma` tool. Only line 1 (`const RUN = { mode, part }`) changes between calls. It uses getters only: no setter, create, delete, publish or `setPluginData`. |
| `figma/beta/plan.json`, `graph.json`, `records-0.json` … `records-5.json` | Beta payloads, stored exactly as the tool returned them: `{sha256, bytes, data}` |
| `figma/legacy/plan.json`, `screen.json` | Legacy payloads: the inventory plan and the per-record screening hashes |
| `verify_integrity.py` | Checks that every stored payload reproduces the hash and byte length it carries, and reassembles the Beta record list. Its docstring says it *proves* the payloads are what Figma returned; it establishes payload consistency only (Audit 023 F2) |
| `compare.py` | The parity comparison, classification and negative controls. It writes `results.json` |
| `results.json` | The committed result: coverage counts, classes, every finding, Legacy screening, negative controls and input hashes |

## Reproduce

Run these from the repository root with Python 3. They were tested with Python 3.13.8 on Windows. They use the standard library only. Both scripts are read-only, except that `compare.py` writes its output file, and they never contact Figma.

```powershell
python -I docs/audits/evidence/022-task-008/verify_integrity.py
```

```powershell
python -I docs/audits/evidence/022-task-008/compare.py --out "$env:TEMP\task-008-results.json"
```

```powershell
python -I -c "import sys; a, b = (open(p, 'rb').read().replace(b'\r\n', b'\n') for p in sys.argv[1:]); print('identical' if a == b else 'DIFFERENT')" docs/audits/evidence/022-task-008/results.json "$env:TEMP\task-008-results.json"
```

Expected results:

- `verify_integrity.py` reports `10 payloads checked; problems: 0`, and the 553 Beta records reassemble to the record-list SHA-256 `5dfcc0eb451b61bb…`. Its exit code is 0. Check the count: the script also exits 0 when payload files are missing (Audit 023 F2).
- `compare.py` prints the coverage table in Audit 022 and reports `detected` for all 18 controls. Its exit code is 0. The file it writes is identical to the committed `results.json`, which has the SHA-256 `b5321ce8ede41ef0397b72974a01a2c9cf6b6bcf2cbac080d933e9275fba9f3e` with LF line endings. Two consecutive runs gave identical bytes.
- Without `--out`, `compare.py` overwrites `results.json` in place, and `git diff --exit-code` then shows no change.

`compare.py` imports `tooling/tokens/independent/resolver.py`, `cascade.py` and `verify.py` read-only. It calls their functions and does not run their suites. It sets `sys.dont_write_bytecode` before those imports, so it leaves no `__pycache__`. `results.json` → `inputs` records the SHA-256 of every Figma payload, every `tokens/` file, both artifacts and the three imported modules, with CRLF normalized to LF. If any input changes, the result no longer describes this baseline.

## Provenance

| Item | Value |
|---|---|
| Beta (primary) | iodisUI Beta, file key `VJL5k5tsvOXUysEA3pgVNC` |
| Legacy (secondary, screening only) | Legacy iodisUI, file key `O4Zl7Rog77r6MCzweL6z03` |
| Extraction date | December 3, 2026, from 10:13:52Z to 10:33:45Z (the timestamps are the tool-call times and each payload's `extractedAt`) |
| Repository revision at extraction | `5895df7348258226b4c803345508b6d5f1458c73` (`master` = `origin/master`, Task 008 registration). Task base `feec40c6cd112411264141c4d0a8b9ca3a4857e1` |
| Tool | Official Figma MCP server: `create_session`, `use_figma` (Plugin API, editor type `figma`, API `1.0.0`), `get_libraries` |
| `figma/extract.js` | SHA-256 `da0ec439e6dde2ce270187f5d5aa09e2dd117ed9a9886a77f0a3c594c4bd245b` (LF bytes, with line 1 as committed: `mode: 'plan'`) |

### Figma call log

Every call was read-only.

| Time (UTC) | Call | File | Result | Stored as |
|---|---|---|---|---|
| 10:11:28 | `create_session` | Beta | session for the task | — |
| 10:11:45 | `use_figma` inventory probe | Beta | 553 local variables | not stored, superseded by `plan` |
| 10:11:48 | `use_figma` inventory probe | Legacy | 553 local variables | not stored, superseded by `plan` |
| 10:12:46 | `use_figma` return-size probe | Beta | **failed**: the return value exceeded the 48,000-byte limit (102,534 bytes). Nothing was returned. | — |
| 10:13:52 | `use_figma` `plan` | Beta | inventory, part layout, record-list hash | `beta/plan.json` |
| 10:14:47 | `use_figma` `graph` | Beta | collections, effect styles, remote alias targets | `beta/graph.json` |
| 10:15:13 | `use_figma` `plan` | Legacy | inventory, part layout, record-list hash | `legacy/plan.json` |
| 10:17:11 to 10:32:24 | `use_figma` `records` parts 0–5 | Beta | 553 records in six parts, all under 40,300 bytes | `beta/records-0.json` … `records-5.json` |
| 10:33:41 | `use_figma` `screen` | Legacy | per-record and per-collection screening hashes | `legacy/screen.json` |
| 10:43:17 | `get_libraries` | Beta | 9 subscribed community libraries | recorded in Audit 022 §6 |

Totals: 1 `create_session`, 13 `use_figma` (one failed and read nothing), 1 `get_libraries`. No write API was called.

**Script revision per call.** The local call transcript was compared with `figma/extract.js`. Lines 2 onward of every stored call are byte-identical to the committed file, except for the Beta `plan` call at 10:13:52. That call used the immediately preceding revision. It differed only in:

- the line-1 and header comments, which then listed no `graph` mode;
- the `records` branch, which then attached collections, effect styles and remote alias targets to part 0 instead of a separate `graph` mode.

The `plan` branch, the record builder and the hashing were identical in both revisions. The Beta and Legacy plans that resulted have the same structure and size (1,198 bytes), and every later Beta part reports the same record-list hash as the Beta plan. The diff against the committed file:

```diff
@@ -1,8 +1,7 @@
-const RUN = { mode: 'plan', part: 0 }; // the only line that changes between calls: mode 'plan' | 'graph' | 'records' | 'screen'; part 0-based
+const RUN = { mode: 'plan', part: 0 }; // the only line that changes between calls: mode 'plan' | 'records' | 'screen'; part 0-based
@@
-//   graph   -> collections (modes, variable order), effect styles and remote alias targets
-//   records -> one part of the variable records
+//   records -> one part of the variable records (plus collections, effect styles and remote dependencies in part 0)
@@ -106,7 +105,5 @@
 } else if (RUN.mode === 'records') {
   data = { meta, records: parts[RUN.part] };
-} else if (RUN.mode === 'graph') {
-  data = { meta };
-  {
+  if (RUN.part === 0) {
     data.collections = [];
```

## Extraction procedure

1. `create_session` on Beta. Every `use_figma` call passed that session ID.
2. Send `figma/extract.js` with line 1 set to each of these values, in this order:
   - Beta: `{ mode: 'plan', part: 0 }`, then `{ mode: 'graph', part: 0 }`
   - Legacy: `{ mode: 'plan', part: 0 }`
   - Beta: `{ mode: 'records', part: 0 }` through `part: 5`
   - Legacy: `{ mode: 'screen', part: 0 }`
3. Save each returned object verbatim as one JSON line.
4. Run `verify_integrity.py`.

Integrity is guarded in three ways:

- **Inside Figma.** The script computes `sha256` and `bytes` over the UTF-8 bytes of `JSON.stringify(data)`. Every payload carries `meta.selfTest: true`, meaning the in-Figma SHA-256 implementation reproduced the standard test vector for `"abc"`.
- **Locally.** `verify_integrity.py` re-serializes `data` with compact separators, no ASCII escaping and insertion order kept. It requires the same SHA-256 and byte length.
- **Across calls.** Every Beta call reports the same `allRecordsSha256`, computed over the full ordered record list, and the six stored parts must reassemble to it. A transcription error in any stored byte therefore fails the check.

What these guards do not establish (Audit 023 F2):

- **Provenance.** The hashes are computed by the same script that produced the data, and nothing signs them. They establish payload consistency, not independent Figma provenance.
- **Completeness.** `verify_integrity.py` checks the files present. With both `plan.json` files removed, it exits 0 on eight payloads.
- **Collections and effect styles.** `allRecordsSha256` covers the variable records only. Collection descriptors, including default modes, and effect styles are covered only by `graph.json`'s own payload hash.

**What a record holds.**

- `id`, `key`, `name`, `collection`, `type`, `scopes`, `codeSyntax`, `hidden`, `remote` and `description`.
- `values`, keyed by mode ID. Each value is either `{alias: VariableID}` or the raw literal: a colour as Figma floats `{r, g, b, a}`, a FLOAT as a 64-bit double of Figma's stored value, or a STRING.

Records are ordered by collection order, then by the collection's `variableIds` order. `unlisted: []` confirms that every local variable belongs to a listed collection.

## Normalization and comparison rules

**Figma-to-DTCG mapping**

- **Path.** Figma `a/b/c` becomes `a.b.c`. Primitives take the `primitive.` prefix. This is the legacy `export-tokens.py` `ref()` rule at `8ec83455`.
- **Mode to file.** Each mode maps to `<collection prefix>.<mode name lowercased>`. Primitives map to `primitives`.
- **Type.** The legacy exporter's primitive type rules, restated in `exporter_type`:
  - COLOR → `color`
  - `font/family/*` → `fontFamily`
  - `font/weight/*` → `fontWeight`
  - `duration/*` → `duration`
  - `easing/*` → `cubicBezier`
  - `scale/*`, `layer/*` and `grid/columns/*` → `number`
  - any other FLOAT → `dimension`

**Values**

- **Alias edges.** These are compared as edges: the Figma target's mapped path must equal the DTCG `{reference}`. They are never compared after resolution alone.
- **Colours.**
  - Raw floats are kept in the evidence.
  - Comparison uses the exporter's representation: components `round(c, 4)`, hex `round(c × 255)` per channel in upper case, and alpha only when `a < 1`, as `round(a, 4)`.
  - The DTCG `colorSpace` must be `srgb`.
  - No other tolerance applies.
- **Numbers.** Equality is either exact or float32. Float32 means the Figma value equals `struct.unpack('<f', struct.pack('<f', canonical))`. Figma's FLOAT is 32-bit, and this is the only tolerance. Any float32 match is reported, never counted as matched.
- **Dimensions and durations.** The DTCG value must be `{value, unit}`, with `px` for dimensions and `ms` for durations. The number is compared as above.

**CSS**

- **Units.** CSS values use the resolver's ADR rules: `resolver.dimension_unit` (`rem` = px / 16 where the public path requires it), `resolver.fmt` and `resolver.colour`.
- **WEB syntax.** The compared string is the extracted `codeSyntax.WEB`. It must match `var(--io-…)`, the property must be declared in `tokens.css` and listed in `properties.json`, and `properties.json` must map it back to the same path. In the other direction, each of the 205 properties must have exactly one Figma source: either a variable's WEB value or an effect style's `Code: var(--io-…)` description suffix. The suffix is an observed convention, not an approved contract; ADR-0011 is the basis for the shadow mappings (Audit 023 F1).

**Resolution contexts**

- There are 120: 2 Semantic modes × 2 Density modes × 6 Viewport modes × 5 Surface modes. Primitives and Brand have one mode each.
- The Figma chain is walked with each collection's context mode, and the terminal literal is converted to CSS. The result is compared with two references:
  - **`resolution`.** The independent resolver's expectation, built from `tokens/`.
  - **`static-css`.** The value `cascade.py` computes for `tokens.css`.
- `cascade.py` is a Python model of the cascade, not a browser. Its inputs are:
  - root attributes `data-brand="iodis"`, `data-mode`, `data-density`;
  - a child with `data-surface`;
  - a 16px root font size;
  - widths of 320 for `base`, then 640, 768, 1024, 1280 and 1536 px for `sm` to `2xl`, each the lower bound of its ADR-0013 range except `base`.
- Root properties are compared once per (mode, density, viewport). Surface properties are compared on the child, in every context.

**Classes**

Each finding gets exactly one class:

- intentional export omission
- approved representation difference
- unsupported Figma representation
- missing mapping
- genuine discrepancy
- unresolved

Detection in a negative control means at least one new **genuine discrepancy** or **missing mapping** finding that is absent from the baseline.

**Legacy screening**

- Per record, the screen compares the first 16 hex characters (64 bits) of the SHA-256 of the record without its `key`, and separately of the key alone. These are truncated screening hashes, not full hashes.
- Per collection, it compares the body (name, modes, default mode, `hiddenFromPublishing`, variable order) and the key.
- Equal hashes show that the extracted fields serialize identically. They do not prove that the files are linked or equivalent beyond those fields.

## Snapshot limits

- **Point in time.** This is a snapshot of both files during the extraction window. Neither file exposes a version identifier through the Plugin API, so later edits are not detectable from this evidence. A fresh extraction compared against `allRecordsSha256` would detect a change to the extracted variable records, but not to collection descriptors or effect styles.
- **Fields extracted.** The extract covers local variables, their collections and the effect styles only. It does not cover:
  - published library state, components, nodes or bindings on nodes;
  - text, paint or grid styles;
  - variable `scopes`, which are extracted but not compared because they are Figma-only metadata with no DTCG counterpart;
  - `hidden`, which is compared only for the two ADR-0013 Figma-only variables.
- **Legacy.** Legacy was screened, not compared against `tokens/`. Its plan was extracted only to confirm the inventory and the record-list hash.
- **No runtime claims.** `static-css` is a Python cascade model, and the browser suites were not rerun. Nothing here supports a claim of visual, accessibility or runtime equivalence.

## Corrections after independent review

[Audit 023](../../023-task-008-independent-review.md) required four documentation corrections. They are applied to Audit 022 and to this README. `compare.py`, `verify_integrity.py`, `results.json` and the Figma payloads are unchanged, so the comments and docstrings in the scripts still carry the original wording.

- **F1 — Description suffix.** The six effect-style descriptions ending in ` Code: var(--io-shadow-<level>).` are an observed convention, not an approved contract. No ADR defines the suffix. ADR-0011 is the basis for the shadow mappings. `results.json` still labels them *approved representation difference*.
- **F2 — Integrity.** Covered under *Extraction procedure* above: payload consistency rather than provenance, an incomplete set of payloads accepted, a record-list hash that excludes collections and effect styles, and truncated Legacy screening hashes.
- **F3 — Comparator blind spots.** These mutations produce no actionable finding:
  - an ADR-0011 required effect binding (colour, y-offset or blur) removed while the equal literal is kept, because any unbound field that equals the referenced terminal is classified as an approved representation difference;
  - a changed collection default mode;
  - a changed registry owner in `properties.json`;
  - a `--io-shadow-*` override in `tokens.css` above the `base` width, because shadow composites are compared only at 320px on `page`.

  The fallback lists in the resolved `font/family/*` comparisons come from canonical DTCG, not from Figma. Codex confirmed the required bindings on all six committed shadow layers.
- **F4 — Detached control.** The `detached` control (`compare.py` line 751, whose comment says *its own resolved literal*) sets Density `radius/inline` Default to 4, where the alias resolves to 6. It is a detachment plus a value change. Codex's equal-value variant, with 6, is still detected, by one *records* genuine discrepancy.

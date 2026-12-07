# Audit 020 — Task 007 Figma architecture and token mapping pilot (Link)

- **Date** December 3, 2026. Corrected the same day after independent review.
- **Owner** Claude Code. Investigation evidence; not a review. Codex reviewed it independently and returned **PASS WITH NON-BLOCKING FINDINGS** ([Audit 021](021-task-007-independent-review.md)). This revision applies the four review corrections, F1 to F4 ([below](#corrections-after-independent-review)).
- **Evidence labels** Unmarked results are the original investigation evidence, produced by the scripts in the [appendix](020-task-007-appendix-scripts.md). Results marked **[Codex]** come from Codex's independent live reads of both files, as reported in Audit 021. Codex's scripts and raw output are not in the repository. No further Figma investigation was made for the corrections.
- **Mandate** [Task 007](../tasks/007-figma-link-mapping-pilot.md), approved by the Creative Director. Read-only, limited to Link.
- **Base** `682fa96b315d0923a2456ccf775a61fb94722b83` (`master`, in sync with `origin/master` at start). Corrections made on `1e255ec9759f4acce48e12720bf177875a205a40`.
- **Method** One `create_session`, then 22 read-only calls to the official Figma MCP server: 17 `use_figma` (Plugin API reads, 2 of which failed before reading anything), 2 `get_libraries`, 2 `get_code_connect_map`, and 1 `get_variable_defs`. No write API was called. Comparisons use FNV-1a 32-bit hashes of selected, normalized fields produced by identical scripts in both files, a scripted Figma → DTCG → CSS trace over a transcribed fixture, and negative controls. The scripts are in the [appendix](020-task-007-appendix-scripts.md).

## Verdict

Within the Link scope, **the compared IDs, names, bindings and variable records of Beta match Legacy**, and **every key tested differs**. Link is **bound end to end to variables whose alias chains, WEB code syntax and resolved values match the canonical DTCG tokens and the generated CSS** for PAGE Light and Dark, Default density, including hover, pressed and focus. This rests on the combined evidence: the original trace replayed a transcribed fixture, and Codex confirmed the chains, terminal values and WEB syntax live in both files [Codex]. Incremental alignment is feasible without rebinding Link. The remaining differences are approved representation differences (D1, D2, D4), unmodelled motion (D3), a constraint on key-based references (D5) and dependency hygiene (D6). The Figma assets beyond Link, file-wide publication, file revisions, visual equivalence and accessibility were not verified.

## Corrections after independent review

| Finding | The first revision said | Correction |
|---|---|---|
| F1 | D2 was a representation that differs from the token description, and §9 proposed rebinding the focus recipe as the first write experiment. | Figma's stacked OUTSIDE strokes are the approved ADR-0029 recipe for nodes without a fill. CSS follows ADR-0010. D2 is an approved representation difference with a nominal 2+2px geometry. The focus-rebinding experiment is withdrawn. §§2, 6, 8, 9 |
| F2 | Every instance's bindings matched, with no overrides, and weights and stroke widths matched. | The mismatch count covers first-paint binding IDs and rounded RGB only. Weights, stroke widths and modes were recorded for 16 selected rows. Overrides were never read. Codex's independent checks and the width and height overrides are recorded. §§1, 3 |
| F3 | The trace verified 52/52 rows for chain, value, code syntax and property. | The fixture is transcribed, and 21 of 26 WEB strings were constructed from the naming rule. The replay, controls and the parser's limits are restated, alongside Codex's live confirmation. §4 |
| F4 | Beta is a structurally exact duplicate, all keys differ, neither file publishes a library, and no Code Connect mapping exists. | Hash matches cover selected, normalized fields. The tested keys differ. `UNPUBLISHED` is established for the Link set, its variants and the six collections only. Code Connect returned no mapping; plan, seat and inactive mappings are unresolved. §§1, 5 |

## 1. Identities (Legacy vs Beta)

| Item | Legacy `O4Zl7Rog77r6MCzweL6z03` | Beta `VJL5k5tsvOXUysEA3pgVNC` | Result |
|---|---|---|---|
| Link page | `188:2` "🧩 Link", children `188:119`, `189:36` | same | identical |
| Component set | `188:119` "Link", key `8095ee56…07940b1` | `188:119` "Link", key `3c928831…d66c0a4` | same ID, **different key** |
| Variants | 20, IDs `188:3`…`188:111` | same 20 IDs and names | same IDs and names [Codex: compared directly], **all 20 keys differ** |
| Property definitions | `label#188:0` TEXT "Label"; `appearance`, `direction`, `newTab`, `state` VARIANT | identical | identical |
| Anatomy and bindings dump (99 lines, 26,672 UTF-16 code units) | FNV `b752ff42` | raw `625e76a`; `b752ff42` after substituting the two text-style IDs, matched by name | match within the hashed fields; descendant node IDs are not in the payload |
| Variables, collections and text styles used (with full alias closure) | FNV `1f6d3684`, 25,458 UTF-16 code units | `1f6d3684` | match within the hashed fields (IDs, names, values with colours rounded, aliases, scopes, code syntax, descriptions). [Codex] Selected records of 94 variables in the Link-related graph match directly |
| Extra variables, inline specimen text runs | `28c3dc0e`, `1a207ca8` | `28c3dc0e`, `1a207ca8` | match within the hashed fields |
| Consumer resolution in PAGE panels (40 instances) | `f43bdb89`, 0 mismatches | `f43bdb89`, 0 mismatches | match within the script's limited check (§3) |
| Text styles | Body/M Link `S:9f638a30…`, Label/M `S:8ccd0dd0…` | Body/M Link `S:1c47cf31…`, Label/M `S:8448c70e…` | same names and values, **different IDs and keys** [Codex: both confirmed] |
| Collections | Primitives `35:2`, Semantic `40:2`, Brand `40:3`, Density `53:2`, Viewport `59:2`, Surface `207:18` (271/94/78/84/5/21 variables) | same IDs and counts | same IDs, **different keys** |
| Publish status | Link set, 20 variants, 6 collections and 6 sampled variables: `UNPUBLISHED` | same | unpublished in both files. [Codex] Confirmed live for the set, its variants and the six collections. File-wide publication unverified |

**Hash scope.** The FNV-1a hashes compare the fields each script selects, after normalization, not the files. The scripts round colours to 8-bit hex, substitute the two text-style IDs by name before comparing, omit descendant node IDs from the anatomy payload, and report string lengths in UTF-16 code units, which the first revision labelled bytes. A matching hash shows that those fields are equal, and nothing more.

Reused but not re-verified here: ChatGPT's preliminary checks of identical top-level page inventories and identical Link page XML metadata. The file revision is not exposed to the Plugin API. The results are a snapshot as of this date.

## 2. Link anatomy (identical in both files)

- **Variant matrix.** Only 20 of the 48 property combinations exist. Inline: `direction=none` × `newTab` false/true. Standalone: `forward` and `back` with `newTab=false`, and `none` with `newTab=true`. Each is crossed with `state` default/hover/pressed/focus. The variants have no prototype reactions.
- **Container** (each variant `COMPONENT`). Horizontal auto layout, zero padding. All four corner radii are bound to `radius/inline`. The gap is bound to `space/gap/xs` (inline) or `space/gap/sm` (standalone). Standalone also binds `minWidth`/`minHeight` to `size/target/min`.
- **`label` TEXT.** Characters come from `label#188:0`. Inline uses the **Body/M Link** style (Sofia Sans Regular, underline) with its weight bound to `context/link/inline-weight`. Standalone uses **Label/M** (Medium, no decoration) bound to `font/weight/medium`. Family, size, line height and letter spacing are bound to `font/*` variables. The fill is bound to `context/link/default` (default, focus) or `context/link/hover` (hover, **pressed**).
- **`icon` INSTANCE** of the local Icon set (`112:27` sm, inline new-tab; `112:3` md, standalone). Width and height are bound to `size/icon/sm|md`. The nested `glyph` instance swaps via the Icon set's own `icon#112:0` (external-link `109:136`, arrow-right `109:163`, arrow-left `109:152`). The glyph vector fill is bound to the same link colour as the label. Link exposes no icon property. Order: back puts `icon` before `label`.
- **Focus** variants add `focusOuter` and `focusInner` frames before the label. `focusOuter` has an OUTSIDE stroke bound to `context/focus/outer`, with width `stroke/focus/total` (4). `focusInner` has an OUTSIDE stroke bound to `color/focus/inner`, with width `stroke/focus/inner` (2). Both radii are bound to `radius/inline`. This is the approved ADR-0029 recipe for nodes without a fill, which the legacy Link specification applies to `focusOuter` and `focusInner` (D2). The nominal result is a 2px inner band plus a 2px outer band. The rendered geometry was not measured.
- **Set frame** `188:119` (documentation layout, not part of any variant) binds `radius/surface/sm`, `space/gap/xl` and `space/inset/lg`.
- No node is remote. Every main component, variable and style used is local. No node carries explicit variable modes; modes come from the consumer.

## 3. Variable binding and alias resolution

The variants bind **20 variables**, and the set frame binds 3 more. Their alias closure resolves entirely within 5 local collections: Primitives, Brand, Semantic, Density and Surface. Viewport is not used.

**Original consumer check** ([appendix §3](020-task-007-appendix-scripts.md#3-consumer-resolution-in-the-page-default-panels)). Figma's own `Variable.resolveForConsumer` ran on the Link instances in the PAGE Default panels of `doc/Link`: `189:44` light-default (Semantic Light `40:0`, Density Default `53:0`, Surface page `207:0`) and `189:190` dark-default (Semantic Dark `40:1`). The script counted 40 qualifying instances, 20 per panel, and reported 0 mismatches. Its coverage is narrower than that count:

- The mismatch count compares only the first bound paint of `label`, `focusOuter` and `focusInner`: the instance's binding ID against the main component's, and the rendered colour against the resolved colour, both rounded to 8-bit RGB.
- A part missing from an instance is skipped. The icon glyph is not checked.
- Font weight, top stroke width and the instance's resolved modes are recorded only in the returned rows, for 16 selected rows: the `inline/none/false` and `standalone/forward/false` variants in each state and panel. They do not enter the mismatch count.
- The script never reads `overrides`, so it does not show that the instances have no overrides.

**Independent check [Codex].** Each of `189:44` and `189:190` contains 20 distinct variants, in both files. Per file, 92 paint checks, 40 font-weight checks and 80 stroke-side checks agreed, and the effective PAGE, density and semantic modes agreed. Every instance reported direct width and height overrides.

| State | Part | Bound variable | PAGE Light | PAGE Dark |
|---|---|---|---|---|
| default, focus | label, glyph | `context/link/default` | `#482ec7` | `#b1b7fe` |
| hover, pressed | label, glyph | `context/link/hover` | `#201a59` | `#e9ebfe` |
| focus | focusOuter stroke / width | `context/focus/outer` / `stroke/focus/total` | `#5a3ff0` / 4 | `#7067fe` / 4 |
| focus | focusInner stroke / width | `color/focus/inner` / `stroke/focus/inner` | `#ffffff` / 2 | `#0e0e10` / 2 |
| all, inline | label weight | `context/link/inline-weight` | 400 | 400 |
| all, standalone | label weight | `font/weight/medium` | 500 | 500 |

The alias chains, from the Figma extraction:

- `context/link/default`: Surface page → `color/text/link/default` → `brand/accent/{light|dark}/11` → `color/violet/{light|dark}/11`
- `context/link/hover`: Surface page → `color/text/link/hover` → `brand/accent/*/12` → `color/violet/*/12`
- `context/focus/outer`: Surface page → `color/focus/outer` → `brand/accent/*/9` → `color/violet/*/9`
- `color/focus/inner`: Semantic → `brand/neutral/*/1` → `color/gray/*/1`
- `context/link/inline-weight`: Surface page → `font/weight/regular` → `font/weight/400`

Each Density variable aliases a single primitive.

This is binding-level evidence for the deferred Phase 0C item "Figma Dark hover and focus bindings". It does not close the obligation. The full PAGE visual comparison was not part of this task, and the Creative Director decides whether and how the obligation is updated.

## 4. Figma → DTCG → CSS mapping

**Why this is a semantic mapping, not a name match.**

- **Provenance.** The canonical `tokens/` files are byte-for-byte copies of legacy `8ec83455` (Phase 2A). At that revision, `scripts/export-tokens.py` *generated* the DTCG files from a dump of this Figma file's variables, taken with `scripts/figma-read-variables.js`. Its `ref()` rule maps a Figma name to a DTCG path by replacing `/` with `.` and adding the `primitive.` prefix to Primitives. The script also asserted that every Semantic, Density and Surface variable's WEB code syntax equals `var(--io-<path>)` (`css_name`). The beta compiler uses the same `css_name` rule (`tooling/tokens/compile.mjs:80`, `rules.mjs:26`).
- **Verification.** Provenance alone shows only where the files came from. Agreement now was checked by a scripted trace ([appendix](020-task-007-appendix-scripts.md#4-figma--dtcg--css-trace)) of 26 Figma variables in Light and Dark, 52 rows: the 20 variables bound in the variants, the 3 bound on the set frame, and 3 that exist but are unbound in Link. For each row the trace checked four things:
  1. Every hop of the Figma alias chain equals the DTCG alias chain, compared as DTCG paths.
  2. The normalized terminal values are equal.
  3. The WEB code syntax equals the generated property name.
  4. The property exists in `properties.json`, and its static value in `tokens.css` under the PAGE, Light or Dark, and Default-density blocks resolves to the same value. `rem` is converted at a 16px root, and `px` and `ms` are stripped to bare numbers.
- **Strength of the original trace.** The trace does not read Figma. Its Figma fixture was transcribed from the section 2 output. Only 5 of its 26 WEB strings were transcribed; the other 21 are constructed from the expected naming rule, so check 3 confirms itself for those 21. The static parser validates neither units nor the browser cascade.
- **Result.** The replay gives 52/52 matches for the DTCG path chain, the normalized terminal value and the property index, and 50/52 static CSS value matches. The 2 exceptions are PAGE `inline-weight: initial` (D1).
- **Live confirmation [Codex].** Independent live extraction confirmed all 26 WEB strings, and all 52 Figma chains and terminal values, in each file.
- **Negative controls.** The two original controls edited the fixture: one alias hop (`context/link/hover` Dark to `brand/accent/dark/11` instead of `/12`, with the terminal value held fixed by construction) and one value (`space/gap/sm` 9 instead of 8). Both were detected. Within the fixture, the trace therefore separates a changed path from an unchanged terminal value. [Codex] An additional in-memory control changing `2px` to `2ms` passed undetected, which confirms that the static parser does not catch unit errors.

In the table, "match" means that the replay matched and that Codex confirmed the Figma side live.

| Figma variable (ID) | DTCG path (file) | CSS property | Light | Dark | Status |
|---|---|---|---|---|---|
| `context/link/default` (`207:19`) | `context.link.default` (surface.page) | `--io-context-link-default: var(--io-color-text-link-default)` | `#482ec7` | `#b1b7fe` | match |
| `context/link/hover` (`207:20`) | `context.link.hover` | `--io-context-link-hover: var(--io-color-text-link-hover)` | `#201a59` | `#e9ebfe` | match |
| `context/focus/outer` (`207:22`) | `context.focus.outer` | `--io-context-focus-outer: var(--io-color-focus-outer)` | `#5a3ff0` | `#7067fe` | match |
| `color/focus/inner` (`40:127`) | `color.focus.inner` (semantic.light/dark) | `--io-color-focus-inner` | `#ffffff` | `#0e0e10` | match |
| `context/link/inline-weight` (`207:21`) | `context.link.inline-weight` → `font.weight.regular` | `--io-context-link-inline-weight: initial` | 400 | 400 | chain matches; **CSS value differs (D1)** |
| `radius/inline` (`53:32`) | `radius.inline` (density.default) | `--io-radius-inline: 0.375rem` | 6 | 6 | match |
| `stroke/focus/inner` (`53:39`), `stroke/focus/total` (`93:3`) | `stroke.focus.inner`, `stroke.focus.total` | `2px`, `4px` | 2, 4 | 2, 4 | match |
| `space/gap/xs` (`53:3`), `space/gap/sm` (`53:4`) | `space.gap.xs`, `space.gap.sm` | `0.25rem`, `0.5rem` | 4, 8 | 4, 8 | match |
| `size/target/min` (`53:23`), `size/icon/sm` (`53:24`), `size/icon/md` (`53:25`) | `size.target.min`, `size.icon.sm`, `size.icon.md` | `24px`, `1rem`, `1.25rem` | 24, 16, 20 | same | match |
| `font/family/text` (`66:2`) | `font.family.text` | `'Sofia Sans', system-ui, sans-serif` | Sofia Sans | same | match (CSS adds fallbacks) |
| `font/body/md/size`, `/line-height` (`66:20`, `66:21`) | `font.body.md.*` | `1rem`, `1.5rem` | 16, 24 | same | match |
| `font/label/md/size`, `/line-height` (`66:24`, `66:25`) | `font.label.md.*` | `1rem`, `1.5rem` | 16, 24 | same | match |
| `font/weight/medium` (`66:5`), `font/letter-spacing/default` (`66:7`) | `font.weight.medium`, `font.letter-spacing.default` | `500`, `0` | 500, 0 | same | match |
| Set frame only: `radius/surface/sm`, `space/gap/xl`, `space/inset/lg` | same paths | `0.75rem`, `1.5rem`, `1rem` | 12, 24, 16 | same | match (documentation layout) |
| Unbound in Link: `stroke/focus/outer` (`53:40`), `motion/duration/fast` (`53:47`), `motion/easing/standard` (`53:50`) | same paths | `2px`, `120ms`, `cubic-bezier(0.2, 0, 0, 1)` | — | — | variables match; not bound in Link: `stroke/focus/outer` by design (ADR-0029, D2), motion unmodelled (D3) |

The CSS emits Semantic, Brand and Primitive values as literal values per mode. Only the Surface → Semantic hop survives as `var()`. The DTCG and Figma chain depth beyond that hop is therefore verified against the DTCG files, not against the CSS.

## 5. Library dependencies and Code Connect

- **Subscribed libraries** (`get_libraries`, identical in both files): nine community kits. They are Material 3 Design Kit, Simple Design System, iOS 18 and iPadOS 18, iOS and iPadOS 26, watchOS 26, visionOS 26, macOS 26, iOS and iPadOS 27, and macOS 27. **Link uses none of them.** No remote component, variable or style appears in its anatomy or its alias closure. Whether other pages use them was not checked.
- **Publishing.** The Link set, its 20 variants, the six collections and six sampled variables are `UNPUBLISHED` in both files. Codex confirmed the set, the variants and the collections live [Codex]. File-wide publication was not checked, so whether either file publishes other assets, and whether any downstream file uses Legacy keys, is unverified. Consumers in other files that copied local instances cannot be enumerated with these tools.
- **Code Connect.** `get_code_connect_map` returned `{}` for `188:119` in both files. Codex's check of a real PAGE Link instance also returned `{}` in both files [Codex]. No mapping was returned. Whether that reflects an absent mapping, the plan, the seat or inactive mappings is unresolved ([Figma Code Connect documentation](https://developers.figma.com/docs/code-connect/code-connect-ui-setup/)). The plan tier was not checked.

## 6. Discrepancies

| ID | Finding | Evidence | Nature |
|---|---|---|---|
| D1 | Inline weight. In Figma the component binds `context/link/inline-weight` = 400. On PAGE, CSS emits `initial`, falling back to `inherit` (ADR-0041). The `inline-in-text` specimen panels (`189:673`, `189:679`) use styled text ranges, not Link instances. Their strong specimens, `189:677` and `189:683` [Codex], use 600-weight ranges, matching CSS. A Link *instance* placed in Body/M Strong would still render 400, because an instance's own binding does not inherit the surrounding text weight (inferred from the binding, not tested by placing one). | trace rows `207:21`; specimen segments | approved PAGE weight difference (ADR-0041): Figma variables cannot express `inherit` |
| D2 | Focus ring recipe. Figma's `focusOuter` and `focusInner` frames carry two stacked OUTSIDE strokes, 4 under 2, on a node without a fill. That is the approved ADR-0029 recipe, which the legacy Link specification applies to Link. CSS uses an outline of `stroke/focus/outer` offset by `stroke/focus/inner`, plus a `box-shadow` (ADR-0010), and ADR-0029 leaves the code unchanged. `stroke/focus/outer` is unbound in Figma because ADR-0029 binds `stroke/focus/total` and `stroke/focus/inner`. The DTCG descriptions of `stroke.focus.inner` and `stroke.focus.total` describe a drop-shadow spread and are incomplete for this case. | anatomy dump; legacy ADR-0029 *Rules for agents* and `specs/components/link.md` *Anatomy* at `8ec83455`; `tokens/density.default.json:211,221` | approved representation difference: ADR-0029 in Figma, ADR-0010 in CSS. The geometry is nominally 2+2px in both; the rendered geometry was not measured |
| D3 | Motion. `motion/duration/fast` and `motion/easing/standard` exist (easing as a STRING `cubic-bezier(…)`, not a bezier type) but are not bound. The variants have no reactions, so the CSS colour transition has no Figma counterpart. | variable lookup; `reactionTotal` 0 | unmodelled Link motion. The STRING easing is approved by ADR-0012 |
| D4 | Underline. Decoration comes from the Body/M Link text style (`UNDERLINE`) and is not tokenized. CSS sets `from-font`, `auto`, `auto`, `currentColor` on the label (Audit 002). | anatomy dump | approved style-based underline; no token, by design |
| D5 | Keys. Every tested component, style, variable and collection key differs between Legacy and Beta, while the IDs match. Any key-based reference to Legacy (Code Connect, a library swap, an external manifest) will not resolve to Beta. | §1 | constraint on migrating key-based references |
| D6 | The same nine community library subscriptions are carried into Beta. The inspected Link assets and alias graph are local. | §5 | dependency hygiene |

No discrepancy was found in Link's colour, spacing, radius, size or typography bindings, aliases or values.

**Verification limits.** File revisions, visual equivalence and accessibility remain unverified. Hardening the static CSS parser for units and the cascade, and repairing [appendix §5](020-task-007-appendix-scripts.md#5-extra-variables-inline-specimen-and-reactions), which does not parse as printed, are deferred. The specimen and reaction evidence from that script was independently confirmed [Codex].

## 7. Tooling capabilities and limitations

| Tool | Useful for | Limitation found |
|---|---|---|
| `use_figma` (Plugin API) | Full read: IDs, keys, bindings, alias graph, `resolveForConsumer`, `resolvedVariableModes`, styled text segments, publish status | No read-only mode: the tool can write, so read-only is a discipline, not a guarantee. Page context resets each call. Return size is bounded. No file revision or version ID. `TextStyle.getPublishStatusAsync` is declared in the typings but throws at runtime |
| `get_variable_defs` | A quick flat map | One mode only (the consumer's current one). Keyed by WEB code syntax, not variable name. No IDs, keys, collections, aliases or Dark/Compact values. Text styles are flattened to strings. Cannot distinguish a binding from a value |
| `get_code_connect_map` | Mapping lookup | `{}` does not distinguish an absent mapping from the plan, the seat or inactive mappings |
| `get_libraries` | Subscribed libraries | Lists subscriptions, not usage. Usage had to be derived from the Plugin API `remote` flags |
| `get_metadata`, `get_screenshot`, `get_design_context` | — | Not used. Structure and bindings came from the Plugin API, and no visual comparison was in scope |

Cross-file comparison works when identical scripts run in each file and only hashes return from the second. This keeps the context small. A hash compares only the fields the script selects and normalizes, so it is a screening check, not a record-by-record comparison. Identifiers that embed keys, such as style IDs, must be normalized by name first.

## 8. Unresolved questions

1. Whether the community library subscriptions (D6) are used anywhere in Beta, and whether to remove them.
2. **Design-review question for the Creative Director.** The Creative Director raised a separate visual concern about the opaque inner focus band (`color/focus/inner`) on coloured surfaces. It is unresolved and is not a parity finding. The approved recipe (ADR-0010 in CSS, ADR-0029 in Figma) is unchanged, and this audit proposes no change. D1 and D2 are approved representation differences, so no Figma change is proposed for either.
3. Whether the rest of the Beta variable graph (553 variables) and the other components match the canonical DTCG. Link-scope parity does not cover them.
4. Whether Code Connect is available to the plan and seat that will own Beta, whether inactive mappings exist, and which reference implementation Code Connect would map to. The behaviour engine and the reference implementation are unresolved decisions.
5. Whether Beta will become the published library, and which keys downstream files will reference (D5). File-wide publication and downstream use of Legacy keys are unverified.

## 9. Recommendation: smallest subsequent experiment

**Proposed, pending Creative Director authorization: a read-only parity baseline of Beta's full variable graph against the canonical DTCG and the generated CSS.** It covers all six collections across their supported modes (Light/Dark, Default/Compact, the five Surface modes, Viewport). Following Audit 021, it uses direct record comparisons rather than hashes alone, WEB syntax extracted from Figma rather than constructed, mode-specific alias edges and typed terminal values, with negative controls that include unit errors. It records intentional export omissions and representation differences explicitly. Legacy hashes can serve as a screening check. Every Figma write needs a verified starting state, and Link-scope parity cannot be extrapolated (question 3). The baseline needs no write, no new dependency and no permanent automation. It provides evidence for a later migration decision and leaves the Phase 0C obligations open.

No write experiment is proposed. The focus-rebinding experiment proposed in the first revision of this audit is withdrawn (F1): the Figma focus construction already complies with ADR-0029.

## Changed files

Documentation only. Investigation: this audit, its [appendix](020-task-007-appendix-scripts.md), the [Task 007 brief](../tasks/007-figma-link-mapping-pilot.md), the [project state](../PROJECT_STATE.md) and the [reference index](../../REFERENCES.md). Corrections: the same files and [Audit 021](021-task-007-independent-review.md).

# Audit 020 — Task 007 Figma architecture and token mapping pilot (Link)

- **Date** December 3, 2026
- **Owner** Claude Code. Investigation evidence; not a review. Awaiting independent Codex review.
- **Mandate** [Task 007](../tasks/007-figma-link-mapping-pilot.md), approved by the Creative Director. Read-only, limited to Link.
- **Base** `682fa96b315d0923a2456ccf775a61fb94722b83` (`master`, in sync with `origin/master` at start).
- **Method** One `create_session`, then 22 read-only calls to the official Figma MCP server: 17 `use_figma` (Plugin API reads, 2 of which failed before reading anything), 2 `get_libraries`, 2 `get_code_connect_map`, and 1 `get_variable_defs`. No write API was called. Comparisons use FNV-1a 32-bit hashes of normalized dumps produced by identical scripts in both files, a scripted Figma → DTCG → CSS trace, and a negative control. The scripts are in the [appendix](020-task-007-appendix-scripts.md).

## Verdict

Within the Link scope, **Beta is a structurally exact duplicate of Legacy**, and Link is **already bound end to end to variables whose names, alias chains, code syntax and resolved values match the canonical DTCG tokens and the generated CSS** for PAGE Light and Dark, Default density, including hover, pressed and focus. Incremental alignment is feasible without rebinding Link. The real gaps are representational and the remaining Figma assets beyond Link, which were not inspected. Identity across the files holds at the node-ID and variable-ID level. **All component, style, variable and collection keys differ** between the files.

## 1. Identities (Legacy vs Beta)

| Item | Legacy `O4Zl7Rog77r6MCzweL6z03` | Beta `VJL5k5tsvOXUysEA3pgVNC` | Result |
|---|---|---|---|
| Link page | `188:2` "🧩 Link", children `188:119`, `189:36` | same | identical |
| Component set | `188:119` "Link", key `8095ee56…07940b1` | `188:119` "Link", key `3c928831…d66c0a4` | same ID, **different key** |
| Variants | 20, IDs `188:3`…`188:111` | same 20 IDs and names | same IDs, **all 20 keys differ** |
| Property definitions | `label#188:0` TEXT "Label"; `appearance`, `direction`, `newTab`, `state` VARIANT | identical | identical |
| Anatomy and bindings dump (99 lines, 26,672 bytes) | FNV `b752ff42` | raw `625e76a`; `b752ff42` after substituting the two text-style IDs, matched by name | identical except style keys |
| Variables, collections and text styles used (with full alias closure) | FNV `1f6d3684`, 25,458 bytes | `1f6d3684` | identical (IDs, names, values, aliases, scopes, code syntax, descriptions) |
| Extra variables, inline specimen text runs | `28c3dc0e`, `1a207ca8` | `28c3dc0e`, `1a207ca8` | identical |
| Consumer resolution in PAGE panels (40 instances) | `f43bdb89`, 0 mismatches | `f43bdb89`, 0 mismatches | identical |
| Text styles | Body/M Link `S:9f638a30…`, Label/M `S:8ccd0dd0…` | Body/M Link `S:1c47cf31…`, Label/M `S:8448c70e…` | same names and values, **different IDs/keys** |
| Collections | Primitives `35:2`, Semantic `40:2`, Brand `40:3`, Density `53:2`, Viewport `59:2`, Surface `207:18` (271/94/78/84/5/21 variables) | same IDs and counts | same IDs, **different keys** |
| Library publish status | set, 20 variants, 6 collections, sampled variables: `UNPUBLISHED` | same | neither file publishes a library |

Reused but not re-verified here: ChatGPT's preliminary checks of identical top-level page inventories and identical Link page XML metadata. The file revision is not exposed to the Plugin API. The results are a snapshot as of this date.

## 2. Link anatomy (identical in both files)

- **Variant matrix.** Only 20 of the 48 property combinations exist. Inline: `direction=none` × `newTab` false/true. Standalone: `forward` and `back` with `newTab=false`, and `none` with `newTab=true`. Each is crossed with `state` default/hover/pressed/focus. The variants have no prototype reactions.
- **Container** (each variant `COMPONENT`). Horizontal auto layout, zero padding. All four corner radii are bound to `radius/inline`. The gap is bound to `space/gap/xs` (inline) or `space/gap/sm` (standalone). Standalone also binds `minWidth`/`minHeight` to `size/target/min`.
- **`label` TEXT.** Characters come from `label#188:0`. Inline uses the **Body/M Link** style (Sofia Sans Regular, underline) with its weight bound to `context/link/inline-weight`. Standalone uses **Label/M** (Medium, no decoration) bound to `font/weight/medium`. Family, size, line height and letter spacing are bound to `font/*` variables. The fill is bound to `context/link/default` (default, focus) or `context/link/hover` (hover, **pressed**).
- **`icon` INSTANCE** of the local Icon set (`112:27` sm, inline new-tab; `112:3` md, standalone). Width and height are bound to `size/icon/sm|md`. The nested `glyph` instance swaps via the Icon set's own `icon#112:0` (external-link `109:136`, arrow-right `109:163`, arrow-left `109:152`). The glyph vector fill is bound to the same link colour as the label. Link exposes no icon property. Order: back puts `icon` before `label`.
- **Focus** variants add `focusOuter` and `focusInner` frames before the label. `focusOuter` has an OUTSIDE stroke bound to `context/focus/outer`, with width `stroke/focus/total` (4). `focusInner` has an OUTSIDE stroke bound to `color/focus/inner`, with width `stroke/focus/inner` (2). Both radii are bound to `radius/inline`. The visible result is a 2px inner band plus a 2px outer band.
- **Set frame** `188:119` (documentation layout, not part of any variant) binds `radius/surface/sm`, `space/gap/xl` and `space/inset/lg`.
- No node is remote. Every main component, variable and style used is local. No node carries explicit variable modes; modes come from the consumer.

## 3. Variable binding and alias resolution

The variants bind **20 variables**, and the set frame binds 3 more. Their alias closure resolves entirely within 5 local collections: Primitives, Brand, Semantic, Density and Surface. Viewport is not used. Figma's own `Variable.resolveForConsumer` ran on every Link instance in the PAGE Default panels of `doc/Link`: `189:44` light-default (Semantic Light `40:0`, Density Default `53:0`, Surface page `207:0`) and `189:190` dark-default (Semantic Dark `40:1`). That covers 40 instances, 20 per panel. For every instance, the label, focusOuter and focusInner bindings matched the main component's bindings, with no overrides. The rendered paint equalled the resolved value in all of them. The rendered font weight and stroke widths matched as well.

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
- **Verification.** Provenance alone shows only where the files came from. Agreement now was checked independently, by a scripted trace ([appendix](020-task-007-appendix-scripts.md#4-figma--dtcg--css-trace)) over 26 Figma variables × 2 modes = 52 rows. For each row the trace checked four things:
  1. Every hop of the Figma alias chain equals the DTCG alias chain.
  2. The terminal values are equal.
  3. The WEB code syntax equals the generated property name.
  4. The property exists in `properties.json`, and its value in `tokens.css` under the PAGE, Light or Dark, and Default-density blocks resolves to the same value. Units are compared at a 16px root.
- **Result.** 52/52 for chain, value, code syntax and property. 50/52 for the CSS value; the 2 exceptions are discrepancy D1.
- **Negative control.** One alias hop changed while the terminal value stayed equal (`brand/accent/dark/12` → `/11`), plus one value change. Both were detected. The trace therefore separates a verified chain from a mere value match.

| Figma variable (ID) | DTCG path (file) | CSS property | Light | Dark | Status |
|---|---|---|---|---|---|
| `context/link/default` (`207:19`) | `context.link.default` (surface.page) | `--io-context-link-default: var(--io-color-text-link-default)` | `#482ec7` | `#b1b7fe` | verified |
| `context/link/hover` (`207:20`) | `context.link.hover` | `--io-context-link-hover: var(--io-color-text-link-hover)` | `#201a59` | `#e9ebfe` | verified |
| `context/focus/outer` (`207:22`) | `context.focus.outer` | `--io-context-focus-outer: var(--io-color-focus-outer)` | `#5a3ff0` | `#7067fe` | verified |
| `color/focus/inner` (`40:127`) | `color.focus.inner` (semantic.light/dark) | `--io-color-focus-inner` | `#ffffff` | `#0e0e10` | verified |
| `context/link/inline-weight` (`207:21`) | `context.link.inline-weight` → `font.weight.regular` | `--io-context-link-inline-weight: initial` | 400 | 400 | chain verified; **CSS value differs (D1)** |
| `radius/inline` (`53:32`) | `radius.inline` (density.default) | `--io-radius-inline: 0.375rem` | 6 | 6 | verified |
| `stroke/focus/inner` (`53:39`), `stroke/focus/total` (`93:3`) | `stroke.focus.inner`, `stroke.focus.total` | `2px`, `4px` | 2, 4 | 2, 4 | verified |
| `space/gap/xs` (`53:3`), `space/gap/sm` (`53:4`) | `space.gap.xs`, `space.gap.sm` | `0.25rem`, `0.5rem` | 4, 8 | 4, 8 | verified |
| `size/target/min` (`53:23`), `size/icon/sm` (`53:24`), `size/icon/md` (`53:25`) | `size.target.min`, `size.icon.sm`, `size.icon.md` | `24px`, `1rem`, `1.25rem` | 24, 16, 20 | same | verified |
| `font/family/text` (`66:2`) | `font.family.text` | `'Sofia Sans', system-ui, sans-serif` | Sofia Sans | same | verified (CSS adds fallbacks) |
| `font/body/md/size`, `/line-height` (`66:20`, `66:21`) | `font.body.md.*` | `1rem`, `1.5rem` | 16, 24 | same | verified |
| `font/label/md/size`, `/line-height` (`66:24`, `66:25`) | `font.label.md.*` | `1rem`, `1.5rem` | 16, 24 | same | verified |
| `font/weight/medium` (`66:5`), `font/letter-spacing/default` (`66:7`) | `font.weight.medium`, `font.letter-spacing.default` | `500`, `0` | 500, 0 | same | verified |
| Set frame only: `radius/surface/sm`, `space/gap/xl`, `space/inset/lg` | same paths | `0.75rem`, `1.5rem`, `1rem` | 12, 24, 16 | same | verified (documentation layout) |
| Unbound in Link: `stroke/focus/outer` (`53:40`), `motion/duration/fast` (`53:47`), `motion/easing/standard` (`53:50`) | same paths | `2px`, `120ms`, `cubic-bezier(0.2, 0, 0, 1)` | — | — | variables match; **not bound in Link (D2, D3)** |

The CSS emits Semantic, Brand and Primitive values as literal values per mode. Only the Surface → Semantic hop survives as `var()`. The DTCG and Figma chain depth beyond that hop is therefore verified against the DTCG files, not against the CSS.

## 5. Library dependencies and Code Connect

- **Subscribed libraries** (`get_libraries`, identical in both files): nine community kits. They are Material 3 Design Kit, Simple Design System, iOS 18 and iPadOS 18, iOS and iPadOS 26, watchOS 26, visionOS 26, macOS 26, iOS and iPadOS 27, and macOS 27. **Link uses none of them.** No remote component, variable or style appears in its anatomy or its alias closure. Whether other pages use them was not checked.
- **Publishing.** Neither file publishes the Link set or the variable collections (`UNPUBLISHED`), so no team-library consumer depends on the Legacy keys. Consumers in other files that copied local instances cannot be enumerated with these tools (unverifiable).
- **Code Connect.** `get_code_connect_map` on `188:119` returned `{}` in both files. No mapping exists, or the response cannot show one. An empty response does not distinguish "no mapping" from "Code Connect unavailable on this plan". The plan tier was not checked.

## 6. Discrepancies

| ID | Finding | Evidence | Nature |
|---|---|---|---|
| D1 | Inline weight. In Figma the component binds `context/link/inline-weight` = 400. On PAGE, CSS emits `initial`, falling back to `inherit` (ADR-0041). The `inline-in-text` specimen (`189:673`, `189:679`) uses styled text ranges, not Link instances. Its link range inherits 600 inside Body/M Strong, matching CSS, while a Link *instance* placed in Body/M Strong would still render 400, because an instance's own binding does not inherit the surrounding text weight (inferred from the binding, not tested by placing one). | trace rows `207:21`; specimen segments | unsupported representation: Figma variables cannot express `inherit` |
| D2 | Focus ring recipe. Figma uses two stacked OUTSIDE strokes: the outer at `stroke/focus/total` = 4 under the inner at 2. CSS uses an outline of `stroke/focus/outer` with offset `stroke/focus/inner` plus a `box-shadow` (ADR-0010). `stroke/focus/outer` exists in Figma but is unbound. The DTCG descriptions of `stroke.focus.inner` and `stroke.focus.total` describe a Figma **drop-shadow spread**, but Link implements stroke widths. | anatomy dump; `tokens/density.default.json:211,221` | representation differs from the token description. Geometry is equivalent: 2+2px |
| D3 | Motion. `motion/duration/fast` and `motion/easing/standard` exist (easing as a STRING `cubic-bezier(…)`, not a bezier type) but are not bound. The variants have no reactions, so the CSS colour transition has no Figma counterpart. | variable lookup; `reactionTotal` 0 | unsupported or unmodelled |
| D4 | Underline. Decoration comes from the Body/M Link text style (`UNDERLINE`) and is not tokenized. CSS sets `from-font`, `auto`, `auto`, `currentColor` on the label (Audit 002). | anatomy dump | no token, by design |
| D5 | Keys. Every component, style, variable and collection key differs between Legacy and Beta. IDs are identical. Any key-based reference to Legacy (Code Connect, a library swap, an external manifest) will not resolve to Beta. | §1 | migration constraint |
| D6 | Nine unused community library subscriptions are carried into Beta. | §5 | dependency hygiene |

No discrepancy was found in Link's colour, spacing, radius, size or typography bindings, aliases or values.

## 7. Tooling capabilities and limitations

| Tool | Useful for | Limitation found |
|---|---|---|
| `use_figma` (Plugin API) | Full read: IDs, keys, bindings, alias graph, `resolveForConsumer`, `resolvedVariableModes`, styled text segments, publish status | No read-only mode: the tool can write, so read-only is a discipline, not a guarantee. Page context resets each call. Return size is bounded. No file revision or version ID. `TextStyle.getPublishStatusAsync` is declared in the typings but throws at runtime |
| `get_variable_defs` | A quick flat map | One mode only (the consumer's current one). Keyed by WEB code syntax, not variable name. No IDs, keys, collections, aliases or Dark/Compact values. Text styles are flattened to strings. Cannot distinguish a binding from a value |
| `get_code_connect_map` | Mapping lookup | `{}` cannot tell "no mapping" apart from "feature unavailable" |
| `get_libraries` | Subscribed libraries | Lists subscriptions, not usage. Usage had to be derived from the Plugin API `remote` flags |
| `get_metadata`, `get_screenshot`, `get_design_context` | — | Not used. Structure and bindings came from the Plugin API, and no visual comparison was in scope |

Deterministic cross-file comparison works when identical scripts run in each file and only hashes return from the second. This keeps the context small. Identifiers that embed keys, such as style IDs, must be normalized by name first.

## 8. Unresolved questions

1. Whether the community library subscriptions (D6) are used anywhere in Beta, and whether to remove them.
2. Whether Figma's Link representation should change for D1 and D2 (inherit weight; strokes vs effect spread). These are design decisions for the Creative Director.
3. Whether the rest of the Beta variable graph (553 variables) and the other components match the canonical DTCG. Link-scope parity does not cover them.
4. Whether Code Connect is available on the plan that will own Beta, and which reference implementation it would map to. The behaviour engine and the reference implementation are unresolved decisions.
5. Whether Beta will become the published library, and which keys downstream files will reference (D5).

## 9. Recommendation: smallest subsequent experiment

**A read-only parity baseline of Beta's full variable graph against the canonical DTCG and generated CSS.** It reuses this audit's method: hashes plus a scripted chain trace with negative controls. It covers all six collections and every mode (Light/Dark, Default/Compact, the five Surface modes, Viewport), with Legacy compared by hash only. Every Figma write needs a verified starting state, and Link-scope parity cannot be extrapolated (question 3). The baseline needs no write, no new dependency and no permanent automation.

The first write experiment should follow only after that baseline and a Creative Director decision on D1 and D2. The smallest candidate is a Beta-only, Link-only, reversible change: binding the focus recipe to the documented representation (D2), checked by the same trace. This audit does not authorize it.

## Changed files

Documentation only: this audit, its [appendix](020-task-007-appendix-scripts.md), the [Task 007 brief](../tasks/007-figma-link-mapping-pilot.md), the [project state](../PROJECT_STATE.md) and the [reference index](../REFERENCES.md).

# 002 — Native Link pilot: implementation report

**Executed and finalized December 2, 2026, by Claude Code.** The [independent Codex review](003-native-link-independent-review.md) returned a conditional pass. The [corrective actions](#corrective-actions-after-the-independent-review) were applied the same day. The [corrective verification](004-native-link-corrective-verification.md) returned a conditional pass with one token provenance blocker, which the [token provenance correction](#token-provenance-correction-after-the-corrective-verification) addresses. That correction is handed off for targeted Codex verification. The pilot is not accepted. The fixture is disposable and lives in
[`experiments/001-native-link/`](../../../experiments/001-native-link/README.md).

## Token provenance correction after the corrective verification

**Applied December 2, 2026, by Claude Code** on top of `af4c35e`. It addresses only the
[token provenance blocker](004-native-link-corrective-verification.md#remaining-acceptance-blockers) in audit 004. Audits 003 and 004 are unchanged.
The Link component, validator, dependencies, Figma assets and architecture records are unchanged. No browser suite was rerun because both
generated outputs are byte-identical.

**Defect.** The builder checked `git status` and listed the pinned blob ids, then read the inputs from the working tree. Git status ignores files
flagged `assume-unchanged` or `skip-worktree`, so a hidden edit could change the output while the evidence still named the pinned blobs.

**Correction** (`scripts/build-tokens.py` only):

- All nine inputs, the seven token files and both helpers, are read from Git objects with `git cat-file`. The working tree and the index
  are never read. The two helpers are compiled from their blob bytes. The script no longer loads them from the file path.
- The script hashes every object on the path from the commit to each blob itself, as `sha1("<type> <size>\0" + bytes)`. Each hash must equal the
  id named by its parent: the pinned commit id, then the commit's tree, the `tokens/` and `scripts/` subtrees, and finally the blob. Each input
  must be a regular file entry. The only trust anchor is the 40-hex pinned commit id, so the recorded `blobs` map identifies the exact bytes consumed,
  including the helpers.
- Every Git call runs with `--no-replace-objects` and `GIT_NO_REPLACE_OBJECTS=1`.
- `--legacy-rev` must be a full 40-hex id, and legacy `HEAD` must still equal it. A build at any revision other than `8ec83455…` prints a
  warning that its outputs are not pilot evidence. It also records that revision in the JSON.
- The working-tree status check was removed. A working-tree edit can no longer reach the output.

**Reproduction.** Python 3.13.8, Git 2.52.0. The build of the legacy checkout `E:\Dev Vibe\iodisUI` at `8ec83455c018ecb914affea4132c95381e7f85e0`
reproduced both committed outputs byte for byte. `fixture/tokens.css` is sha256 `c0c098ac…f81ab`, and `evidence/tokens.resolved.json` is
`e2d45aa1…eb9cbe`. The legacy checkout had no working-tree changes before and after, and stayed at the same `HEAD`, two commits ahead of `origin/main`, with no replace refs.
All eight contrast pairs are unchanged and pass. Each matches `contrast-report.md`.

| Mode | Pair | Ratio | Minimum |
| --- | --- | --- | --- |
| Light | link default on bg default | 8.43 | 4.5 |
| Light | link hover on bg default | 15.52 | 4.5 |
| Light | focus outer on bg default | 6.17 | 3.0 |
| Light | focus outer on focus inner | 6.17 | 3.0 |
| Dark | link default on bg default | 10.17 | 4.5 |
| Dark | link hover on bg default | 16.33 | 4.5 |
| Dark | focus outer on bg default | 4.65 | 3.0 |
| Dark | focus outer on focus inner | 4.65 | 3.0 |

**Negative controls.** The controls ran in an isolated `git clone --no-hardlinks` of the legacy repository in a scratch directory, with a
copy of the builder so the tracked outputs were not written. "Identical" means both outputs are byte-identical to the versions committed at `af4c35e`.

| Control | Result |
| --- | --- |
| Clean pinned checkout | Exit 0, identical |
| Audit 004 control, `assume-unchanged`: `tokens/primitives.json` radius primitive `6` → `7`. Both helpers also flagged and overridden: `css_name` returns `--hijacked-…`, `ratio` returns 99 | `git status` empty, working-tree edits present; exit 0, identical, `--io-radius-inline: 0.375rem` |
| The same edits under `skip-worktree` | `git status` empty, working-tree edits present; exit 0, identical |
| Ordinary unstaged edit, then the same edit staged | Exit 0, identical (the working tree and the index are not consumed) |
| `git replace` of the pinned primitives blob by the radius-7 blob (`cat-file -p` showed 7) | Exit 0, identical |
| `--legacy-rev` set to the pin's parent | Exit 1, `legacy HEAD … != pinned …` |
| Abbreviated `--legacy-rev 8ec83455` | Exit 1, full 40-hex id required |
| `HEAD` moved to a commit containing the radius edit | Exit 1, `legacy HEAD … != pinned …` |
| `HEAD` moved and `--legacy-rev` set to that commit (explicit override) | Exit 0, radius `0.4375rem`; the JSON records the override revision, not the pin, and a not-pilot-evidence warning is printed |
| Clean pinned checkout after all controls | Exit 0, identical |

A second control replaced the builder's `git` function so that it returned altered bytes under the requested id. Altering the primitives blob,
the `export-tokens.py` blob, one byte of a tree entry, or the commit object each exited with `content hashes to …`. The unaltered read was accepted
with nine blobs at the pin. The control scripts were scratch files and are not committed.

**Remaining.** The token cross-check still shares the legacy source and the `ratio` helper. Independent token arithmetic remains deferred, as audit 004
allows. The Creative Director decision on the open Task 002 evidence is unchanged.

## Corrective actions after the independent review

**Applied December 2, 2026, by Claude Code** on top of review commit `6d74f9b`, implementing the
[minimum corrective actions](003-native-link-independent-review.md#minimum-corrective-actions). The review document is unchanged. No
dependencies, fonts, Figma changes or design-contract changes were added. Sections after this one describe the original run, and their
counts and forced-colors coverage are superseded here.

### Corrected behavior

- **Forced colors, outer band only.** `fixture/link.css` now sets `box-shadow: none` on `.io-link:focus-visible` inside
  `@media (forced-colors: active)`. The outline, `LinkText` and underline rules are unchanged. This implements legacy `specs/components/link.md`
  ("forced colors: outer band only") without relying on the engine. Chromium and Firefox already drop author shadows in forced colors. The WebKit
  emulation painted the inner shadow, and it no longer does.
- **Token source revision.** `build-tokens.py` refuses to run unless the legacy checkout is at `8ec83455c018ecb914affea4132c95381e7f85e0` and its
  nine inputs (seven token files and two helpers) are unmodified. `--legacy-rev` overrides the pin. A wrong pin exits 1 with
  `legacy HEAD … != pinned …`. `tokens.resolved.json` now records the revision and input blob ids instead of the absolute checkout path. `tokens.css` is
  byte-identical to the original run (sha256 `c0c098ac…f81ab`). The JSON is now `e2d45aa1…eb9cbe`. Audit 004 showed that this status
  check could be bypassed. It is superseded by the [token provenance correction](#token-provenance-correction-after-the-corrective-verification).

### Validator corrections

| Review finding | Correction in `scripts/validate.mjs` |
| --- | --- |
| Pressed was only tested with the pointer over the link | Additional state: press on the link, then move off it with the button held. Asserts `:active` without `:hover`, the hover token colour, and the underline. Releasing off the link must not navigate. |
| Underline asserted only for default and hover | Computed (label underline, container none) and pixel underline in default, hover, pressed, pressed without hover, focus, wrapped focus, focus with hover, and forced colors single and wrapped. The pixel row must lie inside the label box and cover at least 80% of its width in the label's computed colour. The earlier search reached 2px below the box and accepted the Light focus ring's bottom edge. |
| Weights could not distinguish `initial` from an unresolved `var()` | The literal `--io-context-link-inline-weight: initial` is read from the `tokens.css` the run serves, and in Firefox also through the CSSOM. Chromium and WebKit block CSSOM reads of `file://` stylesheets (`SecurityError`), which is recorded as an observation. A new check sets the paragraph weight to 300, 700 and 900 and requires the label to follow. |
| The shadow regex accepted `inset` | The computed `box-shadow` must equal exactly `<inner rgb> 0px 0px 0px 2px`. That means a single outer shadow. |
| The ring heuristic could not separate PAGE from the equal-coloured inner band and sampled midpoints only | After each focus screenshot, `--io-color-focus-inner` is set to `#FF00FF` on `<html>` and a second screenshot is scanned along the full straight part of every edge, outward from the fragment edge. Each sample must read 2px inner then 2px outer. One anti-aliased pixel is tolerated at each transition. This applies to every facing edge of the single-line link, of every wrapped fragment at 800px, and at 320px. Because the fragment ends are included, each fragment's closed inner band is verified there. |
| Forced colors only in Chromium | A second browser instance per engine runs both modes and the single-line and wrapped links. It checks the media query, `:focus-visible`, label = `LinkText`, the underline (computed and pixel), a computed `2px solid` outline at `2px`, computed `box-shadow: none`, zero diagnostic pixels within 6px of every fragment, a 2px page gap then a 2px outline on every facing edge, and outline-to-page contrast of at least 3:1. |
| No startup or command deadlines, fixed ports and outputs | Startup takes up to 30s, each CDP, BiDi or Playwright command up to 15s, and a run up to 240s (`--deadline`). The watchdog kills browser process trees, removes temporary profiles, records the error, and exits 3. A missing executable or a browser exit during startup fails immediately (exit 2). Ports are dynamic (`0`), and the Chrome `DevToolsActivePort` or Firefox BiDi address is read back. Each run writes to a private staging directory that replaces `--out` at the end. `--fixture` selects a fixture copy. |
| Font observation always passed | Sofia Sans availability, platform fonts and the computed PAGE custom property are now uncounted `observations`. A token-revision check was added. |

Verified harness paths: a missing Chrome or Firefox executable exited 2 within about 1s. Firefox, Chromium and WebKit runs with a 4–9s deadline
exited 3 and wrote an error record. No harness browser process or temporary profile remained afterwards. Three engines ran concurrently into
separate `--out` directories and all passed.

### Forced-colors configuration per engine

None of these is a real Windows Contrast Theme.

| Engine | Configuration | Page | `LinkText` | Outline | Inner shadow |
| --- | --- | --- | --- | --- | --- |
| Chrome 158 | CDP `Emulation.setEmulatedMedia`, `forced-colors: active`. Chromium applies its own forced palette | `#000000` both modes | `#FFFF00` | `#1AEBFF` (forced) | computed `none`, 0 diagnostic px |
| Firefox 161 | Profile pref `browser.display.document_color_use = 2` (colour override "Always"), default browser colours | `#FFFFFF` both modes | `#0000EE` | `#0000EE` (forced) | computed `none`, 0 diagnostic px |
| WebKit 27.2 | Playwright `newContext({ forcedColors: "active" })`. The media query matches but no palette is forced | Author: `#FFFFFF` / `#0E0E10` | `#0000EE` / `#9E9EFF` | Author `context/focus/outer` | computed `none`, 0 diagnostic px |

### Browser results

Final run on December 2, 2026 at 13:40:37Z, with all three engines concurrently on Windows 11, headless, at DPR 1. Node 24.13.0 and Python 3.13.8. The legacy
checkout was clean at `8ec83455` before and after.

| Engine | Counted checks | Engine-default | Screenshots |
| --- | --- | --- | --- |
| Chrome `158.0.8127.36` (CDP) | **146/146** | 0 | 26 |
| Firefox `161.0` (BiDi) | **146/146** | 0 | 26 |
| WebKit `27.2` (Playwright `1.65.1`) | **142/142** | 4 (Tab and Shift+Tab, both modes) | 26 |

Counts are not comparable with the original 76/70/68. The new states, forced colors in every engine and per-state underline checks add checks.
Firefox also counts its CSSOM literal check. New screenshots are `{mode}-pressed-no-hover`, `{mode}-focus-diagnostic`, `{mode}-focus-wrapped-diagnostic`,
`{mode}-reflow-320-focus-wrapped-diagnostic`, and `{mode}-forced-colors-focus[-wrapped]` for every engine. The forced-colors screenshots are
taken with the diagnostic colour set, so any painted inner band would show as magenta.

### Regression checks (negative controls)

`scripts/negative-controls.mjs` copies the fixture to a temporary directory per control, applies one edit, and runs the validator with its own
`--out`. It then requires the targeted checks to fail. The run took 184s, and every control was detected. The result is `evidence/negative-controls.json`.

| Control | Edit | Chrome | Firefox | WebKit |
| --- | --- | --- | --- | --- |
| `baseline` | none | 146/146 pass | 146/146 pass | 142/142 pass |
| `active-rule-removed` | delete `.io-link:active` colour rule | 144/146, detected | 144/146, detected | 140/142, detected |
| `underline-removed-in-states` | no label underline on hover, active, focus (normal colours) | 122/146, detected | 122/146, detected | 118/142, detected |
| `underline-removed-forced-colors` | no label underline in forced colors | 138/146, detected | 138/146, detected | 134/142, detected |
| `inset-shadow` | `inset` inner shadow | 132/146, detected | 132/146, detected | 128/142, detected |
| `inner-band-page-colour` | inner shadow uses `--io-color-bg-default` (same colour on PAGE) | 138/146, detected | 138/146, detected | 134/142, detected |
| `clone-removed` | delete both `box-decoration-break: clone` | 140/146, detected | 140/146, detected | 136/142, detected |
| `page-initial-unresolved` | PAGE `initial` → `var(--io-unresolved-control)` | 145/146, detected | 143/146, detected | 141/142, detected |
| `forced-colors-shadow-kept` | delete the new forced-colors `box-shadow: none` | 146/146, engine drops the shadow | 146/146, engine drops the shadow | 130/142, detected |

In `active-rule-removed` and `page-initial-unresolved`, the pressed-with-hover and weight checks still pass. This shows why the new assertions were
needed. The `inner-band-page-colour` control passes every computed and natural-colour check and fails only the diagnostic checks. Collateral failures
are consequences of the same edit, such as focus with hover and the 320px bands for `inset-shadow`. They are listed per engine in the JSON.

### Remaining limitations

- **Meeting edges.** Where two wrapped fragments meet, the neighbouring ring overlaps the bottom edge of one fragment and the top edge of the
  next. Those scans are recorded and not asserted. Closure is verified at both fragment ends and on the outward top and bottom edges.
- **Pixel tolerance.** One anti-aliased pixel is accepted at each band transition. Firefox's single-line left and bottom edges read `IxOO`, one solid
  inner pixel followed by a blended pixel. Measurements cover DPR 1 only.
- **Forced colors.** All three configurations are emulations or browser overrides. The WebKit emulation forces no palette. Real Windows
  Contrast Themes remain unverified.
- **Still open from the review.** Real Safari with link tabbing enabled, axe-core, NVDA and VoiceOver speech, Sofia Sans rendering, Figma Dark hover and
  focus bindings, the legacy browser floor, and status surfaces are unverified. The token cross-check still shares the legacy source and `ratio`
  helper. WebKit Tab and Shift+Tab remain `engine-default`.

## Brief and sources

- **Brief.** [Task 002](../tasks/002-native-link-pilot.md) records Creative Director approval, and [beta ADR-0001](../../adr/ADR-0001-native-css-and-framework-independent-core.md)
  applies. The brief was not yet in the workspace when this run started. Work began from the matching
  [audit 001 proposed task](001-legacy-architecture-audit.md). When the brief appeared during the run, the work was reconciled against it.
  The Creative Director then approved Playwright WebKit as validation-only tooling, and all three engines ran.
- **Legacy repository.** `E:\Dev Vibe\iodisUI` at `8ec83455c018ecb914affea4132c95381e7f85e0`, read only. Git status was clean
  before and after the run. Sources: `specs/components/link.md` (approved 2026-12-01),
  `specs/components/_shared/interactive-control.md` (S2, S4, S6), ADR-0005, ADR-0010, ADR-0012, ADR-0020, ADR-0036–0038,
  ADR-0041, and `tokens/{primitives,brand.iodis,semantic.light,semantic.dark,density.default,surface.page}.json` plus
  `contrast-report.md`.
- **Figma.** File `O4Zl7Rog77r6MCzweL6z03`, read only through 7 targeted MCP calls. Set `188:119`: metadata (20 variants),
  Light variables, and a 1× screenshot. Docs `189:36`: an overview screenshot. `inline-in-text` `189:668`: metadata, a screenshot of
  the Default panels `189:672`, and Dark variables `189:679`. Captures are in `experiments/001-native-link/evidence/figma/`.

## Implementation

- **Markup.** A native `<a class="io-link" data-appearance="inline" href="#usloviya" target="_self">` contains the
  `<span class="io-link__label">` label inside a sentence. The text comes from the Figma PAGE specimen. The page has
  `lang="bg"` and `data-brand`/`data-density` on `<html>`. A fixture-only `?mode=` parameter sets `data-mode`.
- **CSS** (`fixture/link.css`). It uses only `var(--io-*)` values. The container carries `context/link/default`, `radius/inline`,
  `box-decoration-break: clone`, and a `color`-only transition at `motion/duration/fast` with `motion/easing/standard`. The
  label carries the underline (`from-font`, `auto`, `auto`, `currentColor`) and
  `font-weight: var(--io-context-link-inline-weight, inherit)`, and its descendants use `inherit !important` (ADR-0041).
  Hover appears only under `@media (hover: hover)`, and pressed uses `context/link/hover`. The focus recipe follows ADR-0010:
  outline `stroke/focus/outer` with `context/focus/outer`, offset `stroke/focus/inner`, and box-shadow
  `0 0 0 stroke/focus/inner` with `color/focus/inner`. In forced colors, the CSS sets `LinkText` and leaves the outline.
  Component CSS has no mode, brand, or density selectors.
- **Tokens** (`scripts/build-tokens.py`, not a compiler). It resolves 11 base, 6 × 2 colour, and 4 surface properties for this slice. The
  output uses ADR-0005 blocks, including `prefers-color-scheme` when there is no `data-mode`. Typography and radius use rem,
  strokes use px, motion uses ms and `cubic-bezier()`, and surface roles use exactly one `var()`, except
  `inline-weight: initial` on page (ADR-0041). The script reuses legacy `css_name` (`export-tokens.py`) and `ratio`
  (`semantic-colors.py`). It cross-checked all 8 pairs against `contrast-report.md` and found the same hex values and ratios.
  Two runs produced byte-identical output (`tokens.css` sha256 `c0c098ac…f81ab`).

| Role (page) | Chain | Light | Dark | Figma variable read |
| --- | --- | --- | --- | --- |
| `context/link/default` | `color/text/link/default` → `brand/accent/*/11` | `#482EC7` | `#B1B7FE` | `#482ec7` / `#b1b7fe` ✔ |
| `context/link/hover` | `color/text/link/hover` → `brand/accent/*/12` | `#201A59` | `#E9EBFE` | `#201a59` (Light) ✔ |
| `context/focus/outer` | `color/focus/outer` → `brand/accent/*/9` | `#5A3FF0` | `#7067FE` | `#5a3ff0` (Light) ✔ |
| `color/focus/inner` | `brand/neutral/*/1` | `#FFFFFF` | `#0E0E10` | `#ffffff` (Light) ✔ |
| `context/link/inline-weight` | `font/weight/regular` (Figma 400); CSS `initial` | inherit | inherit | `400` ✔ |
| Body/M, radius, strokes | `font/body/md/*`, `radius/inline`, `stroke/focus/*` | 16/24px, 6px, 2px + 2px | same | 16, 24, 6, 2 ✔ |

## Results

*Original run, superseded by the [corrective-action results](#browser-results).*

| Engine | Driver | Result |
| --- | --- | --- |
| Chrome `158.0.8127.36` | CDP, no dependencies | **76/76** pass |
| Firefox `161.0` | WebDriver BiDi, no dependencies | **70/70** pass |
| WebKit `27.2` (Playwright `1.65.1` build v2388) | Playwright API | **68/68** pass, plus 4 engine-default items (Tab and Shift+Tab, both modes) |

All three engines ran headless on Windows 11 at DPR 1 in Light and Dark. Evidence is in
`experiments/001-native-link/evidence/{chromium,firefox,webkit}/results.json` and PNG screenshots (18 Chromium, 14 Firefox,
14 WebKit). Playwright's WebKit on Windows is a WebKit build, not Safari, even though its user agent reports macOS Safari.

| Criterion | Evidence | Result |
| --- | --- | --- |
| Default, hover, and pressed colours | Computed label colour matches the token in all three engines and both modes. Pressed does not move the link. | Pass |
| Inherited weight | The Body/M link is 400 and the Body/M Strong link is 600, matching each paragraph (ADR-0041 fallback). | Pass |
| Underline | Computed on `label` only. Pixel check under the label: 98–99% row coverage in link colour. It stays on hover. | Pass |
| Two 2px focus bands, single line and wrapped (2 fragments), 800px and 320px | Computed outline `2px solid` at offset `2px` plus a `0 0 0 2px` inner shadow and 6px radius. Pixel scans on each outward side found a **2px** outer band starting 2–3px from the fragment edge (subpixel). Chromium joins the outline across fragments. Firefox and WebKit draw separate bands. The spec accepts both. WebKit applies only `-webkit-box-decoration-break: clone` and leaves the unprefixed property empty, which confirms the spec's rule to write both. | Pass |
| Focus while hovered | The ring stays and the colour becomes `context/link/hover` (S2). | Pass |
| Contrast | Text 8.43:1 (Light) and 10.17:1 (Dark); hover 15.52:1 and 16.33:1. Sampled outer-band pixel against inner and page: 6.17:1 and 4.65:1. | Pass (≥ 4.5, ≥ 3) |
| Non-color identification | The underline is present in every state. Link-to-text contrast is 2.32:1 (Light) and 1.61:1 (Dark), so colour alone would not identify the link. The underline is the cue, as designed. | Pass (by underline) |
| Keyboard | Chromium and Firefox: Tab reaches the link with `:focus-visible`, Shift+Tab goes back, Enter moves to `#usloviya`, and Space scrolls without following. WebKit: Enter follows and Space scrolls after scripted focus, which matches `:focus-visible` and draws the ring. | Pass |
| Keyboard, WebKit Tab order | Tab and Shift+Tab skip the links and leave focus on `BODY`. Alt+Tab, Meta+Tab and Ctrl+Tab do the same. WebKit's `tabsToLinks` preference is off by default, as in Safari, where users enable links with Option+Tab or a setting, and Playwright does not expose it. A native `<a href>` cannot change this without `tabindex`, which would change the approved contract. | Engine default, recorded and not counted |
| Accessible name | Chromium AX tree: role `link`, focusable, name = visible text. Firefox: the BiDi accessibility locator (role `link`, visible text) matches each link. WebKit: Playwright `getByRole("link", { name })` matches each link. This uses Playwright's injected ARIA computation, not the WebKit AX tree. | Pass |
| Focus visible and unobscured | The focused link is in the viewport and `elementFromPoint` at its centre returns the link. | Pass |
| Reflow at 320 CSS px | `scrollWidth` = `clientWidth` = 320 and the wrapped focus bands still pass. | Pass |
| Forced colors | Chromium emulation: `LinkText` (rgb 255,255,0), the outline stays `2px solid` in a system colour, the inner shadow is removed, and the underline stays. | Pass (emulated) |
| Target size | The link sits in a sentence. The WCAG 2.5.8 inline exception applies (ADR-0036). | By construction |
| Visual comparison with Figma | Colours, weights, underline, 2+2px ring, and 6px radius match the set and the `189:672` specimen. The Body/M paragraph breaks at the same word as Figma at 480px. Glyph-level parity is **not** comparable (see font). | Partial |

## Limitations and disclosures

- **Font fallback.** Sofia Sans is not installed and has no `@font-face`, since webfont loading is P6 under ADR-0020.
  `CSS.getPlatformFontsForNode` reports **Segoe UI** for the label and paragraph. A width probe found Sofia Sans unavailable in all three
  engines. WebKit's fallback renders as a different sans face, and the strong paragraph wraps at a different word. The computed family is the token stack `"Sofia Sans", system-ui, sans-serif`. Glyph shapes, Bulgarian
  localized forms, metrics, and underline position therefore differ from Figma.
- **WebKit tooling.** The Creative Director approved Playwright WebKit on December 2, 2026. Playwright `1.65.1` is pinned exactly in
  `experiments/001-native-link/tooling/package.json` with its lockfile. `node_modules` is git-ignored. I skipped `1.65.2` because it was
  published one day earlier. Only the WebKit browser was downloaded, to the shared Playwright cache
  (`%LOCALAPPDATA%\ms-playwright\webkit-2388`, 62 MiB). It is not a production dependency.
- **WebKit keyboard.** The brief's Tab and Shift+Tab criterion is met in Chromium and Firefox. In WebKit, it depends on the user's
  link-tabbing setting and is unverified with that setting enabled. Real Safari on macOS was not available.
- **Not run.** axe-core (not installed), NVDA/VoiceOver speech, real Windows Contrast Themes (emulation only), compact density,
  status surfaces, `newTab`, `standalone`, and the spec's development-error checks (decisions 8 and 9) are out of scope or need tooling.
- **Inner band.** On PAGE, `color/focus/inner` equals `color/bg/default` in both modes, so pixels cannot separate the inner band
  from the page. Computed `box-shadow` and the outer band offset are the evidence.
- **Harness adjustments.** Firefox needs a new foreground tab and `focusmanager.testmode`, because otherwise `:focus` never matches in
  headless mode. The first Chromium run failed the Enter check because of the test's expectation. The destination is at the page end,
  so it cannot reach the viewport top. The assertion now requires the destination to be in view, with the hash set and the page scrolled.
- **Legacy side effect.** The first builder run loaded legacy helpers through `importlib`, which wrote
  `export-tokens`/`semantic-colors` `.pyc` files into the legacy repository's git-ignored `scripts/__pycache__/`. The builder now
  sets `sys.dont_write_bytecode`. Git status in the legacy repository is clean.

## Workflow metrics

- Wall time from first read through the final validation run: 800 s, about 13 minutes on the shell clock. Each validator run takes about 12 s.
- Figma MCP calls: 7 (2 `get_metadata`, 2 `get_variable_defs`, 3 `get_screenshot`). No writes. `get_design_context` was not used,
  because variables, metadata, and screenshots covered the slice.
- Context at report time: about 212k tokens in the session window, with 136k in messages. Plan usage: 12% of the 5-hour window.
  The app exposes no exact per-task token count.
- WebKit follow-up after approval: install about 2 s (npm) plus the 62 MiB browser download, two probes, and an 11.6 s WebKit run. No further MCP calls.

## Finalization and handoff

**Final verification run** (December 2, 2026, 14:51–14:58 EET) on the uncommitted implementation, with no source changes:

- The legacy checkout was clean at `8ec83455c018ecb914affea4132c95381e7f85e0` before and after. `build-tokens.py` reproduced
  `fixture/tokens.css` (`c0c098ac…f81ab`) and `evidence/tokens.resolved.json` (`968d38bc…8ed351a`) byte for byte, and all 8
  contrast pairs met their minimums. The run wrote no new `.pyc` files to the legacy repository.
- Chrome `158.0.8127.36` passed **76/76**, Firefox `161.0` passed **70/70**, and WebKit `27.2` (Playwright `1.65.1`) passed **68/68** with 4
  engine-default items. Every validator exited 0. The committed `results.json` files and screenshots come from this run
  (`startedAt` 12:51:58Z, 12:57:32Z, and 12:57:49Z).
- The first Firefox attempt hung after the BiDi connection, before navigation and screenshots. It wrote no evidence, and the
  process was stopped after more than 5 minutes. An immediate retry passed in 13 s. The validator has no per-command timeout,
  so wrap it in an external `timeout` when it runs unattended.

**Acceptance criteria from [task 002](../tasks/002-native-link-pilot.md)**

| Criterion | Chromium | Firefox | WebKit | Status |
| --- | --- | --- | --- | --- |
| Default, hover, pressed colours. Pressed matches hover without movement | Pass L/D | Pass L/D | Pass L/D | Met |
| Underline on the label in every state | Pass L/D | Pass L/D | Pass L/D | Met |
| Fast colour transition (`color 120ms cubic-bezier(0.2, 0, 0, 1)`, computed) | Pass L/D | Pass L/D | Pass L/D | Met |
| Visual comparison with the PAGE specimens `189:672` and set `188:119` | Tokens and geometry match | Same | Same | **Partial**: font fallback, not pixel-diffed |
| Regular and strong weight inheritance (ADR-0041 `initial` and `inherit`) | Pass L/D | Pass L/D | Pass L/D | Met |
| Two 2px bands on wrapped text, normal colours | Pass L/D | Pass L/D | Pass L/D | Met |
| Visible outline in forced colors | Pass (emulated) | Not run | Not run | **Partial**: Chromium emulation only |
| Keyboard focus visible and unobscured | Pass L/D | Pass L/D | Pass L/D | Met |
| Tab and Shift+Tab reach the link | Pass L/D | Pass L/D | Engine default | **Partial**: WebKit `tabsToLinks` is off |
| Enter follows `#usloviya`; Space scrolls | Pass L/D | Pass L/D | Pass L/D (after scripted focus) | Met |
| Accessible name = visible label | Pass (AX tree) | Pass (BiDi locator) | Pass (Playwright ARIA) | Met (no screen reader) |
| Contrast ≥ 4.5:1 text, ≥ 3:1 outer band | Pass | Pass | Pass | Met |
| Non-colour identification, 320px reflow, inline target-size exception | Pass L/D | Pass L/D | Pass L/D | Met |

**Handoff evidence**

| Item | Location |
| --- | --- |
| Browser versions, per-engine and per-mode check results | `experiments/001-native-link/evidence/{chromium,firefox,webkit}/results.json` |
| Token sources, chains, and computed values | `experiments/001-native-link/evidence/tokens.resolved.json`, `fixture/tokens.css`, and the token table above |
| Default, hover, pressed, focus, focus with hover, and wrapped focus | `evidence/<engine>/{light,dark}-*.png` |
| Forced colors (single and wrapped) | `evidence/chromium/{light,dark}-forced-colors-focus*.png` |
| Reflow at 320 CSS px | `evidence/<engine>/{light,dark}-reflow-320-focus-wrapped.png` |
| Figma reference captures | `evidence/figma/` (`188:119`, `189:36`, `189:672`) |

**Deviations from the brief and the references**

1. Glyphs differ from Figma because Sofia Sans falls back to Segoe UI (Chromium, Firefox) or another sans face (WebKit). The
   strong paragraph wraps at a different word in WebKit.
2. Chromium joins the outline across wrapped fragments, while Firefox and WebKit draw a separate ring for each fragment. The spec accepts both.
3. WebKit does not reach links with Tab by default. The fixture keeps the native `<a href>` contract and adds no `tabindex`.
4. Work began from the audit 001 proposal before the brief was in the workspace. It was later reconciled with the brief, and no scope was added.
5. Playwright `1.65.1` was added as validation-only tooling with Creative Director approval.

**Unverified checks**: Sofia Sans rendering, pixel diff with Figma, Figma Dark variables for hover and focus (the run read Figma Light variables and Dark `context/link/default` only; DTCG and `contrast-report.md` cover the rest), forced colors in Firefox and WebKit, real Windows Contrast Themes, real Safari, WebKit Tab order with link tabbing on, axe-core, and NVDA or VoiceOver speech.

**Housekeeping**: The `.pyc` files from the first builder run remain in the legacy repository's git-ignored
`scripts/__pycache__/`, dated 14:02. They were left in place because the legacy checkout is read only, and its tracked state is clean.

## Findings for review

1. Native HTML and CSS reproduce the approved inline Link contract on PAGE without framework code. ADR-0041's `initial`
   fallback and ADR-0010's ring recipe behave as specified in Chromium, Firefox, and WebKit.
2. Legacy validation can be reused directly. `css_name`, `ratio`, and the committed contrast report served as independent oracles.
3. WebKit confirms two spec details: the `-webkit-box-decoration-break` prefix is required, and a native link's Tab reachability
   depends on the user's setting. Production keyboard tests should account for both.
4. The remaining evidence gaps are Sofia Sans loading (P6), axe, real Safari, real forced colors, and screen-reader checks.

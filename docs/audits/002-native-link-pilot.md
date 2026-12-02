# 002 — Native Link pilot: implementation report

**Executed and finalized December 2, 2026, by Claude Code.** Handed off for independent Codex review. It is not accepted. The fixture is disposable and lives in
[`experiments/001-native-link/`](../../experiments/001-native-link/README.md).

## Brief and sources

- **Brief.** [Task 002](../tasks/002-native-link-pilot.md) records Creative Director approval, and [beta ADR-0001](../adr/ADR-0001-native-css-and-framework-independent-core.md)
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

# Audit 032 — Reusable Link delivery (Figma → Code → AI → Working UI)

- **Date** December 7, 2026
- **Owner** Claude Code. Delivery evidence. This is not an independent review.
- **Mandate** The Reusable Link delivery task, authorized by the Creative Director on December 7, 2026. Brief: [roadmap §3](../ROADMAP.md#3-immediate-priority--one-deliverable), accepted as the task brief.
- **Base** `6d97f8fe5b02feb082aa17506667d3edc0402772` on `master` (checkpoint 1, accepted). Implementation `7c8cc86`; interim checkpoint `68a5dd7`, pushed so a fresh agent could see the delivery (§4).
- **Status** Delivered, awaiting one independent Codex review and Creative Director acceptance.
- **Reused** The accepted native Link pilot CSS (experiments/001-native-link, Phase 0C), its validator, the canonical `src/tokens/tokens.css`, the validation-only Playwright `1.65.1` pin in `experiments/001-native-link/tooling`, and the Audit 020 Figma mapping. No new dependency, token change, Figma write or global harness.

## 1. Verdict

Link is delivered as a reusable inline component in `src/`, used by a working PAGE terms-of-use example, documented in a root `DESIGN.md` mapped to verified Figma Beta instances, and reused by a fresh agent from a one-sentence instruction (§4). In Light and Dark, the code matches the Figma Beta link, hover, pressed and two-band focus colours and the focus geometry. Tab and Enter navigate to the intended page in the same tab. The typeface was not compared: Sofia Sans is not installed on the test machine (§5).

## 2. Deliverables

| Path | Role |
|---|---|
| [`src/components/link.css`](../../src/components/link.css) | Inline Link, same tab. The pilot `link.css`, unchanged in its rules, with a reusable header. Consumes only `--io-*` properties from `src/tokens/tokens.css` |
| [`examples/page-terms/`](../../examples/page-terms/) | `index.html` (Figma PAGE specimens `189:676` and `189:677`: Body/M and Body/M Strong paragraphs, each with a terms-of-use link), `terms.html` (the destination), `page.css` (page only), `check.mjs`, `evidence/` |
| [`DESIGN.md`](../../DESIGN.md) | Setup, rules for agents, Link usage, states, exclusions, Figma mapping to Beta instances `189:61`–`189:70` (Light) and `189:207`–`189:216` (Dark) |

The experiment and its evidence are preserved unchanged.

## 3. Verification

**Run it.** Open `examples/page-terms/index.html?mode=light` or `?mode=dark` in a browser (no server, no build). From the repository root, after `npm ci --prefix experiments/001-native-link/tooling` once:

```powershell
node examples/page-terms/check.mjs
```

**Example check** (`check.mjs`, Playwright `1.65.1` managed builds, file URLs, viewport 640×200 at 1×): Chromium 159.0.8154.6 30/30, Firefox 159.0 30/30, WebKit 27.2 28/28 plus 2 engine defaults. Per mode:

- Default, hover and pressed colours equal the Figma Beta values bound on the PAGE Default panels (`context/link/default`, `context/link/hover`; Audit 020 §3, and `get_variable_defs` on `189:70` on this date): Light `#482ec7` / `#201a59`, Dark `#b1b7fe` / `#e9ebfe`.
- Typography and contextual inheritance: the label inherits Body/M 16px/24px and, on PAGE, the paragraph weight (400 in Body/M, 600 in Body/M Strong, ADR-0041); the label is underlined; `font-family` declares Sofia Sans first.
- Focus: Tab reaches the link with `:focus-visible`; outer band `context/focus/outer` (Light `#5a3ff0`, Dark `#7067fe`) 2px solid at a 2px offset, inner band `color/focus/inner` (`#ffffff`, `#0e0e10`) 2px, matching `stroke/focus/total` 4 and `stroke/focus/inner` 2; no ring at rest; the colour stays default while focused.
- Enter navigates to `terms.html` in the same tab.
- WebKit does not Tab to links by default (`tabsToLinks` off, as in Safari): recorded as an engine default; the link is then focused by script.

**Visual comparison.** [Light](../../examples/page-terms/evidence/comparison-light.png) and [Dark](../../examples/page-terms/evidence/comparison-dark.png) place the Figma Beta row `inline · none · false` (`189:57`, `189:203`, captured read-only on this date) above the Chromium rendering of the example link in the same four states. Colours, underline, state order and the rounded two-band focus ring agree. The face differs (§5), so glyph shapes and widths are not comparable. The label differs by design: the Figma panel says “Всички проекти”, the example “условията за ползване” from the PAGE specimen.

**Regression on the accepted pilot validator.** `experiments/001-native-link/scripts/validate.mjs --fixture` on the pilot page with `src/components/link.css` and the canonical `src/tokens/tokens.css` substituted: Chrome 158.0.8127.108 146/146, Firefox 161.0.1 146/146, WebKit 27.2 142/142 plus 4 engine defaults. This covers wrapped-link focus geometry, forced colours (emulated), reflow at 320px and the pressed-without-hover precedence. One Firefox run ended with a harness startup error (exit 2); the unmodified pilot fixture then passed, and a rerun of the substituted fixture passed. Output was written outside the repository; the committed pilot evidence is unchanged.

## 4. AI reuse demonstration

**Setup.** A fresh Claude Code subagent, with no conversation context, in its own Git worktree of the pushed `master`, received only: “Add another terms-of-use link to the existing PAGE example.” It had the repository as committed, `AGENTS.md` through `CLAUDE.md`, and no component spec. Pushing to `origin` was blocked by a temporary local `pushurl` for the duration, then restored.

**Run 1, invalid.** The worktree was created from `origin/master` (`6d97f8f`), before the delivery was pushed. The agent found no example, `DESIGN.md` or `src/` component, declined to edit the archived pilot fixture (it would change the pilot's evidence and copy undocumented styles), and changed nothing. This tested the wrong revision; it is recorded, not counted.

**Run 2, at `68a5dd7`: passed.**

- **Discovery.** Project state → roadmap §3 → `DESIGN.md`, which gave it the markup and the rules (reuse, no new or inline styles, descriptive label).
- **Change.** One file, three added lines: a new Body/M paragraph in `examples/page-terms/index.html` with `a.io-link` / `span.io-link__label` to `terms.html`, labelled “условията за ползване”, with a comment that it is not a Figma specimen. No CSS, token, Figma or other file changed. Patch: [`evidence/ai-reuse-demo.patch`](../../examples/page-terms/evidence/ai-reuse-demo.patch).
- **Independent check (owner).** In Chromium, Firefox and WebKit, Light and Dark: the new link's computed colour, underline, typography, weight, family and focus bands at rest and on focus are identical to `#link-terms`; it has no `style` or `target`; Tab reaches it on the third press (WebKit: engine default, focused by script); `:focus-visible` matches; Enter opens `terms.html` in the same tab. The agent also verified it with a throwaway script and did not rewrite the committed evidence.
- **Not merged.** The patch is kept as evidence and the example stays at its baseline, so the demonstration can be repeated from the same starting point.

**Caveat.** The roadmap itself names this prompt, so the agent knew a demonstration was planned. It still had to find, read and follow `DESIGN.md` without a supplied spec, which is the outcome under test. One run is a demonstration, not a reliability measure.

## 5. Limitations and preserved obligations

- **Typeface.** Sofia Sans is not installed on the test machine, so all renderings use a fallback face. The check asserts the declared family only. The Phase 0C Sofia Sans rendering obligation stays open.
- **Figma.** Read-only. A styled text range is not a component instance: mapping uses the verified Beta instances, and the Body/M Strong specimen `189:677` is not one. Code Connect, publication and cross-file library reuse are not claimed.
- **Accessibility.** No WCAG conformance and no production readiness are claimed. Not covered: real Safari with link tabbing enabled, screen readers and other assistive technology, real Windows Contrast Themes (forced colours are emulated), and the full PAGE visual comparison with Sofia Sans. These Phase 0C obligations remain open.
- **Scope.** Inline, same-tab Link only. Standalone, icon and new-tab variants, other surfaces than PAGE in an example, and any other component are not delivered.

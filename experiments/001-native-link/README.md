# Experiment 001 — native inline Link (disposable)

Same-tab inline Link in a PAGE paragraph: iodis brand, Default density, Light and Dark. Semantic HTML, native CSS, and
custom properties derived from the legacy DTCG snapshots. No framework, no dependencies, no install step. This folder
is disposable and is not a production structure. Report: [docs/audits/002-native-link-pilot.md](../../docs/archive/audits/002-native-link-pilot.md).

## Layout

| Path | Role |
| --- | --- |
| `fixture/index.html` | Fixture page: Body/M and Body/M Strong paragraphs (Figma `189:676`, `189:677` text), a wrapped link, a same-document destination |
| `fixture/link.css` | Link component CSS (container `a.io-link`, `label` span) |
| `fixture/tokens.css` | **Generated** custom properties. Do not edit |
| `fixture/page.css` | Fixture page only (PAGE host, Body/M text) |
| `scripts/build-tokens.py` | Requires the legacy checkout at the pinned revision `8ec83455`, reads its nine inputs from the pinned Git objects (hash-checked, never from the working tree or index), resolves a fixed token list, and writes `tokens.css` and `evidence/tokens.resolved.json` (revision and blob ids, no local path) |
| `scripts/validate.mjs` | Browser checks: Chrome over CDP, Firefox over WebDriver BiDi, WebKit through Playwright. Normal colours, then forced colours in a second browser instance |
| `scripts/negative-controls.mjs` | Applies targeted regressions to temporary fixture copies and confirms that the corresponding checks fail |
| `tooling/package.json` | Validation-only Playwright `1.65.1`, pinned exactly with its lockfile (approved 2026-12-02). `node_modules` is git-ignored |
| `evidence/` | Figma captures, resolved tokens, per-engine `results.json` and screenshots, `negative-controls.json` |

## Reproduce

Requirements: Python 3.13, Node 22+ (24.13 used), Google Chrome, and Mozilla Firefox at their default Windows paths,
plus the legacy checkout at `E:\Dev Vibe\iodisUI` (read only). Run the commands from the workspace root.

```powershell
python -I experiments/001-native-link/scripts/build-tokens.py "E:/Dev Vibe/iodisUI"
```

```powershell
node experiments/001-native-link/scripts/validate.mjs chromium
```

```powershell
node experiments/001-native-link/scripts/validate.mjs firefox
```

WebKit needs the approved tooling first: one `npm ci` and the WebKit browser download, about 62 MiB.

```powershell
npm ci --prefix experiments/001-native-link/tooling
```

```powershell
npx --prefix experiments/001-native-link/tooling playwright install webkit
```

```powershell
node experiments/001-native-link/scripts/validate.mjs webkit
```

Negative controls (about 3 minutes, all three engines in parallel; writes `evidence/negative-controls.json`):

```powershell
node experiments/001-native-link/scripts/negative-controls.mjs
```

Each validator exits 0 only when every counted check passes, 1 when a check fails, 2 on a harness error, and 3 when the run deadline expires. Checks marked `engine-default` and `observations` do not count. Pass `--chrome <exe>` or `--firefox <exe>` for other browser paths, `--out <dir>` for a separate output directory, and `--fixture <dir>` to test a fixture copy.
To view the fixture by hand, open `fixture/index.html` and add `?mode=light` or `?mode=dark`. Without the parameter, the
mode follows `prefers-color-scheme`.

## Harness notes

- Firefox runs headless in a throwaway profile with `focusmanager.testmode`, and the checks run in a new foreground tab.
  The initial `about:blank` tab of a headless window never receives document focus, so `:focus-visible` cannot match
  there. These settings affect only the harness.
- Forced colors run in a second browser instance per engine, in both modes, for the single-line and wrapped link. None of these is a
  real Windows Contrast Theme.
  - Chromium: CDP `Emulation.setEmulatedMedia` with `forced-colors: active`. Chromium applies its own forced palette (black page, LinkText `#FFFF00`).
  - Firefox: profile pref `browser.display.document_color_use = 2` (colour override "Always"), which makes `(forced-colors: active)` match and
    forces the default browser colours (white page, LinkText `#0000EE`).
  - WebKit: Playwright `newContext({ forcedColors: "active" })`. The media query matches and system colours resolve, but WebKit forces no palette:
    page and outline keep their author colours, so only the fixture's own forced-colors CSS is exercised.
- Wrapped and single-line focus geometry is measured with a diagnostic inner colour (`#FF00FF` set on `<html>` at runtime), because on PAGE
  the real inner band has the page colour. Scans cover the whole straight part of every edge, not only midpoints.
- Deadlines: 30 s for browser startup, 15 s per protocol command, 240 s for the whole run (`--deadline`). The watchdog kills every browser
  process tree and removes temporary profiles. Ports are chosen by the browsers (port 0), and each run writes to a private staging directory
  that replaces `--out` at the end, so runs with different `--out` can proceed concurrently.
- WebKit's `tabsToLinks` preference is off by default, as in Safari, and Playwright does not expose it. In WebKit, the validator
  focuses links by script, which still matches `:focus-visible`. It records Tab and Shift+Tab as `engine-default`, not as pass or fail.

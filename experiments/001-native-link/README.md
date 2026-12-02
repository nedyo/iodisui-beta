# Experiment 001 — native inline Link (disposable)

Same-tab inline Link in a PAGE paragraph: iodis brand, Default density, Light and Dark. Semantic HTML, native CSS, and
custom properties derived from the legacy DTCG snapshots. No framework, no dependencies, no install step. This folder
is disposable and is not a production structure. Report: [docs/audits/002-native-link-pilot.md](../../docs/audits/002-native-link-pilot.md).

## Layout

| Path | Role |
| --- | --- |
| `fixture/index.html` | Fixture page: Body/M and Body/M Strong paragraphs (Figma `189:676`, `189:677` text), a wrapped link, a same-document destination |
| `fixture/link.css` | Link component CSS (container `a.io-link`, `label` span) |
| `fixture/tokens.css` | **Generated** custom properties. Do not edit |
| `fixture/page.css` | Fixture page only (PAGE host, Body/M text) |
| `scripts/build-tokens.py` | Resolves a fixed token list from the legacy snapshots and writes `tokens.css` and `evidence/tokens.resolved.json` |
| `scripts/validate.mjs` | Browser checks: Chrome over CDP, Firefox over WebDriver BiDi, WebKit through Playwright |
| `tooling/package.json` | Validation-only Playwright `1.65.1`, pinned exactly with its lockfile (approved 2026-12-02). `node_modules` is git-ignored |
| `evidence/` | Figma captures, resolved tokens, per-engine `results.json` and screenshots |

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

Each validator exits 0 only when every counted check passes. Checks marked `engine-default` do not count. Pass `--chrome <exe>` or `--firefox <exe>` for other browser paths.
To view the fixture by hand, open `fixture/index.html` and add `?mode=light` or `?mode=dark`. Without the parameter, the
mode follows `prefers-color-scheme`.

## Harness notes

- Firefox runs headless in a throwaway profile with `focusmanager.testmode`, and the checks run in a new foreground tab.
  The initial `about:blank` tab of a headless window never receives document focus, so `:focus-visible` cannot match
  there. These settings affect only the harness.
- Forced colors are emulated in Chromium only (`Emulation.setEmulatedMedia`). This is not Windows Contrast Themes.
- WebKit's `tabsToLinks` preference is off by default, as in Safari, and Playwright does not expose it. In WebKit, the validator
  focuses links by script, which still matches `:focus-visible`. It records Tab and Shift+Tab as `engine-default`, not as pass or fail.

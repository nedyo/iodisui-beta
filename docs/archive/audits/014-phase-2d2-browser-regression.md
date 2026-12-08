# Audit 014 — Phase 2D.2 browser regression validation

- **Date** December 3, 2026
- **Beta base revision** `0955d6de3e7f6d5abfc6c244920b8e135d98bb6d` (`master`, equal to `origin/master` after `git fetch`)
- **Artifact under test** The tracked `src/tokens/tokens.css`, SHA-256 `29db26a7e443045d0695ce7a4486043e823d2736a22d5136f4767d162f29af1a` (Git blob `d5c9605a`), the Audit 011 and 012 bytes. `npm run check` confirmed it equals a fresh build.
- **Expectations** The Phase 2D.1 independent resolver, reused through a new export (`tooling/tokens/independent/export.py`). Provenance passes 20/20 offline before any input is read.
- **Engines** Chrome `158.0.8127.36` over CDP, Firefox `161.0` over WebDriver BiDi and WebKit `27.2` from Playwright `1.65.1` (build `webkit-2388`), all headless on Windows 11 with Node `24.13.0` and Python `3.13.8`.
- **Scope** Subtask 2D.2 as specified by the Creative Director: browser regression validation of `tokens.css` in Chromium, Firefox and WebKit. The compiler, its rules, the canonical inputs, the generated artifacts, Style Dictionary and its lockfile, the 2D.1 resolver and verifier, the experiments, audits 000 to 013, the legacy repository and Figma are unchanged. The ADR-0013 PostCSS `@custom-media` development and production checks were not part of the 2D.2 specification and remain open.
- **Status** Phase 2D is not complete. Work stops before 2D.3. Phases 2B, 2C and 2D.1 still await independent review.

**Verdict.** All three engines compute the tracked `tokens.css` exactly as the independent resolver expects: 5,840,726 of 5,840,726 browser checks pass, with the rules in source order and reversed. This covers every root context, surface tree, shadow level and viewport boundary in the specification, with one gap. WebKit has no way to emulate a 32px default font size, so its 32px contexts are reported as not covered rather than passed. Twenty-one regressions and one harness self-control, run in every applicable engine, each fail in exactly the expected check groups. The run is 64 engine runs: 63 detected and one expected non-detection in WebKit, which follows from the 32px gap.

## What was built

| File | Role | Lines |
| --- | --- | --- |
| `tooling/tokens/independent/export.py` | Runs provenance, then prints the resolver's names, owners, types, values and surfaces with the 2D.1 contexts and the added browser contexts. Every fallback, range and nearest surface is decided here, in Python. | 121 |
| `tooling/tokens/browser/regression.mjs` | CLI. Serves the CSS under test and its reversed-rule variant over loopback HTTP, drives each engine and compares. Writes a grouped report. | 353 |
| `tooling/tokens/browser/drivers.mjs` | Bounded drivers. Chrome uses CDP and Firefox uses WebDriver BiDi, with no dependency. WebKit uses Playwright. Each has startup, command and run deadlines and kills its process tree. | 162 |
| `tooling/tokens/browser/probe.js`, `page.html` | The in-page probe reads what the engine computes and decides nothing. The plain-HTML page links `tokens.css` directly. | 148, 16 |
| `tooling/tokens/browser/negative-controls.mjs` | 22 controls with an exact expected failing-group set and a pattern every recorded failure must match | 164 |
| `tooling/tokens/browser/package.json`, `package-lock.json` | Validation-only `playwright` `1.65.1`, the exact pin and lockfile integrity approved in Phase 0C | — |
| `tooling/tokens/tests/browser.test.mjs` | Five fast tests without a browser: export shape, controls apply to the tracked CSS, serialization helpers, an independence guard and the Playwright pin | 88 |
| `tooling/tokens/package.json` | `browsers:install`, `browsers` and `browsers:controls` scripts. Style Dictionary and its lockfile are unchanged (`88f6e00c…`). | +3 |

**Independence.** The harness gets every expectation from `export.py`, which imports only `resolver.py` and the 2D.1 context lists in `verify.py`. A test fails if any browser file or `export.py` mentions `compile.mjs`, `rules.mjs`, `validate.mjs`, Style Dictionary or `properties.json` outside comments. It also fails if `regression.mjs` imports anything but Node built-ins and its drivers. Rule owners are classified from the resolver's owner table, not from the inventory artifact.

## Method

Each engine loads `page.html`, which links the CSS with `<link rel="stylesheet">`. The CSS is served twice: as tracked, and with its 19 top-level rules reversed. Within one engine, every context is measured in both variants.

- **Values.** The comparison takes two independent readings of each expected property:
  - **Raw.** The engine's computed custom property must equal the expected string under the approved narrow equivalence (hex case, quote style and whitespace). Units, numbers and four-decimal alphas must match exactly. An empty value counts as the guaranteed-invalid value.
  - **Typed.** A probe element uses the property through `var()` in a property of its type, for example `color`, `box-shadow`, `margin-left`, `transition-duration` or `font-weight`. Its computed value must equal that of a probe holding the expected literal, and the literal must be accepted. Each engine is compared with its own serialization, so legitimate differences such as `0.12s` for `120ms` or 8-bit alpha are neutral. A wrong value still fails.
- **Exclusivity.** The probe flattens the engine's own CSSOM. It tests each rule with `matchMedia` on the engine's media text and `matches` on its selector text. Exactly one colour, density, viewport, base, fallback and root surface rule must match. This is asserted separately from values, so a redundant rule that the cascade hides still fails.
- **Shadows.** For `raised`, `floating` and `overlay` the check needs two layers in order and the exact `px` geometry and `rgb` values. The alpha must match to four decimals in the custom property and within one 8-bit step in the computed `box-shadow`, where Chromium serializes `0.0588` as `0.06`.
- **Order.** The raw values, typed values, `color-scheme` and matched rule kinds of every root context and surface state must be identical in the two variants.
- **Environment (precondition).** Before a context is evaluated, the probe waits two frames. It then checks that `matchMedia((width: Npx))`, `innerWidth` and a computed `100vw` equal the width. Media-query `em` must equal the emulated default font, and `medium` and the root font size must equal it too. The colour-scheme preference must match. A context whose environment fails is not evaluated and fails the `environment` group.

| Group | What it covers |
| --- | --- |
| `load` | The sheet loads in every page. Its CSSOM holds 19 style rules, as many as the source has top-level blocks, so no rule is dropped by the engine. |
| `blocks` | Each rule holds exactly one owner's complete set as parsed by the engine. Only colour rules add `color-scheme`. Kinds: 1 base, 1 fallback, 2 density, 6 viewport, 5 surface. The fallback declares iodis Light. |
| `surface-rules` | Each surface rule matches exactly one of the five surfaces and not an unknown value. It declares the expected `var()` per role and the literal `initial` for the page inline weight. |
| `fallback` | The plain `:root` fallback, alone in a separate document, computes iodis Light and `color-scheme: light` |
| `environment` | The precondition above |
| `exclusivity` | Six rule kinds in every root context |
| `values` | Every theme and viewport property, raw and typed, and `color-scheme` in every root context |
| `shadows` | The three composite levels in every root context |
| `surfaces` | All 21 roles, raw and typed, on `<html>` and on the leaf of each of the 28 ADR-0038 trees, in every state at 1280px and a 16px default font. Each leaf also has a weight probe: page roles resolve to the guaranteed-invalid value, so `var(--io-context-link-inline-weight, inherit)` inherits the parent's 500, and a status gives 600. The trees are siblings, with the plain tree last. |
| `author-font` | With `html { font-size: 32px }` at 639, 640, 1279 and 1280px, exactly one viewport rule still matches and the values are those of the 16px default. Media queries use the initial font size. |
| `plain` | Values from the markup attributes (iodis, dark, compact) at 1280px, read over HTTP before the probe changes anything, and from a `file://` page with no script |
| `order` | Reversed-rule identity |

**Contexts.** The contexts come from the 2D.1 matrix: brand {iodis, missing, `acme`} × mode {light, dark, missing, `sepia`} × system {light, dark} × density {compact, default, missing, `cozy`}, 96 states. At 1280px and a 16px default font, 324 further states add the values `""`, `IODIS`, `DARK`, `Light` and `COMPACT`, which the resolver maps like any other invalid value. Widths at a 16px default font are the 2D.1 values: 320, 639, 640, 767, 768, 1023, 1024, 1279, 1280, 1535, 1536 and 1920. At a 32px default font they are 640, 1279, 1280, 1535, 1536, 2047, 2048, 2559, 2560, 3071, 3072 and 3840. Each list covers all six ranges and both sides of every boundary. The 28 surface trees are those of 2D.1.

**Emulation.**
- **Chromium.** `Emulation.setEmulatedMedia` sets the colour-scheme preference, `Page.setFontSizes` the standard font size and `Emulation.setDeviceMetricsOverride` the width.
- **Firefox.** Profile prefs set `layout.css.prefers-color-scheme.content-override` and `font.size.variable.<group>` for all 29 language groups, with one process for each scheme and font size. `browsingContext.setViewport` sets the width.
- **WebKit.** Playwright's `emulateMedia` sets the colour-scheme preference and `setViewportSize` the width.

## Results

`npm run browsers --prefix tooling/tokens` completed in 60 s:

| Group | Chromium | Firefox | WebKit |
| --- | --- | --- | --- |
| plain | 555/555 | 555/555 | 555/555 |
| load | 10/10 | 10/10 | 6/6 |
| blocks | 274/274 | 274/274 | 274/274 |
| surface-rules | 220/220 | 220/220 | 220/220 |
| fallback | 99/99 | 99/99 | 99/99 |
| environment | 96/96 | 96/96 | 48/48 |
| exclusivity | 31,536/31,536 | 31,536/31,536 | 17,712/17,712 |
| values | 1,939,464/1,939,464 | 1,939,464/1,939,464 | 1,089,288/1,089,288 |
| shadows | 31,536/31,536 | 31,536/31,536 | 17,712/17,712 |
| surfaces | 233,664/233,664 | 233,664/233,664 | 233,664/233,664 |
| author-font | 64/64 | 64/64 | 64/64 |
| order | 2,400/2,400 | 2,400/2,400 | 1,248/1,248 |
| **Total** | **2,239,918** | **2,239,918** | **1,360,890** |

Per variant, Chromium and Firefox evaluate 2,628 root contexts and WebKit 1,476. That is 48 states × 12 widths × 2 schemes × 2 font sizes, plus the 324 edge states, with WebKit limited to the 16px font. Every engine evaluates 96 surface states × 29 elements per variant.

## Engine findings

- **Firefox media-query `em` follows the document language group.** Setting only `font.size.variable.x-western` to 32 made `medium` 32px on the `lang="en"` page. Media queries still resolved `em` against another group. For a UTF-8 page on this Bulgarian-locale system that was `x-cyrillic`, measured by giving each group a different size. A `data:` page in `windows-1252` used `x-western`. The first Firefox run therefore failed 7,680 values at 32px, while the earlier environment check passed. The harness now sets every group and asserts media-query `em` directly, and control H1 shows that this precondition catches the Western-only emulation. The finding concerns browser settings and needs no change to the tokens. A user who sets a larger size for one language group may not get the same `em` breakpoints on every page.
- **WebKit cannot emulate a 32px default font size.** Playwright exposes no default font size control. The WebKit inspector `Page.overrideSetting` enum in the installed build has no font size setting, and `Playwright.exe` accepts no such flag. `WKPreferencesSetDefaultFontSize` exists only in the C API. The 2,304 WebKit contexts at 32px (1,152 per variant) are reported as `NOT COVERED`, never passed. At 16px, the author-font group shows that WebKit's media queries ignore the root font size. Real Safari with a changed default font size remains open.
- **Serialization differences, all neutral under the typed comparison.** In all three engines the computed custom properties equal the source text under the narrow equivalence, so the raw checks needed no engine-specific rule. Computed colours quantize alpha to 8 bits (Chromium prints `0.0588` as `0.06`). `initial` and an unresolved `var()` both read as the empty string. No assertion is engine-specific, except that WebKit has no 32px contexts.

## Negative controls

`npm run browsers:controls --prefix tooling/tokens` applies each control to a scratch copy of the tracked CSS and runs the full suite. A control passes when, in each engine, the run exits 1, the set of failing groups equals the expected set and every recorded failure, not only the first eight, matches the control's pattern.

| Id | Regression | Failing groups (Chromium and Firefox; WebKit where different) |
| --- | --- | --- |
| P1 | Explicit dark rule restricted to `[data-brand="iodis"]` | exclusivity, values, shadows, surfaces |
| P2 | Density default rule without the compact exclusion. Compact still wins by specificity, so only exclusivity sees it. | exclusivity |
| P3 | Page inline weight `400` instead of `initial` | surface-rules, surfaces |
| P4 | `sm` lower bound at 39em (overlap) | exclusivity, values, order, author-font (WebKit at 16px only) |
| P5 | Compact `gap-sm` equal to Default | values, plain |
| P6 | `color-scheme: light` in the explicit dark rule | values, plain |
| P7 | Shadow alpha `0.0588` → `0.0600`, within one 8-bit step. The computed checks pass, and only the four-decimal checks fail. | values (raw only), shadows (custom property only), blocks, fallback |
| P8 | Info link role aliasing a non-emitted Primitive | surface-rules, surfaces |
| N1 | Dark-auto rule under `prefers-color-scheme: light` | exclusivity, values, shadows, surfaces, order |
| N2 | Light-auto rule without the explicit-mode exclusion. Values stay correct. | exclusivity |
| N3 | `2xl` lower bound exclusive (`width > 96em`) | exclusivity, values |
| N4 | `lg` interval in `px` instead of `em` | exclusivity, values, order, all at the 32px font. WebKit: not detected, as expected (32px not covered). |
| N5 | Overlay shadow layers swapped | values, shadows, blocks, fallback |
| N6 | Raised shadow geometry in `rem`. At 16px the computed px are the same, and at 32px the geometry doubles. | values, shadows, blocks, fallback, plain (WebKit: raw and custom property failures only) |
| N7 | Unknown surface resets to page | surface-rules, surfaces |
| N8 | Info surface leaking to following siblings | surfaces, order |
| N9 | Page rule no longer resets nested page surfaces | surface-rules, surfaces |
| N10 | Fallback rule not iodis Light. It is hidden by the colour rules in every context. | blocks, fallback |
| N11 | Density default only for an explicit `default` attribute | exclusivity, values |
| N12 | Declaration dropped from the compact rule | blocks, values, plain |
| N13 | Explicit dark selector made case-insensitive (`i`). Only the `DARK` edge states see it. | exclusivity, values, shadows |
| H1 | Harness self-control: Firefox font emulated in `x-western` only | environment (every 32px context, `mediaEm: false`) |

P1 to P8 are the eight Phase 1B pilot controls, adapted to the full snapshot. The pilot's brand-overlap control becomes P1, because the full snapshot has one brand. Two expectations were corrected after a first calibration run in Chromium, and both are additional detections. P4 is also caught by the author-font check at 639px. N6 is also caught by the computed checks at the 32px default font, because `rem` geometry scales with the user's font size and ADR-0011 `px` geometry does not.

In a first full run with three parallel jobs, P1 in WebKit ended in a transient harness error (exit 2). The other 63 runs behaved as expected. Rerun alone, P1 failed in WebKit in exactly the expected groups. The runner now prints the harness error text. The final run, after the last harness edits, used two jobs and is recorded below.

**Final run: 64/64 control runs behaved as expected.** That is 21 controls × 3 engines plus H1 in Firefox: 63 detected in exactly their expected groups, and N4 in WebKit undetected as expected. The runner used two parallel jobs and finished with exit 0.

## Limits and open items

- **WebKit at 32px**, as above. The `NOT COVERED` lines are printed on every run and are not counted as passes.
- **Emulated environments.** The colour-scheme preference, the default font size and the width are emulated. Real operating-system theme switching, Safari, and Firefox and Chrome user settings changed through their interfaces are not exercised. Playwright WebKit is not Safari.
- **Headless only.** The checks are computed values, not rendering. Fonts, contrast and pixels are out of scope.
- **PostCSS `@custom-media`.** The ADR-0013 development and production checks listed in the Phase 2 brief were not part of the 2D.2 specification and remain open. `media.css` is still checked statically by 2D.1 only.
- **Browser support baseline.** The suite shows support in these engine versions. It does not establish a minimum browser version. The fallback rule's effect in an engine without `:is()`, `:not()` selector lists or range media syntax is checked in isolation, not in such an engine.
- **Dependency.** `playwright` `1.65.1` is added as validation-only tooling in `tooling/tokens/browser/`, with the Phase 0C pin and lockfile integrity. It was installed with `npm ci --offline` from the local cache. This placement is proposed in the decision register. Chrome and Firefox are the installed system browsers, unpinned.
- **Carried forward.** The npm findings, the Spinner source gaps, the proposed stricter-than-ADR alias rules, the deferred Phase 0C obligations and the unresolved workflow for changing inputs.

## Reproduce

From the workspace root, with Chrome and Firefox installed in their default locations and the Playwright WebKit build available:

```powershell
npm run browsers:install --prefix tooling/tokens
```

```powershell
npm run browsers --prefix tooling/tokens -- --out "$env:TEMP\iodis-2d2.json"
```

```powershell
npm run browsers:controls --prefix tooling/tokens -- --jobs 2
```

```powershell
npm test --prefix tooling/tokens
```

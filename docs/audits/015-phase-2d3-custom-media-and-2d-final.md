# Audit 015 — Phase 2D.3 custom-media validation and Phase 2D final report

- **Date** December 3, 2026
- **Beta base revision** `f486ab050fea2be2bde9ccf05e39037286198d83` (`master`, equal to `origin/master` after `git fetch`)
- **Artifacts under test** The tracked `src/tokens/media.css`, SHA-256 `c43fbfb962580bc44b1b09f0616ebe550eb61cd180b24112229fe74f98c75495`, and `src/tokens/tokens.css`, SHA-256 `29db26a7e443045d0695ce7a4486043e823d2736a22d5136f4767d162f29af1a`, the Audit 011 and 012 bytes. `npm run check` confirmed that both equal a fresh build.
- **Expectations** The Phase 2D.1 independent resolver through `tooling/tokens/independent/export.py`, which now also exports the resolver's five alias queries. Provenance passes 20/20 offline before any input is read.
- **Toolchain** Node `24.13.0`, npm `11.6.2`, Python `3.13.8`. PostCSS `8.5.34`, `postcss-custom-media` `12.0.4` and `@csstools/postcss-global-data` `4.0.0`, pinned exactly in `tooling/tokens/media/`. Chrome `158.0.8127.36` over CDP, Firefox `161.0` over WebDriver BiDi and WebKit `27.2` from Playwright `1.65.1`, all headless on Windows 11.
- **Scope** Subtask 2D.3 as specified by the Creative Director: the legacy ADR-0013 PostCSS `@custom-media` development and production checks on a minimal fixture, and the consolidated Phase 2D result. The compiler, its rules, Style Dictionary and its lockfile, the canonical inputs, the generated artifacts, the 2D.1 resolver and verifier, the 2D.2 harness, the experiments, audits 000 to 014, the legacy repository and Figma are unchanged. No component and no CI workflow was added.
- **Status** Phase 2D is implementation-complete and awaits independent Codex review. It is not production-ready. Phase 2E has not started.

**Verdict.** The ADR-0013 chain consumes the tracked `media.css` correctly in both builds. `@csstools/postcss-global-data` injects it into every file before `postcss-custom-media`. Each of the five aliases expands to exactly the query the independent resolver derives from `primitive.breakpoint`, and nothing else in the stylesheets changes. No alias or definition reaches browser-facing CSS. In Chromium, Firefox and WebKit every alias applies exactly from its ADR-0013 lower bound, matches the `tokens.css` viewport range at the same width, and gives identical results in the development and production pages. All 2,480 checks pass. Ten negative controls and one harness self-control behave as expected in 31 of 31 runs. WebKit cannot emulate a 32px default font, so those contexts are reported as not covered, as in 2D.2.

## Dependency approval

`postcss-custom-media` and `@csstools/postcss-global-data` are the plugins that ADR-0013 names, and `postcss` is their peer. None of them was in the repository. Before adoption, the exact versions, licences, publication dates, the 10-package lockfile and the placement were proposed. The Creative Director approved them on December 3, 2026:

| Package | Version | Licence | Published | Role |
| --- | --- | --- | --- | --- |
| `postcss` | `8.5.34` | MIT | 2026-11-27 | Peer of both plugins |
| `postcss-custom-media` | `12.0.4` | MIT | 2026-11-17 | Expands the aliases (ADR-0013) |
| `@csstools/postcss-global-data` | `4.0.0` | MIT-0 | 2026-01-14 | Injects `media.css` into each file (ADR-0013, review A13-01) |

The lockfile resolves 10 packages, all with `sha512` integrity: the three above, four `@csstools` parsers (`cascade-layer-name-parser` 3.0.3, `css-parser-algorithms` 4.0.3, `css-tokenizer` 4.0.3, `media-query-list-parser` 5.0.3), `nanoid` 3.3.20, `picocolors` 1.1.1 and `source-map-js` 1.3.0. `npm audit` reports 0 vulnerabilities. The packages are validation-only, in their own package with their own lockfile, as Playwright is in `browser/`. Style Dictionary's package and lockfile are unchanged.

The Creative Director also approved the build model: PostCSS only, without an application pipeline. Minification and CSS Modules class hashing are not modelled and are reported below as not covered.

## What was built

| File | Role | Lines |
| --- | --- | --- |
| `tooling/tokens/media/chain.mjs` | The ADR-0013 chain, and the only file that loads PostCSS. Development: each file processed on its own, unminified, with an inline source map. Production: the same chain on each file on its own, then bundled in import order, without a source map. Named chain variants exist only for the negative controls. | 59 |
| `tooling/tokens/media/consume.mjs` | CLI. Runs the static checks with its own CSS reading, then serves the outputs over loopback HTTP and drives the 2D.2 engines. Writes a grouped report. | 299 |
| `tooling/tokens/media/fixture/global.css`, `page.module.css` | The minimal fixture: a global stylesheet and a page CSS Module, each authoring the five aliases mobile-first. One alias in the module sits inside `@supports`. | 9, 22 |
| `tooling/tokens/media/negative-controls.mjs` | 11 controls, each with an exact expected failing-group set and a pattern every recorded failure must match | 135 |
| `tooling/tokens/media/package.json`, `package-lock.json` | The approved exact pins | — |
| `tooling/tokens/tests/media.test.mjs` | Five fast tests without PostCSS or a browser: the resolver's queries equal the ADR-0013 table and the tracked `media.css`, fixture coverage, the checker's CSS reading, that the controls apply, and independence and pins | 81 |
| `tooling/tokens/independent/export.py` | Adds the resolver's `custom_media` to the export | +4 |
| `tooling/tokens/package.json` | `media:install`, `media` and `media:controls` scripts | +3 |
| `.gitattributes` | `-text` for the fixture, so that the recorded production bundle hash reproduces under every line-ending setting | +3 |

**Reuse.** Expectations come from the 2D.1 resolver: the five queries, the 24 ADR-0013 test widths with their ranges at 16px and 32px default fonts, the author-font contexts and the `tokens.css` grid values. Engines, emulation and deadlines come from the 2D.2 drivers, the environment precondition comes from the 2D.2 `probe.js`, and the narrow serialization equivalence comes from `regression.mjs`.

**Independence.** `consume.mjs` never calls PostCSS. It reads the chain's output text with its own small parser, so a fault in the plugins cannot hide itself. A test fails if any media file mentions `compile.mjs`, `rules.mjs`, `validate.mjs`, Style Dictionary or `properties.json` outside comments. It also fails if `consume.mjs` imports anything but Node built-ins and the two 2D.2 modules, or if `consume.mjs` or `negative-controls.mjs` loads PostCSS. The run needs neither Figma nor the legacy checkout.

## Method and check groups

| Group | What it covers |
| --- | --- |
| `definitions` | `media.css` holds exactly the five resolver queries (`sm` 40em, `md` 48em, `lg` 64em, `xl` 80em, `2xl` 96em) and nothing else, without duplicates |
| `fixture` | Precondition: each fixture file authors every alias exactly once, and its width queries are only aliases (the ADR-0013 authoring rule) |
| `expansion` | For the two development outputs and the production bundle: each prelude equals the authored alias mapped to the resolver query, in order; the whole output equals the input with only those preludes replaced; the chain reports no warning |
| `output` | The ADR-0013 build check on every browser-facing output: no `@custom-media`, no `--io-breakpoint-` in a media prelude and none anywhere |
| `sourcemap` | Each development output carries an inline map of its own source; the production bundle carries none |
| `build-parity` | The production bundle has the same rules as the development outputs in import order |
| `load` | In each engine and build, the expected sheets load, and each fixture media rule is the engine's own parse of the expected query (`matchMedia(query).media`), in order, never `not all` |
| `environment` | The 2D.2 precondition: width as `matchMedia`, `innerWidth` and `100vw`; default font as media-query `em`, `medium` and the root font size |
| `breakpoints` | At each of the 12 widths per default font size, in both files: each alias marker is on exactly when its range is at or below the resolver's range, and the mobile-first cumulative range equals that range |
| `consistency` | At the same width, `tokens.css` computes the resolver's three grid values for that range, so `media.css` and `tokens.css` agree on the range |
| `dev-prod` | The development and production pages compute identical results in every context |
| `author-font` | With `html { font-size: 32px }` at 639, 640, 1279 and 1280px, the aliases still follow the 16px initial font size |

The widths are those of 2D.2: 320, 639, 640, 767, 768, 1023, 1024, 1279, 1280, 1535, 1536 and 1920 at a 16px default font, and 640, 1279, 1280, 1535, 1536, 2047, 2048, 2559, 2560, 3071, 3072 and 3840 at 32px. Each list covers all six ranges and both sides of every boundary, including the ADR-0013 case of a 1280px window showing the `sm` layout at a 32px default font.

## Results

`npm run media --prefix tooling/tokens` completed in 18 s:

| Group | Static | Chromium | Firefox | WebKit |
| --- | --- | --- | --- | --- |
| definitions | 11/11 | | | |
| fixture | 12/12 | | | |
| expansion | 27/27 | | | |
| output | 9/9 | | | |
| sourcemap | 3/3 | | | |
| build-parity | 1/1 | | | |
| load | | 50/50 | 50/50 | 25/25 |
| environment | | 48/48 | 48/48 | 24/24 |
| breakpoints | | 576/576 | 576/576 | 288/288 |
| consistency | | 144/144 | 144/144 | 72/72 |
| author-font | | 104/104 | 104/104 | 104/104 |
| dev-prod | | 24/24 | 24/24 | 12/12 |
| **Total** | **63** | **946** | **946** | **525** |

**2,480/2,480 checks passed.** The production bundle's SHA-256 is `c4135ca058e5ae577fee1b2fdab3c756cca426abb7d5a3665c07de28bc468a4a`. Its ten preludes are the five resolver queries for each file. The development outputs embed source maps whose paths are relative to the working directory, so their bytes depend on where the command runs. Their content is checked, but their hashes are not recorded.

**Information, not counted.** Each engine also loaded the unprocessed fixture with `media.css` linked directly. At 1280px, where `xl` applies, all three kept the aliases as written (`(--io-breakpoint-sm)` and so on) and applied none of them, so both files stayed at `base`. This confirms the ADR-0013 premise for Chrome 158, Firefox 161 and WebKit 27.2. Without the build step, the aliases fail silently.

## Findings

- **F1. An unknown alias passes the plugin silently.** `postcss-custom-media` `12.0.4` leaves an undefined alias such as `--io-breakpoint-3xl` unchanged and reports no warning. The plugin alone cannot enforce the ADR-0013 rule that "the build fails if any browser-facing CSS output still contains `--io-breakpoint-` in a media prelude". The explicit output check is the guard. Control M9 shows that it catches the case. Any future production build must implement this check and must not rely on the plugin.
- **F2. Plugin order and injection fail silently.** Without `postcss-global-data`, or with the two plugins in reverse order, every alias survives and neither plugin warns. The same happens for a CSS Module processed without injection (review A13-01). Controls M1 to M3 show that the output, expansion and browser checks catch all three.
- **F3. Native support.** As above, none of the three engines applies the unprocessed aliases. This is information about these engine versions, not a support baseline.

No compiler or architectural defect was found. No expected value was changed, and no canonical input or artifact was edited.

## Negative controls

`npm run media:controls --prefix tooling/tokens` applies each control to scratch copies and runs the full check in one engine. A control passes when, in each engine, the run exits 1, the set of failing groups equals the expected set, and every recorded failure matches the control's pattern.

| Id | Regression | Failing groups (WebKit where different) |
| --- | --- | --- |
| M1 | `postcss-custom-media` without `postcss-global-data` | expansion, output, load, breakpoints, author-font |
| M2 | Plugins in reverse order | expansion, output, load, breakpoints, author-font |
| M3 | Production CSS Module processed without injection (A13-01) | expansion, output, build-parity, load, breakpoints, author-font, dev-prod, each in production only |
| M4 | `preserve: true` keeps the authored alias rules | expansion, output, load |
| M5 | `media.css` `sm` bound 41em | definitions, expansion, load, breakpoints, author-font |
| M6 | `media.css` without the `2xl` definition | definitions, expansion, output, load, breakpoints |
| M7 | `media.css` `md` bound in `px` (768px) | definitions, expansion, load, breakpoints at the 32px font only. WebKit: definitions, expansion, load, because the browser difference needs the 32px font |
| M8 | `tokens.css` `lg` interval at 65em while `media.css` says 64em | consistency |
| M9 | Fixture uses an undefined alias, which the plugin passes through (F1) | fixture, output, breakpoints |
| M10 | Fixture writes a literal width instead of the alias | fixture |
| H1 | Harness self-control: Firefox font emulated in the Western group only | environment (every 32px context) |

Four expected patterns were narrowed incorrectly in a first Chromium calibration run: rule numbers reach 10, `preserve` shifts later rules, and the px bound also fires at 1279px in `base`. The failing groups were already as expected in every case. Only the patterns were widened, and no detection changed. **Final run: 31/31 control runs behaved as expected.** That is 10 controls × 3 engines plus H1 in Firefox, with two parallel jobs, in 111 s, exit 0. Every run detected its control. M7 in WebKit is detected by its static and load groups only.

## Phase 2D consolidated results

All results are from this workspace at the base revision plus the 2D.3 changes, rerun on December 3, 2026.

| Check | Command | Result |
| --- | --- | --- |
| Freshness | `npm run check --prefix tooling/tokens` | Pass. The three artifacts equal a fresh build (`29db26a7…`, `c43fbfb9…`, `1f2928fa…`). |
| Provenance | `python -I tooling/tokens/verify-provenance.py` | 20/20 offline; 22/22 with `--legacy` against the pinned checkout (optional) |
| Independent values (2D.1) | `npm run verify --prefix tooling/tokens` | 313,733/313,733 |
| Browser regression (2D.2) | `npm run browsers --prefix tooling/tokens` | 5,840,726/5,840,726: Chromium 2,239,918, Firefox 2,239,918, WebKit 1,360,890 |
| Browser controls (2D.2) | `npm run browsers:controls --prefix tooling/tokens -- --jobs 2` | 64/64 control runs as expected |
| Custom media (2D.3) | `npm run media --prefix tooling/tokens` | 2,480/2,480: static 63, Chromium 946, Firefox 946, WebKit 525 |
| Custom-media controls (2D.3) | `npm run media:controls --prefix tooling/tokens` | 31/31 control runs as expected |
| Unit and contract tests | `npm test --prefix tooling/tokens` | 104/104: the 99 earlier tests and 5 new ones, including the 34 Phase 2B input controls and the 32 Phase 2D.1 artifact and input controls |

Negative-control evidence across Phase 2D: 32 controls in 2D.1 (run inside `npm test`), 22 controls in 2D.2 (64 engine runs), and 11 controls in 2D.3 (31 engine runs). Every one behaved as expected.

### Acceptance criteria

| Criterion | Evidence | Status |
| --- | --- | --- |
| Complete public property names, owners and values match independent expectations | 2D.1: all 205 names and owners, values in 96 states × 14 viewport conditions, 28 surface trees. 2D.2: the same expectations computed in three engines | Met |
| Required Chromium, Firefox and WebKit assertions and negative controls pass | 2D.2 and 2D.3 totals and controls above | Met, with WebKit's 32px default-font contexts reported as not covered |
| Custom-media development and production checks pass | 2D.3, 2,480/2,480 and 31/31 | Met, for the approved PostCSS-only model |
| Existing provenance, freshness and regression checks remain passing | Table above | Met |
| Validation is reproducible, bounded and independent of Figma and the legacy checkout during normal execution | Expectations are recomputed on each run from `tokens/`. The drivers have startup, command and run deadlines. `--legacy` is optional. | Met |
| Canonical inputs and generated artifacts remain unchanged | `git diff` of `tokens/`, `src/tokens/`, `experiments/` and `docs/audits/` against the base is empty, and the hashes are as recorded | Met |
| Unsupported browsers, unavailable dependencies and unresolved contracts are reported explicitly | Coverage gaps below | Met |

## Coverage gaps and open items

- **Not an application build.** Vite, its CSS Modules handling (`postcss-modules` class hashing) and production minification (esbuild by default) are not exercised. The fixture models only the per-file processing and the bundling that the aliases depend on. ADR-0013's "CSS Module page in dev and production builds" is therefore verified for the chain, not for a Vite build. A product build must still run the output check (F1).
- **ADR-0014 compatibility lints**, on authored and on browser-facing CSS, are outside this subtask and not implemented.
- **WebKit at 32px**, as in 2D.2. Real Safari, real operating-system and user-interface font settings, and assistive technology are not exercised.
- **Supply chain.** `postcss` `8.5.34` was six days old when approved. The pins are validation-only. Production adoption of any PostCSS dependency remains a separate decision.
- **No CI.** The commands are suitable for CI, but no workflow was added, as instructed.
- **Carried forward.** The npm findings on Style Dictionary's chain (four moderate, Audit 010), the four absent ADR-0031 Spinner paths, the absent `breakpoint.min` and `grid.offset`, the proposed stricter-than-ADR alias rules, the proposed 2C, 2D.1 and 2D.2 conventions, the deferred Phase 0C production obligations, the unresolved workflow for changing canonical inputs, and the independent review of 2B, 2C, 2D.1, 2D.2 and 2D.3.

## Reproduce

From the workspace root, with Chrome and Firefox installed in their default locations and the Playwright WebKit build available:

```powershell
npm run media:install --prefix tooling/tokens
```

```powershell
npm run browsers:install --prefix tooling/tokens
```

```powershell
npm run media --prefix tooling/tokens -- --out "$env:TEMP\iodis-2d3.json"
```

```powershell
npm run media --prefix tooling/tokens -- --browsers none
```

```powershell
npm run media:controls --prefix tooling/tokens -- --jobs 2
```

```powershell
npm test --prefix tooling/tokens
```

The Phase 2D regression set: `npm run check`, `npm run verify`, `npm run browsers` and `npm run browsers:controls -- --jobs 2`, each with `--prefix tooling/tokens`, and `python -I tooling/tokens/verify-provenance.py`.

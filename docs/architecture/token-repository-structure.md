# Token repository structure

**Status** Approved by the Creative Director on December 2, 2026 for Phase 2. Accepted with Phase 2 on December 3, 2026, with Style Dictionary `5.8.0` as the canonical build-time compiler ([ADR-0002](../adr/ADR-0002-style-dictionary-canonical-token-compiler.md)). See the [decision register](../archive/DECISIONS.md#phase-2-acceptance) and the [Phase 2 brief](../archive/tasks/004-phase-2-token-foundations.md#acceptance).

## Three layers

| Layer | What it is | Where it lives | Who changes it |
| --- | --- | --- | --- |
| Design authoring sources | Where approved values are created and changed: Figma variables and effect styles, the legacy Python colour plan (`generate-ramps.py`, `semantic-colors.py`) and the ADR rules. A compiler never reads them. | The legacy repository and Figma | Design work under Creative Director approval |
| Canonical compilation inputs | The 17 DTCG JSON files, migrated byte for byte from a pinned legacy revision with recorded provenance. The compiler reads only these. | `tokens/` | Only a provenance-checked migration. Never edited by hand. |
| Generated artifacts | Compiler output: browser-ready CSS, `@custom-media` definitions and the property inventory. Tracked in Git and reproducible from the canonical inputs. | `src/tokens/` | Only the compiler. Never edited by hand. |

The [Audit 006 reconciliation](../archive/audits/006-token-pipeline-assessment.md#input-file-reconciliation) defines the 17 inputs. The other two files in the pinned legacy `tokens/` directory are recorded in the provenance file but not migrated: `contrast-report.md` is validation evidence and `README.md` is legacy documentation.

## Directories

- **`tokens/`** holds the canonical DTCG inputs, `provenance.json` and a `.gitattributes` file that disables end-of-line conversion so the bytes match the pinned blobs on every platform.
- **`tooling/tokens/`** holds the token tooling: the provenance reader, migration and verification scripts (2A), and since 2B the compiler (`compile.mjs`), its pinned contracts (`rules.mjs`), input validation (`validate.mjs`), tests (`tests/`) and the exact Style Dictionary `5.8.0` pin (`package.json`, `package-lock.json`). Since 2D it also holds the independent resolver and verifier (`independent/`, Python, no dependencies), which shares no code with the compiler, the browser regression suite (`browser/`, 2D.2), whose own package pins the validation-only `playwright` `1.65.1` for WebKit, and the custom-media check (`media/`, 2D.3), whose own package pins the validation-only PostCSS chain. `node_modules/` is ignored.
- **`src/tokens/`** holds the three generated artifacts, tracked in Git since checkpoint 2C. It holds nothing else. The root `.gitattributes` disables end-of-line conversion for it, so the tracked bytes, a fresh build and the recorded hashes agree under any `core.autocrlf` or `core.eol` setting. A repository-local attribute override such as `.git/info/attributes` takes precedence and is not covered.

## Provenance

`tokens/provenance.json` records the source revision, its root and `tokens/` tree ids, and for every input the original path, Git blob id, SHA-256 and byte size. The reader in `tooling/tokens/provenance.py` follows the pattern accepted in [Audit 005](../archive/audits/005-native-link-provenance-verification.md). It reads only Git objects at a full pinned commit id, hashes every object from the commit down to each blob, and disables replace refs. Legacy working-tree and index edits cannot change the bytes it reads.

Verify without the legacy repository:

```powershell
python -I tooling/tokens/verify-provenance.py
```

Verify against the pinned legacy revision as well:

```powershell
python -I tooling/tokens/verify-provenance.py --legacy "E:\Dev Vibe\iodisUI"
```

The script exits 1 on any mismatch. `--tokens <dir>` checks a scratch copy instead, without the Git index check. The offline check confirms identity with the committed record and, in a Git checkout, the staged blobs. Only the `--legacy` check grounds the record in the pinned legacy objects.

The workflow for changing canonical inputs after Phase 2A is unresolved. The input validation is accepted as a frozen-snapshot compiler profile, not as the complete contract for authoring tokens. When the workflow is first adopted, changed inputs need an ADR-level comparison, including the ADR-0006 role constraints and their amendments, or a Creative Director review of changed alias targets ([Audit 016](../archive/audits/016-phase-2-independent-review.md#material-findings)).

## Build and check

The compiler verifies provenance offline, validates every input and build run, then runs Style Dictionary. It formats all three files in memory and publishes them only when every step passes. See [Audit 011](../archive/audits/011-phase-2b-compiler-integration.md) for the compiler and [Audit 012](../archive/audits/012-phase-2c-generated-artifacts.md) for the generated artifacts.

**Toolchain.** Node 22 or later with npm, Python 3 for the provenance step (`PYTHON` overrides the interpreter) and Git. The Phase 2 reviews ran Node 24.13.0, npm 11.6.2, Python 3.13.8 and Git 2.52.0 on Windows. The exact Style Dictionary `5.8.0` pin and its lockfile live in `tooling/tokens/`. Keep the pins exact and run the locked `npm audit` periodically. After `npm ci`, building needs no network, legacy repository or Figma.

Install the pinned dependency once:

```powershell
npm ci --prefix tooling/tokens
```

Regenerate `src/tokens/` from `tokens/`:

```powershell
npm run build --prefix tooling/tokens
```

Check that the tracked artifacts equal a fresh build:

```powershell
npm run check --prefix tooling/tokens
```

Compare the tracked artifacts with independent expectations derived from the inputs and the legacy ADRs ([Audit 013](../archive/audits/013-phase-2d1-independent-resolution.md)):

```powershell
npm run verify --prefix tooling/tokens
```

Run the regression tests:

```powershell
npm test --prefix tooling/tokens
```

- **Build** (`compile.mjs --canonical`) writes `src/tokens/` only from the provenance-verified inputs in `tokens/`. When the output is already identical, it rewrites nothing. Otherwise it writes the three files to a staging directory `src/tokens.partial-XXXXXX` that it allocates exclusively. It moves the previous `src/tokens/` into a backup directory `src/tokens.previous-XXXXXX` that it also allocates, renames the staging directory into place and only then removes the backup. A failed compilation writes nothing, and a failed publication leaves or restores the previous output. Publication removes only the directories it created, and only the three output files inside them. It never removes or writes a pre-existing directory, including a backup retained by an earlier run, and it reports any it finds ([Audit 017](../archive/audits/017-phase-2-publication-safeguard-corrections.md)).
- **Single writer and recovery** One process at a time builds a given output directory; nothing locks it. If a build is interrupted between the two renames, the output directory is absent and the previous output is intact in `<out>.previous-XXXXXX/<name>`. Rename it back or rebuild, then remove leftover `.partial-` and `.previous-` directories by hand. Serialize publication to each physical destination, even when it can be reached through different aliases. [Audit 018](../archive/audits/018-phase-2-publication-corrective-verification.md#single-writer-and-interruption-recovery) verified this model and recovery from process termination on Windows. Concurrent writers, durability through power loss and changes to links after the second guard are outside the verified contract. An error from the final scan for earlier leftovers can surface after a successful swap, and the new output can still be valid.
- **Check** (`compile.mjs --check`) builds in memory and compares bytes. It reports a missing, differing (modified or stale) or unexpected file and exits 1. It never writes or creates anything, so it is suitable for CI. `--out <dir>` checks another directory.
- **Elsewhere** `compile.mjs --out <dir>` builds into another directory, for example a temporary one. `--tokens <dir>` reads a scratch copy of the inputs. The compiler refuses `tokens/`, `tooling/tokens/`, any directory below `src/tokens/`, `src/tokens/` itself with any inputs other than the verified canonical ones, and any directory holding other files. It compares resolved locations, so these rules also hold through symbolic links and Windows junctions. It also refuses an output that is itself a link, and a path that passes through a link it cannot resolve.

Never edit a generated file by hand. Regenerate and commit the artifacts together with the change that caused them. The regression tests assert the reviewed artifact hashes. Update them only with a reviewed artifact diff when an output change is authorized. The workflow for changing canonical inputs is unresolved. The [token validation workflow](../../.github/workflows/token-validation.yml) runs `npm ci`, `check`, `verify` and `test` on a Windows runner with Node 24.13.0 and Python 3.13.8; the browser and custom-media suites still run by hand ([Audit 019](../archive/audits/019-task-006-token-validation-ci.md)).

## Consuming the artifacts

| File | Contents | Use |
| --- | --- | --- |
| `tokens.css` | Every `--io-*` custom property in 19 blocks: base, the Light fallback, the colour blocks for each mode (explicit and `prefers-color-scheme`), Default and Compact density, six exclusive viewport ranges and five surfaces | Load once, before any component CSS. It needs no build step. |
| `media.css` | The five ADR-0013 `@custom-media --io-breakpoint-*` aliases | For authoring stylesheets. The build must run `@csstools/postcss-global-data` (with this file) before `postcss-custom-media` on every file, including each CSS Module, and must fail if any browser-facing output still contains `--io-breakpoint-`. This ADR-0013 output check is required in every build mode of any application build that consumes this file ([ADR-0002](../adr/ADR-0002-style-dictionary-canonical-token-compiler.md)). The plugin passes an undefined, missing or misordered alias through without a warning. Phase 2D.3 validated this chain on a minimal fixture in development and production ([Audit 015](../archive/audits/015-phase-2d3-custom-media-and-2d-final.md)). |
| `properties.json` | Each of the 205 emitted property names mapped to its owner: `color`, `base`, `density`, `viewport` or `surface` | Tooling, linting, documentation and AI context. It is not loaded at runtime. |

`tokens.css` is controlled by attributes on the root element. `data-mode="light"` or `"dark"` fixes the colour mode. Without the attribute, the mode follows `prefers-color-scheme`, falling back to Light. `data-density="compact"` selects Compact, and Default applies otherwise. The single `iodis` brand applies with or without `data-brand`. On any element, `data-surface="info"`, `"success"`, `"warning"` or `"danger"` remaps the `--io-context-*` roles. The page surface applies at `:root`. These notes describe the selectors as compiled. Phase 2D.2 validated this behaviour in Chromium, Firefox and WebKit ([Audit 014](../archive/audits/014-phase-2d2-browser-regression.md)).

# Token repository structure

**Status** Approved by the Creative Director on December 2, 2026 for Phase 2. See the [decision register](../DECISIONS.md#approved-in-phase-2) and the [Phase 2 brief](../tasks/004-phase-2-token-foundations.md).

## Three layers

| Layer | What it is | Where it lives | Who changes it |
| --- | --- | --- | --- |
| Design authoring sources | Where approved values are created and changed: Figma variables and effect styles, the legacy Python colour plan (`generate-ramps.py`, `semantic-colors.py`) and the ADR rules. A compiler never reads them. | The legacy repository and Figma | Design work under Creative Director approval |
| Canonical compilation inputs | The 17 DTCG JSON files, migrated byte for byte from a pinned legacy revision with recorded provenance. The compiler reads only these. | `tokens/` | Only a provenance-checked migration. Never edited by hand. |
| Generated artifacts | Compiler output: browser-ready CSS, `@custom-media` definitions and the property inventory. Tracked in Git and reproducible from the canonical inputs. | `src/tokens/` | Only the compiler. Never edited by hand. |

The [Audit 006 reconciliation](../audits/006-token-pipeline-assessment.md#input-file-reconciliation) defines the 17 inputs. The other two files in the pinned legacy `tokens/` directory are recorded in the provenance file but not migrated: `contrast-report.md` is validation evidence and `README.md` is legacy documentation.

## Directories

- **`tokens/`** holds the canonical DTCG inputs, `provenance.json` and a `.gitattributes` file that disables end-of-line conversion so the bytes match the pinned blobs on every platform.
- **`tooling/tokens/`** holds the token tooling: the provenance reader, migration and verification scripts (2A), and since 2B the compiler (`compile.mjs`), its pinned contracts (`rules.mjs`), input validation (`validate.mjs`), tests (`tests/`) and the exact Style Dictionary `5.8.0` pin (`package.json`, `package-lock.json`). `node_modules/` is ignored.
- **`src/tokens/`** is reserved for generated artifacts. It is created when the compiler first emits output, not before.

## Provenance

`tokens/provenance.json` records the source revision, its root and `tokens/` tree ids, and for every input the original path, Git blob id, SHA-256 and byte size. The reader in `tooling/tokens/provenance.py` follows the pattern accepted in [Audit 005](../audits/005-native-link-provenance-verification.md). It reads only Git objects at a full pinned commit id, hashes every object from the commit down to each blob, and disables replace refs. Legacy working-tree and index edits cannot change the bytes it reads.

Verify without the legacy repository:

```powershell
python -I tooling/tokens/verify-provenance.py
```

Verify against the pinned legacy revision as well:

```powershell
python -I tooling/tokens/verify-provenance.py --legacy "E:\Dev Vibe\iodisUI"
```

The script exits 1 on any mismatch. `--tokens <dir>` checks a scratch copy instead, without the Git index check. The workflow for changing canonical inputs after Phase 2A is unresolved.

## Compile and test

The compiler verifies provenance offline, validates every input and build run, then runs Style Dictionary. It writes `tokens.css`, `media.css` and `properties.json` only when every step passes. It needs Node 22 or later and Python 3. Until checkpoint 2C, it refuses to write into `src/tokens/`. See [Audit 011](../audits/011-phase-2b-compiler-integration.md).

```powershell
npm ci --prefix tooling/tokens
```

```powershell
node tooling/tokens/compile.mjs --out "$env:TEMP\iodis-tokens"
```

```powershell
npm test --prefix tooling/tokens
```

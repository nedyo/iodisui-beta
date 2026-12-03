# Audit 023 evidence — independent review of Task 008

Evidence for [Audit 023](../../023-task-008-independent-review.md), the independent Codex review of [Audit 022](../../022-task-008-full-variable-parity-baseline.md). Codex produced it. Claude Code, the task owner, copied it here unchanged from the reviewer's working folder `C:/Users/stoya/AppData/Local/Temp/iodisui-audit022-review-8a572c6/`. It is kept separate from the original investigation evidence in [`../022-task-008/`](../022-task-008/), which this review did not change. Nothing here is production tooling, CI or a reusable automation.

## Contents

| File | What it is | SHA-256 as received |
|---|---|---|
| `independent_checks.py` | Codex's independent structural, artifact, live-evidence and blind-spot checks. It imports the committed `compare.py` read-only and probes it with mutated inputs | `f229d7b7939d6a20…` |
| `independent-checks.log` | Its output | `77cfd7ad0b37d7c5…` |
| `live-beta.js`, `live-beta.json` | The read-only Plugin API script for the live Beta read and its response: seven variables, six collection descriptors and three effect styles, read at 10:57:21Z | `783e93ea8392ecee…`, `982f63c3494a6e02…` |
| `live-legacy.js`, `live-legacy.json` | The same for Legacy: seven variables, read at 10:57:15Z | `6cafc12454b4f287…`, `d28a7584c78ade91…` |
| `integrity.log` | Codex's run of the committed `verify_integrity.py`: 10 payloads, 0 problems | `6b52eb4de3f30570…` |
| `comparison.log` | Codex's run of the committed `compare.py`: the Audit 022 coverage table and 18 detected controls | `3cf59cb5379e0c40…` |
| `result-digest.log` | `raw_equal True`: Codex's regenerated `results.json` is byte-identical to the committed one, SHA-256 `b5321ce8ede41ef0…` | `5b2bf916870986ab…` |
| `scope.log` | `HEAD`, `origin/master`, the branch status and the files changed by Audit 022 at `8a572c6` | `7a404f359fe49cb0…` |
| `legacy-reference-lines.log` | The ADR-0011 and legacy exporter lines at `8ec83455` that Codex cited for the shadow mappings | `69bce90ad40acd76…` |

Full hashes, as received and with CRLF normalized to LF:

```text
f229d7b7939d6a2085cb69d8759315de65115787a82592773d577dcf7b601026  independent_checks.py
783e93ea8392eceeb2c7c50f0806e124d274b2aaf17746faf56d854f156e8f0f  live-beta.js
982f63c3494a6e02f5084e96bf24a8f03667549f7b8037410016f76feba9a80b  live-beta.json
6cafc12454b4f287012f2049a4545a147dfb9b65f08438120e5def640906c359  live-legacy.js
d28a7584c78ade913067b78df92fff7b320c540849ee58370544b81ec99dd1db  live-legacy.json

as received (CRLF)                                                  LF-normalized
77cfd7ad0b37d7c59933597e18776e74a9f790271acea204ed17ed8f7f76763b  95ef1b9d2ec013d23e20f3d7c524eeed033f5d90f8d56fe73a4e8de2ed0fa712  independent-checks.log
6b52eb4de3f305704ee8a172907f2dff9b73b3ca10137dc2d06256236df7d5ec  7426adfcd62963354037b3c058722a0b798893a7f1857dfbc353159081a849b5  integrity.log
3cf59cb5379e0c40961db04f5ed7e850be0dbaa003b6f69b3d494c4626be8911  069e244f917b54bd1a11ad75373ade26f454d7967225c97517d5c9921fd6b747  comparison.log
5b2bf916870986ab31c8b2a7ca7fb9b511a961ba0aa015a239e3f2b3e952039d  e169e2790bf8dabb7e01cbe7f0ee5f8e26ac6b385ff2c93ac19bf48c0ad8f36f  result-digest.log
7a404f359fe49cb0fb7a3c90df97856c9b291e5eb012351e459bae5e403ab3f5  00ea8b5fdf5425840f451f1d7869817cbe519e25fb3dbd061e0c45ceccaa193f  scope.log
69bce90ad40acd76677143939dd2eff034aed6e8fa6fae18e3742914ecbede28  2c64200b6377785b423f996f43a7aa83c3a1b90de4eec5429c6d631a0130881f  legacy-reference-lines.log
```

The five `.log` files arrived with CRLF line endings. Git stores them with LF, and the stored blobs match the LF-normalized column. A checkout may restore CRLF under `core.autocrlf`. The repository's `.gitignore` excludes `*.log`, so these six files were added explicitly with `git add -f`.

**Not copied.** The reviewer's `results.json` (166,558 bytes) is byte-identical to the committed [`../022-task-008/results.json`](../022-task-008/results.json): both have the SHA-256 `b5321ce8ede41ef0397b72974a01a2c9cf6b6bcf2cbac080d933e9275fba9f3e`. It was not duplicated.

## Missing from the supplied folder

These items are not in the folder. They are reported as missing and were not reconstructed:

- **Live call log.** No record of the Figma tool calls behind `live-beta.json` and `live-legacy.json`: the tool name, the session ID, the call times or the raw tool responses. The only timestamps are each response's `readAt`. The two responses are stored as the reviewer saved them, and they carry no in-Figma hash.
- **Run transcript.** No command lines, environment, Python version or standard error for the reviewer's runs that produced `integrity.log`, `comparison.log`, `result-digest.log` and `scope.log`. The script that wrote `result-digest.log` and the commands behind `scope.log` are not included.
- **Review report.** The written findings are not in the folder. Audit 023 records them from the Creative Director's summary of the review.
- **ChatGPT's remote-HEAD check.** The Creative Director reports that ChatGPT also verified the remote HEAD. No evidence of that check was supplied.
- **Scratch copy.** `independent_checks.py` builds its plan-less copy of the payloads in a temporary folder and deletes it. That is by design.

## Reproduce the offline checks

From the repository root, with Python 3 and the standard library. The script reads the repository and its second argument, which must hold `live-beta.json` and `live-legacy.json`. It creates and deletes one temporary folder there, writes nothing else, and never contacts Figma.

```powershell
python -I docs/audits/evidence/023-task-008-review/independent_checks.py . docs/audits/evidence/023-task-008-review
```

The output should equal `independent-checks.log`. Claude Code ran this command once on December 3, 2026, with Python 3.13.8 at `8a572c6`, from a scratch copy of the two live responses so that no temporary folder appeared in the repository. Exit code 0, and the output was identical to `independent-checks.log` after CRLF normalization.

The live reads themselves cannot be reproduced from the repository. They are a point-in-time corroboration of Figma at 10:57Z on December 3, 2026.

## What `independent_checks.py` asserts

- **Structure.** 553 unique IDs, keys and paths. The Beta plan's part layout and collection membership reconcile with the record parts. 17 modes map one to one to the 17 DTCG files. There are 828 mapped (variable, mode) slots, 557 of them alias edges. The 12 ADR-0013 omission slots alias exactly the expected primitives. 66,360 graph walks over all 120 resolution contexts preserve the type.
- **Artifacts.** The 205 property names in `tokens.css` and `properties.json` are the same set: 202 variable WEB names plus the three ADR-0011 shadow properties.
- **Shadows.** On all six committed layers, colour, y-offset and blur are bound, to the paths ADR-0011 requires. x-offset and spread are unbound zeros. The ADR-0020 fallbacks and the PAGE `initial` declaration agree with Audit 022.
- **Live corroboration.** Seven Beta records across all six collections, six collection descriptors and three complete effect styles match the committed payloads. Seven Legacy record bodies and key hashes match the screen, and their live keys differ from Beta's.
- **Comparator probes.** Six mutations of the inputs, each run through the committed `compare.py` and counted by new actionable findings. Audit 023 F2 to F4 report the results.

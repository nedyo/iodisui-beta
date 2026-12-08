# Pre-publication check

Issue #12 · 2026-12-08 · scope: full Git history, all 8 remote branches (69 commits), plus `master` tree. Report only.

**Verdict: no blocker found. Safe to publish, with the notes below.**

## 1. Secrets
Tool: gitleaks 8 (`git --log-opts=--all`), plus a manual search for token patterns (`ghp_`, `github_pat_`, `sk-`, `AKIA`, `figd_`, `xox*`, private-key headers).
- 571 findings, all rule `generic-api-key`, all **false positives**: Figma file keys (`plan.json`, `live-legacy.json`) and SHA-256 hashes of token files (`results.json`, `tokens.resolved.json`, `generated.test.mjs`). Concentrated in `docs/audits/evidence/022-task-008/` (moved to `docs/archive/` later), `experiments/001-native-link/evidence/` and `tooling/tokens/tests/`.
- Manual pattern search: no matches. No `.env`, `*.key`, `*.pem`, `*.p12` file was ever committed.
- Result: no secret in the tree or in history. No rotation needed.

## 2. Third-party and licensed material
- `.references/` was never committed in any commit (no path in any commit, including deleted files). It is in `.gitignore`.
- Binary assets in history: PNG screenshots (Storybook visual baselines, evidence from our own renders and Figma exports of our own Beta file) and one font, `examples/page-terms/fonts/SofiaSans-wght.ttf`. No `.woff`, `.otf`, `.fig`, `.pdf`, `.zip`, `.sketch`.
- Sofia Sans: SIL OFL 1.1; `OFL.txt` (copyright "2019 The Sofia Sans Project Authors") sits next to the file and `README.md` records source commit and SHA-256. OFL conditions are met.
- Mentions of Practical UI, React Aria, Base UI, Figma SDS, kickstartDS, Google DESIGN.md exist only as notes and links in `docs/REFERENCES.md`, ADRs, `docs/DECISIONS.md` and `docs/archive/`. No copied source files were found. Not verified line by line: prose in `docs/archive/` may paraphrase reference documentation; low risk, Creative Director may skim.
- Figma exports are of our own files (iodisUI Beta/legacy), not third-party libraries.

## 3. Personal and internal data

| Item | Where | Class |
|---|---|---|
| Author e-mail `15728985+nedyo@users.noreply.github.com`, name "Nedyalko Stoyanov" | commit metadata of 50 commits (author and committer) | **Sensitive-ish**: becomes public and indexable. Not in any file. **Resolved before publication:** history was rewritten so that the commit metadata carries only the noreply address, with no personal e-mail (0 occurrences in all objects). |
| Local paths `E:\Dev Vibe\iodisUI`, `E:\Dev Vibe\iodisUI-beta` | 13 files on `master` (`docs/PLAN.md`, `docs/REFERENCES.md`, archive, history files) | Harmless (reveals drive layout only) |
| `C:/Users/stoya/AppData/Local/Temp/...`, `/Users/stoya` | `docs/archive/audits/evidence/023-task-008-review/README.md` and its older copy in history | Harmless to low: reveals a Windows user name fragment |
| Figma file keys `VJL5k5tsvOXUysEA3pgVNC` (Beta), `D1F7NrNW6RbcVEFlZkRuCD`, `O4Zl7Rog77r6MCzweL6z03` | docs, evidence, URLs | Harmless without file access; access is controlled by Figma sharing. Confirm the files are not "anyone with link". |
| `i@izs.me` | `pnpm-lock.yaml` (npm package author) | Harmless, third party |
| Bot identities (`Claude`, `github-actions[bot]`) | commit metadata | Harmless |

## 4. Licence
No `LICENSE` file and no `license` field in any `package.json`. Once public, the code is visible but **all rights reserved**: others may view and fork on GitHub, but may not legally copy, modify, redistribute or use it. Registry items (`@iodis`) and npm packages would carry no usage grant. Options, not applied:
- MIT or Apache-2.0 (permissive; Apache adds a patent grant): fits an open design system and shadcn-style registry.
- MPL-2.0: file-level copyleft.
- Source-available / custom licence, or keep unlicensed until the product decision.
The bundled Sofia Sans stays under OFL regardless. Add `license` to package manifests together with whichever option is chosen.

**Published 2026-12-08** as the fresh public repository `nedyo/iodisui-beta` with e-mail-free history; the old repository is kept privately as `nedyo/iodisui-beta-archive`.

## Not changed
No fixes were needed: no secret in the tree. Visibility, licence and history are untouched.

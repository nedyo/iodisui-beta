# Audit 023 — Independent review of Task 008 (full variable parity baseline)

- **Review date** December 3, 2026
- **Reviewer** Codex, independent and read-only. Claude Code, the task owner, recorded this audit from the review summary the Creative Director supplied and from the reviewer's evidence folder. The reviewer made no repository or Figma changes and did not rerun the accepted token suites. The Creative Director reports that ChatGPT also verified the remote HEAD.
- **Reviewed revision** `8a572c6bd805b96e0cc183e18bc20ccc53b95a4e` on `master`. Its parent is the Task 008 registration `5895df7348258226b4c803345508b6d5f1458c73`.
- **Subject** [Audit 022](022-task-008-full-variable-parity-baseline.md), its [evidence](evidence/022-task-008/) and the [Task 008 brief](../tasks/008-full-variable-parity-baseline.md).
- **Evidence** [`evidence/023-task-008-review/`](evidence/023-task-008-review/), kept separate from the original evidence. Its [README](evidence/023-task-008-review/README.md) lists the files, their hashes and the items missing from the supplied folder.
- **Legacy references** ADR and exporter citations refer to the read-only legacy checkout at `8ec83455c018ecb914affea4132c95381e7f85e0`.

## Verdict

**Codex independently confirmed the no-migration recommendation.** It found no actual binding discrepancy and no high-severity issue. Audit 022 needed four documentation corrections, F1 to F4, to classify the effect-style description suffix correctly and to narrow its integrity, comparator and negative-control claims. None of them changes a coverage count, a classification total in `results.json`, or the recommendation. Creative Director acceptance is pending.

## Repository synchronization and scope

`HEAD` and `origin/master` were both `8a572c6`, and the branch was in sync with its upstream. The Audit 022 commit changed 18 files: the project state, Audit 022, the task brief and the 15 evidence files ([`scope.log`](evidence/023-task-008-review/scope.log)). The repository scope was clean.

## Evidence status

Two bodies of evidence are kept apart:

- **Original.** [`evidence/022-task-008/`](evidence/022-task-008/), produced by Claude Code. This review changed none of its files. The corrections in F1 to F4 are made in the Markdown documents only. `compare.py`, `verify_integrity.py` and `results.json` are unchanged.
- **Independent.** [`evidence/023-task-008-review/`](evidence/023-task-008-review/), produced by Codex: `independent_checks.py`, the live-read scripts and responses, and the run logs, copied unchanged.

What each part supports:

- **Reproducible offline from the repository.** `integrity.log` and `comparison.log` are runs of the committed scripts. `independent_checks.py` is a separate reimplementation of the structural checks, together with probes of the committed comparator. Claude Code reran it once at `8a572c6`, and the output equals `independent-checks.log`.
- **Not reproducible.** The live reads are a corroboration at a point in time (`readAt` 10:57:15Z and 10:57:21Z on December 3, 2026). The responses carry no in-Figma hash, and no call log was supplied.
- **Missing.** The live call log, the run transcript, the written review report and any evidence of ChatGPT's remote-HEAD check were not in the folder. They are listed in the [evidence README](evidence/023-task-008-review/README.md#missing-from-the-supplied-folder), not reconstructed.

## Independent confirmations

Codex confirmed, independently of Audit 022's own runs:

- **Payloads and results.** All 10 payloads verify (`integrity.log`), and the 553 records reassemble. `compare.py` regenerates `results.json` byte for byte, SHA-256 `b5321ce8…` (`result-digest.log`). All 18 negative controls are detected (`comparison.log`).
- **Structure.** 553 unique IDs, keys and paths, 17 modes, 828 mapped slots, 557 alias edges, and all 120 resolution contexts walked (`independent-checks.log`).
- **Artifacts.** The 205 CSS and registry property names form the same set in `tokens.css` and `properties.json`.
- **Shadow bindings.** All six committed shadow layers carry the colour, y-offset and blur bindings that ADR-0011 requires, to the required paths.
- **Live corroboration.** Seven Beta variables across all six collections, six collection descriptors and three effect styles match the committed payloads. Seven Legacy records match the screening hashes, and their live keys differ from Beta's.
- **Scope.** The repository scope was clean.

## Findings

### F1 — The effect-style description suffix is an observed convention, not an approved contract

**Finding.** Audit 022 §4 counted the six effect-style descriptions of the form `<canonical description> Code: var(--io-shadow-<level>).` (3 styles × 2 modes) as *approved representation differences*, and `web-reverse` uses the suffix as the Figma source of the three shadow property names. No ADR defines the suffix. ADR-0011 defines the shadow mappings: the `Elevation/<Level>` styles and their bindings, and the composite `shadow/<level>` written into `semantic.<mode>` and emitted as `--io-shadow-<level>` (legacy `decisions/ADR-0011-elevation-and-layering.md`, *Consequences*, Figma and Code). The legacy exporter does not read the style description: it takes `$description` from its own `SHADOW_DESC` constant (legacy `scripts/export-tokens.py`, line 360). Codex's probe shows that the committed comparator enforces the suffix as if it were a contract: with the Raised suffix removed and the style and CSS values unchanged, it reports one `web-reverse` missing mapping and two `effects` genuine discrepancies.

**Required correction.** Reclassify the six observations as an observed convention, and cite ADR-0011 as the basis for the shadow mappings.

**Applied.** Audit 022 verdict, §4, §5, §8 and §9, the [Audit 022 evidence README](evidence/022-task-008/README.md#corrections-after-independent-review) and the task brief. `results.json` still labels the six findings *approved representation difference*, because the comparator is not changed. The documents now count them as 202 approved representation differences and 6 observations of a convention. The suffix needs no Figma change, and adopting it as a contract would need a separate decision.

### F2 — The integrity claims were broader than the evidence

**Finding.** Four claims in Audit 022 §1 and the evidence README went beyond what the mechanism shows:

- **Consistency, not provenance.** The SHA-256 in each payload is computed by the same extraction script that produced the data, and nothing signs it. A matching hash shows that the stored payload is internally consistent and was not altered in transcription. It does not independently establish that Figma produced the payload. Independent corroboration of the Figma source is limited to Codex's targeted live reads.
- **Incomplete set accepted.** `verify_integrity.py` checks whatever payload files are present. With both `plan.json` files removed from a scratch copy, it exits 0 on eight payloads.
- **Record-list hash.** `allRecordsSha256`, called the whole-graph hash in Audit 022, covers the ordered list of variable records only. It excludes the collection descriptors, including default modes, and the effect styles. Those are in `graph.json` and are covered only by that payload's own hash.
- **Truncated Legacy hashes.** The Legacy screen compares the first 16 hex characters (64 bits) of SHA-256 per record, per key and per collection. These are screening hashes, not full hashes.

**Required correction.** Narrow the integrity claims accordingly.

**Applied.** Audit 022 §1, §6 and §8, and the Audit 022 evidence README (*Contents*, *Expected results*, the integrity guards and *Legacy screening*). The docstring of `verify_integrity.py` and its *Contents* entry used the word *proves*. The script is not changed, and the README now states its narrower meaning.

### F3 — Comparator limitations were not documented

**Finding.** Codex's probes of the committed `compare.py` produced no actionable finding for four mutations that change the meaning of the evidence:

| Mutation | New actionable findings | Why it escapes |
|---|---|---|
| The `y` binding of the Raised key layer removed, its literal kept | none | An unbound effect field whose literal equals the referenced terminal is classified as an approved representation difference, for any field. ADR-0011 requires colour, y-offset and blur to be bound |
| The Semantic default mode changed from Light to Dark | none | Collection default modes are compared only inside the Legacy screen's collection body hash |
| The registry owner of `--io-shadow-raised` in `properties.json` changed from `color` to `surface` | none | The registry is checked for names and paths, not owners |
| A `--io-shadow-raised` override added to `tokens.css` at `width >= 40em` | none | Shadow composites are compared only at the `base` viewport (320px) on the `page` surface. The probe confirmed that the cascade value at 640px changes |

In addition, the 96 resolved `font/family/*` comparisons take the fallback list from canonical DTCG, not from Figma. On the Figma side they check the family name only.

These are blind spots, not findings in Beta. Codex separately confirmed the required colour, y-offset and blur bindings on all six committed shadow layers, so no required binding is missing.

**Required correction.** Document the limitations.

**Applied.** Audit 022 §4 (the font fallback group), §5 and §8, and the Audit 022 evidence README. The comparator is not repaired: that would need a separate authorization.

### F4 — The detached control is not an equal-value detachment

**Finding.** Audit 022 §5 described the `detached` control as *an alias replaced by its own resolved literal*. The committed control sets Density `radius/inline` in the Default mode (`53:0`) to the literal 4, while that alias resolves to 6. It therefore combines a detachment with a value change, which is why `resolution` and `static-css` also detect it. The same wording is in the comment at `compare.py` line 751. Codex substituted the actual resolved literal, 6. That equal-value detachment is still detected, by one `records` genuine discrepancy only, as expected when the value does not change.

**Required correction.** Correct the description, and record Codex's equal-value result.

**Applied.** Audit 022 §5 and the Audit 022 evidence README. `compare.py` and `results.json` are unchanged.

## Effect on the Audit 022 record

- **Counts.** All coverage counts, the classification totals in `results.json` and the 18 detected controls stand. The documents read the 208 approved representation differences as 202, plus 6 observations of a convention (F1).
- **Verdict and recommendation.** Still no genuine discrepancy, missing mapping or unresolved item. The existing variable architecture can be preserved, and no migration, rebinding or Figma change is recommended.
- **Integrity.** It is narrowed to payload consistency (F2). Independent corroboration of the Figma source comes from Codex's targeted live reads, not from the hashes.

## Limits of this review

- The live corroboration covers seven Beta variables, six collection descriptors, three effect styles and seven Legacy records. It is not a second full extraction.
- The comparator blind spots in F3 are documented, not repaired. Mutations of those kinds would currently pass the committed comparator.
- Like Audit 022, this review establishes no visual, accessibility or runtime equivalence.

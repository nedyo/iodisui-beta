// gate-guard: fail when a PR changes CI, test or lint configuration, or visual baselines, without the matching label.
//   gates-approved      covers everything below
//   baselines-approved  covers *-snapshots/** only
// Always passes outside a PR (push to master). Writes the result as JSON to the `result` step output.
import { appendFileSync } from "node:fs";
import { ghAll, findPullRequest } from "./github.mjs";

const gateRules = [
  /^\.github\//,
  /^\.claude\/settings\.json$/,
  /(^|\/)playwright\.config\.[^/]+$/,
  /(^|\/)vitest\.config\.[^/]+$/,
  /(^|\/)\.stylelintrc[^/]*$/,
  /(^|\/)stylelint\.config\.[^/]+$/,
  /(^|\/)eslint\.config\.[^/]+$/,
  /(^|\/)\.eslintrc[^/]*$/,
  /(^|\/)\.storybook\/(test-runner|main)\.[^/]+$/,
];
const snapshotRule = /(^|\/)[^/]*-snapshots\//;

const sha = process.env.HEAD_SHA;
const pr = await findPullRequest(sha);
let result = { pr: null, gates: [], snapshots: [], ok: true, reason: "not a pull request" };

if (pr) {
  const labels = pr.labels.map((l) => l.name);
  const files = (await ghAll(`/pulls/${pr.number}/files`)).flatMap((f) => [f.filename, f.previous_filename].filter(Boolean));
  const gates = [...new Set(files.filter((f) => gateRules.some((r) => r.test(f))))];
  const snapshots = [...new Set(files.filter((f) => snapshotRule.test(f)))];
  const gatesOk = gates.length === 0 || labels.includes("gates-approved");
  const snapshotsOk = snapshots.length === 0 || labels.includes("gates-approved") || labels.includes("baselines-approved");
  const ok = gatesOk && snapshotsOk;
  result = { pr: pr.number, gates, snapshots, ok, reason: ok ? "ok" : "missing approval label" };
  if (!gatesOk) console.error(`::error::CI, test or lint configuration changed without the label gates-approved:\n  ${gates.join("\n  ")}`);
  if (!snapshotsOk) console.error(`::error::Visual baselines changed without the label baselines-approved (or gates-approved): ${snapshots.length} file(s)`);
}

console.log(JSON.stringify(result, null, 2));
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `result=${JSON.stringify(result)}\n`);
process.exit(result.ok ? 0 : 1);

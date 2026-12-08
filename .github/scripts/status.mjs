// Writes status-<check>-<engine>.json for the report: step outcomes plus axe violation count or changed-screenshot count.
// Usage: node status.mjs <storybook|visual|deploy> <engine> key=outcome ...   (run from the repository root)
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const [check, engine, ...pairs] = process.argv.slice(2);
const out = { check, engine, ...Object.fromEntries(pairs.map((p) => [p.slice(0, p.indexOf("=")), p.slice(p.indexOf("=") + 1)])) };

if (check === "storybook") {
  // The test log (axe.log, from tee) reports axe-playwright failures as "N accessibility violations were detected".
  const file = "axe.log";
  out.axeViolations = 0;
  if (existsSync(file)) {
    const text = readFileSync(file, "utf8");
    for (const m of text.matchAll(/(\d+) accessibility violations? w/g)) out.axeViolations += Number(m[1]);
  }
}
if (check === "visual") {
  const file = "apps/docs/visual-results/results.json";
  out.changed = 0;
  if (existsSync(file)) {
    const walk = (suite) => {
      for (const spec of suite.specs ?? []) if (!spec.ok) out.changed++;
      for (const s of suite.suites ?? []) walk(s);
    };
    for (const s of JSON.parse(readFileSync(file, "utf8")).suites ?? []) walk(s);
  }
  out.status = out.status ?? "failure";
  if (process.env.DIFF_URL) out.diffUrl = process.env.DIFF_URL;
}
if (check === "deploy" && process.env.DEPLOY_URL) out.url = process.env.DEPLOY_URL;
writeFileSync(`status-${check}-${engine}.json`, JSON.stringify(out));
console.log(out);

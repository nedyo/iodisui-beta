// Task 009B.1: runs the environment check, then every native probe on every route, each in its own Node process.
// Exit 0 only if every step exits 0. Usage, from the workspace root:
//   node experiments/003-button-preflight/scripts/run-probes.mjs [route-or-engine ...]
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
// selftest.mjs runs last: it reads the evidence the probes have just written.
const steps = ["environment-check.mjs", "probe-coordinate-input.mjs", "probe-focus-sequence.mjs",
  "probe-keyboard-activation.mjs", "probe-formdata-submitter.mjs", "selftest.mjs"];
let ok = true;
for (const s of steps) {
  const args = ["environment-check.mjs", "selftest.mjs"].includes(s) ? [] : process.argv.slice(2);
  const r = spawnSync(process.execPath, [join(here, s), ...args], { stdio: "inherit" });
  ok &&= r.status === 0;
}
console.log(`all probe steps passed: ${ok}`);
process.exitCode = ok ? 0 : 1;

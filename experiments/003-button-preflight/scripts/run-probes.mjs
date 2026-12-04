// Task 009B: runs the readiness check, then every native probe on every route, each in its own Node process, then the
// self-test. The previous readiness record is removed first, so a check that cannot complete leaves no record and every
// probe route is NOT RUN (lib/engines.mjs readiness gate). Exit 0 only if every step exits 0; a probe exits 0 when each
// route is PASS or UNSUPPORTED. Usage, from the workspace root:
//   node experiments/003-button-preflight/scripts/run-probes.mjs [route-or-engine ...]
import { spawnSync } from "node:child_process";
import { rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
rmSync(join(here, "../evidence/environment.json"), { force: true });
// 009B.1 probes, then the 009B.2 and 009B.3 probes; selftest.mjs runs last: it reads the evidence the probes have just written.
const steps = ["environment-check.mjs", "probe-coordinate-input.mjs", "probe-focus-sequence.mjs",
  "probe-keyboard-activation.mjs", "probe-formdata-submitter.mjs",
  "probe-touch-hover.mjs", "probe-forced-colors.mjs", "probe-clock-mutations.mjs",
  "probe-render-clock.mjs", "probe-accessible-name.mjs", "selftest.mjs"];
let ok = true;
for (const s of steps) {
  const args = ["environment-check.mjs", "selftest.mjs"].includes(s) ? [] : process.argv.slice(2);
  const r = spawnSync(process.execPath, [join(here, s), ...args], { stdio: "inherit" });
  ok &&= r.status === 0;
}
console.log(`all probe steps passed: ${ok}`);
process.exitCode = ok ? 0 : 1;

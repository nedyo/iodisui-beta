// Task 009B.1 environment readiness check. Installs nothing and runs none of the Audit 024 §9 experiments.
// It also enforces the approved versions (lib/approved.mjs): Playwright 1.65.1 pinned, locked and installed, the
// expected managed builds, and the browser version each route reports. Any departure exits 1.
// It loads the existing locked Playwright 1.65.1 from packages/tokens/browser, launches its managed browser builds,
// opens the fixture, and confirms that the harness and the canonical tokens load. Writes evidence/environment.json
// (no local paths). Usage, from the workspace root:
//   node experiments/003-button-preflight/scripts/environment-check.mjs
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import os from "node:os";
import { APPROVED, checkApproved, routeReady } from "./lib/approved.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const experiment = resolve(here, "..");
const workspace = resolve(experiment, "../..");
const packageDir = join(workspace, "packages/tokens/browser");
const req = createRequire(join(packageDir, "package.json"));
const { chromium, firefox, webkit } = req("playwright");

const pinned = JSON.parse(readFileSync(join(packageDir, "package.json"), "utf8")).devDependencies.playwright;
const lock = JSON.parse(readFileSync(join(packageDir, "package-lock.json"), "utf8"));
const installed = JSON.parse(readFileSync(req.resolve("playwright/package.json"), "utf8")).version;
const coreInstalled = JSON.parse(readFileSync(req.resolve("playwright-core/package.json"), "utf8")).version;
const expectedBuilds = JSON.parse(readFileSync(join(dirname(req.resolve("playwright-core/package.json")), "browsers.json"), "utf8"))
  .browsers.filter((b) => ["chromium", "chromium-headless-shell", "firefox", "webkit"].includes(b.name));

// Playwright's browser cache: PLAYWRIGHT_BROWSERS_PATH or the Windows default. Only presence is recorded.
const cache = process.env.PLAYWRIGHT_BROWSERS_PATH || join(os.homedir(), "AppData/Local/ms-playwright");
const cacheDir = (b) => `${b.name.replace(/-/g, "_")}-${b.revision}`;

// Playwright-managed builds only (Creative Director, December 3, 2026). The default headless Chromium launch runs
// Chrome Headless Shell; channel "chromium" runs the full Chrome for Testing build of the same revision.
const routes = [
  { id: "chromium-headless-shell", engine: "chromium", route: "playwright-build (default: chromium-headless-shell)", type: chromium, opts: {} },
  { id: "chromium-cft", engine: "chromium", route: "playwright-build (channel chromium: Chrome for Testing)", type: chromium, opts: { channel: "chromium" } },
  { id: "firefox", engine: "firefox", route: "playwright-build", type: firefox, opts: {} },
  { id: "webkit", engine: "webkit", route: "playwright-build", type: webkit, opts: {} },
];

const fixtureUrl = pathToFileURL(join(experiment, "fixture/index.html")).href;
const results = [];
for (const r of routes) {
  const row = { id: r.id, engine: r.engine, route: r.route };
  let browser;
  try {
    browser = await r.type.launch({ headless: true, timeout: 30000, ...r.opts });
    row.version = browser.version();
    const page = await browser.newPage();
    await page.goto(fixtureUrl);
    Object.assign(row, await page.evaluate(() => ({
      harness: typeof window.__preflight === "object",
      buttons: window.__preflight?.buttons.filter((id) => document.getElementById(id)).length ?? 0,
      tokensLoaded: getComputedStyle(document.documentElement).getPropertyValue("--io-stroke-focus-outer").trim() === "2px",
      userAgent: navigator.userAgent,
    })));
  } catch (e) {
    row.error = String(e.message).split("\n")[0].replace(/[A-Z]:\\[^ ]*/g, "<path>");
  } finally {
    await browser?.close().catch(() => {});
  }
  // The stored result is derived from the underlying checks by the shared predicate the readiness gate rederives.
  row.ready = routeReady(row);
  results.push(row);
  console.log(`${row.ready ? "READY " : "ABSENT"} ${row.engine.padEnd(8)} ${row.route}${row.version ? `  ${row.version}` : ""}${row.error ? `  (${row.error})` : ""}`);
}

const evidence = {
  task: "009B.1",
  node: process.version,
  platform: `${os.platform()} ${os.release()}`,
  playwright: {
    pinned, locked: lock.packages["node_modules/playwright"].version,
    lockedCore: lock.packages["node_modules/playwright-core"].version, installed, coreInstalled,
  },
  expectedBuilds: expectedBuilds.map((b) => ({ name: b.name, revision: b.revision, browserVersion: b.browserVersion, present: existsSync(join(cache, cacheDir(b))) })),
  routes: results,
};
evidence.approved = APPROVED;
evidence.departures = checkApproved(evidence);
mkdirSync(join(experiment, "evidence"), { recursive: true });
writeFileSync(join(experiment, "evidence/environment.json"), JSON.stringify(evidence, null, 2) + "\n");
const allReady = results.every(routeReady) && evidence.expectedBuilds.every((b) => b.present);
for (const d of evidence.departures) console.log(`NOT APPROVED  ${d}`);
console.log(`managed builds present and every route ready: ${allReady}; approved versions: ${evidence.departures.length === 0}`);
process.exitCode = allReady && evidence.departures.length === 0 ? 0 : 1;

// Task 009B approved versions (Creative Director, December 3, 2026; Task 009B.1 result). Pure data and a pure check, so
// the readiness script enforces them and the self-test can feed it mismatches. No Playwright import here.
export const APPROVED = {
  playwright: "1.65.1",
  // Playwright-managed builds expected by the 1.65.1 pin: revision and browser version.
  builds: {
    "chromium": { revision: "1255", browserVersion: "159.0.8154.6" },
    "chromium-headless-shell": { revision: "1255", browserVersion: "159.0.8154.6" },
    "firefox": { revision: "1572", browserVersion: "159.0" },
    "webkit": { revision: "2388", browserVersion: "27.2" },
  },
  // browser.version() reported by each launched route.
  routes: {
    "chromium-headless-shell": "159.0.8154.6",
    "chromium-cft": "159.0.8154.6",
    "firefox": "159.0",
    "webkit": "27.2",
  },
};

// Returns the list of departures from APPROVED in a readiness evidence object; empty means compliant. Missing values
// count as departures, so an absent route or build cannot pass.
export function checkApproved(evidence, approved = APPROVED) {
  const out = [];
  for (const key of ["pinned", "locked", "lockedCore", "installed", "coreInstalled"]) {
    const v = evidence?.playwright?.[key];
    if (v !== approved.playwright) out.push(`playwright.${key}: ${v ?? "missing"} (approved ${approved.playwright})`);
  }
  for (const [name, want] of Object.entries(approved.builds)) {
    const b = evidence?.expectedBuilds?.find((x) => x.name === name);
    if (!b) { out.push(`build ${name}: missing`); continue; }
    if (b.revision !== want.revision) out.push(`build ${name} revision: ${b.revision} (approved ${want.revision})`);
    if (b.browserVersion !== want.browserVersion) out.push(`build ${name} browserVersion: ${b.browserVersion} (approved ${want.browserVersion})`);
    if (b.present !== true) out.push(`build ${name}: not present in the Playwright cache`);
  }
  for (const [id, want] of Object.entries(approved.routes)) {
    const r = evidence?.routes?.find((x) => x.id === id);
    if (!r) { out.push(`route ${id}: missing`); continue; }
    if (r.version !== want) out.push(`route ${id} version: ${r.version ?? "missing"} (approved ${want})`);
  }
  return out;
}

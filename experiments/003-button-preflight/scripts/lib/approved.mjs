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
// count as departures, so an absent route or build cannot pass. Task 009B.2 correction: the build and route lists must
// be lists holding exactly the approved set, each entry once; a non-list, an unapproved entry or a duplicate is a
// departure, and a malformed record is reported, never thrown on.
export function checkApproved(evidence, approved = APPROVED) {
  const out = [];
  for (const key of ["pinned", "locked", "lockedCore", "installed", "coreInstalled"]) {
    const v = evidence?.playwright?.[key];
    if (v !== approved.playwright) out.push(`playwright.${key}: ${v ?? "missing"} (approved ${approved.playwright})`);
  }
  const exactSet = (list, label, key, names) => {
    if (!Array.isArray(list)) { out.push(`${label}: not a list`); return []; }
    const rows = list.filter((x) => x !== null && typeof x === "object" && !Array.isArray(x));
    if (rows.length !== list.length) out.push(`${label}: ${list.length - rows.length} malformed entries`);
    for (const x of rows) if (!names.includes(x[key])) out.push(`${label} ${x[key] ?? "unnamed"}: not approved`);
    for (const n of names) { const k = rows.filter((x) => x[key] === n).length; if (k > 1) out.push(`${label} ${n}: recorded ${k} times`); }
    return rows;
  };
  const builds = exactSet(evidence?.expectedBuilds, "build", "name", Object.keys(approved.builds));
  for (const [name, want] of Object.entries(approved.builds)) {
    const b = builds.find((x) => x.name === name);
    if (!b) { out.push(`build ${name}: missing`); continue; }
    if (b.revision !== want.revision) out.push(`build ${name} revision: ${b.revision} (approved ${want.revision})`);
    if (b.browserVersion !== want.browserVersion) out.push(`build ${name} browserVersion: ${b.browserVersion} (approved ${want.browserVersion})`);
    if (b.present !== true) out.push(`build ${name}: not present in the Playwright cache`);
  }
  const routes = exactSet(evidence?.routes, "route", "id", Object.keys(approved.routes));
  for (const [id, want] of Object.entries(approved.routes)) {
    const r = routes.find((x) => x.id === id);
    if (!r) { out.push(`route ${id}: missing`); continue; }
    if (r.version !== want) out.push(`route ${id} version: ${r.version ?? "missing"} (approved ${want})`);
  }
  return out;
}

// The single readiness predicate (009B.2 second correction), shared by environment-check.mjs, which derives each route's
// stored ready value from it, and the readiness gate, which rederives it instead of trusting the stored value. A route
// is ready only when the fixture harness loaded (harness === true), all six buttons exist (buttons === 6) and the
// canonical tokens applied (tokensLoaded === true). Strict equality: a missing, mistyped or other value fails.
export const READINESS_CHECKS = { harness: true, buttons: 6, tokensLoaded: true };
export function readinessFailures(row) {
  if (row === null || typeof row !== "object" || Array.isArray(row)) return ["route row: not an object"];
  return Object.entries(READINESS_CHECKS).filter(([k, want]) => row[k] !== want)
    .map(([k, want]) => `${k}: ${Object.hasOwn(row, k) ? JSON.stringify(row[k]) : "missing"} (required ${want})`);
}
export const routeReady = (row) => readinessFailures(row).length === 0;

// Key-order-independent JSON equality, for comparing a recorded approved block with APPROVED.
const canon = (v) => Array.isArray(v) ? v.map(canon)
  : v !== null && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k])])) : v;
export const sameJson = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));

// Publishes deploy/site to the gh-pages branch: master at the root (keeps pr-* folders), a PR at pr-<number>/.
// GitHub Pages serves the gh-pages branch (one-time repository setting). Needs the pages: write permission for the build request. Env: GH_TOKEN, GITHUB_REPOSITORY, PAGES_DIR ("" = root).
import { execFileSync } from "node:child_process";
import { cpSync, rmSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";

const { GH_TOKEN, GITHUB_REPOSITORY, PAGES_DIR = "" } = process.env;
if (!/^pr-\d+$|^$/.test(PAGES_DIR)) throw new Error(`Unexpected PAGES_DIR: ${PAGES_DIR}`);
const auth = `AUTHORIZATION: basic ${Buffer.from(`x-access-token:${GH_TOKEN}`).toString("base64")}`;
const remote = `https://github.com/${GITHUB_REPOSITORY}.git`;
const git = (args, opts = {}) => execFileSync("git", args, { stdio: ["ignore", "pipe", "pipe"], encoding: "utf8", ...opts });
const gitNet = (cwd, args) => git(["-c", `http.extraheader=${auth}`, ...args], { cwd });

rmSync("pages-checkout", { recursive: true, force: true });
let exists = true;
try { gitNet(".", ["clone", "--depth", "1", "--branch", "gh-pages", remote, "pages-checkout"]); }
catch { exists = false; }
if (!exists) {
  mkdirSync("pages-checkout");
  git(["init", "-q", "-b", "gh-pages"], { cwd: "pages-checkout" });
  git(["remote", "add", "origin", remote], { cwd: "pages-checkout" });
}

const root = "pages-checkout";
const target = PAGES_DIR ? `${root}/${PAGES_DIR}` : root;
if (PAGES_DIR) rmSync(target, { recursive: true, force: true });
else for (const f of readdirSync(root)) if (f !== ".git" && !/^pr-\d+$/.test(f)) rmSync(`${root}/${f}`, { recursive: true, force: true });
cpSync("deploy/site", target, { recursive: true });
writeFileSync(`${root}/.nojekyll`, "");

git(["add", "-A"], { cwd: root });
if (!git(["status", "--porcelain"], { cwd: root }).trim()) { console.log("gh-pages already up to date"); process.exit(0); }
git(["-c", "user.name=github-actions[bot]", "-c", "user.email=41898282+github-actions[bot]@users.noreply.github.com", "commit", "-q", "-m", `Publish ${PAGES_DIR || "master"} @ ${process.env.HEAD_SHA ?? ""}`], { cwd: root });
for (let i = 1; ; i++) {
  try { gitNet(root, ["push", "origin", "HEAD:gh-pages"]); break; }
  catch (err) {
    if (i === 4) throw err;
    // Another publish landed first: replay ours on top. No conflict strategy: a real conflict fails the job (never auto-resolved).
    gitNet(root, ["pull", "--rebase", "origin", "gh-pages"]);
  }
}
console.log(`Published ${PAGES_DIR || "root"} to gh-pages`);

// A push made with GITHUB_TOKEN does not trigger a Pages build (GitHub docs), so request one explicitly.
// Before Pages is enabled in the repository settings this returns 404: warn, do not fail (enabling Pages builds the branch itself).
try {
  execFileSync("gh", ["api", "-X", "POST", `repos/${GITHUB_REPOSITORY}/pages/builds`, "--silent"], { stdio: ["ignore", "pipe", "pipe"], encoding: "utf8", env: process.env });
  console.log("Requested a GitHub Pages build");
} catch (err) {
  console.log(`::warning::Pages build not requested (is Pages enabled with source gh-pages?): ${String(err.stderr || err.message).trim()}`);
}

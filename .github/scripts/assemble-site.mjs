// Builds deploy/site for GitHub Pages (gh-pages branch): Storybook at /, the built @iodis registry at /r/.
import { cpSync, rmSync, mkdirSync } from "node:fs";

rmSync("deploy/site", { recursive: true, force: true });
mkdirSync("deploy/site", { recursive: true });
cpSync("apps/docs/storybook-static", "deploy/site", { recursive: true });
cpSync("registry/dist", "deploy/site/r", { recursive: true });
console.log("deploy/site assembled");

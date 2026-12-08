// Phase 2D.3: the ADR-0013 PostCSS chain, and the only file that loads PostCSS. It uses the exact pins in this package:
// @csstools/postcss-global-data injects packages/tokens/generated/media.css into every file, then postcss-custom-media expands the
// aliases. The checks in consume.mjs read the output text with their own parser and never call PostCSS.
//
// Builds (minimal model, no application pipeline, approved December 3, 2026):
//   development  each fixture file processed on its own, unminified, with an inline source map
//   production   the same chain on each file on its own, then bundled in import order, with no source map
// Minification and CSS Modules class hashing are not modelled (reported as not covered).
//
// `variant` exists only for the negative controls; "adr" is the contract.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { basename, join } from "node:path";

const req = createRequire(import.meta.url);
const postcss = req("postcss");
const globalData = req("@csstools/postcss-global-data");
const customMedia = req("postcss-custom-media");

// Installed versions, read from node_modules (the packages do not all export package.json).
export const versions = () => Object.fromEntries(["postcss", "postcss-custom-media", "@csstools/postcss-global-data"]
  .map((p) => [p, JSON.parse(readFileSync(join(import.meta.dirname, "node_modules", p, "package.json"), "utf8")).version]));

export const VARIANTS = {
  adr: "global-data (media.css) before custom-media, every file, both builds",
  "no-global-data": "custom-media alone: each file sees no definitions",
  reversed: "custom-media before global-data",
  preserve: "custom-media with preserve: true (keeps the authored alias rules)",
  "production-module-alone": "production: the CSS Module is processed without injection (a global import of media.css only)",
};

function plugins(variant, mediaFile, build, file) {
  const gd = () => globalData({ files: [mediaFile] });
  if (variant === "no-global-data") return [customMedia()];
  if (variant === "reversed") return [customMedia(), gd()];
  if (variant === "preserve") return [gd(), customMedia({ preserve: true })];
  if (variant === "production-module-alone" && build === "production" && file.endsWith(".module.css")) return [customMedia()];
  if (variant === "adr" || variant === "production-module-alone") return [gd(), customMedia()];
  throw new Error(`unknown chain variant ${variant}`);
}

// files: [{ path, css }] in import order. Returns { development: { name: css }, production: { "bundle.css": css }, warnings }.
export async function build({ files, mediaFile, variant = "adr" }) {
  const out = { development: {}, production: {}, warnings: [] };
  const bundle = [];
  for (const build of ["development", "production"]) {
    for (const f of files) {
      const name = basename(f.path);
      const r = await postcss(plugins(variant, mediaFile, build, name)).process(f.css, {
        from: f.path, to: name, map: build === "development" ? { inline: true, sourcesContent: true } : false,
      });
      for (const w of r.warnings()) out.warnings.push(`${build} ${name}: ${w.text}`);
      if (build === "development") out.development[name] = r.css;
      else bundle.push(r.css.trimEnd());
    }
  }
  out.production["bundle.css"] = bundle.join("\n") + "\n";
  return out;
}

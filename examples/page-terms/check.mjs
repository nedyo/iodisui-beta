// Checks the PAGE terms-of-use example against the Figma Beta Link values and records a visual comparison.
// Reuses the validation-only Playwright 1.65.1 pin of experiments/001-native-link/tooling (no new dependency).
// Usage (from the repository root): node examples/page-terms/check.mjs [chromium|firefox|webkit ...]
// Exit 0 when every counted check passes, 1 when one fails, 2 on a harness error.
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..");
const require = createRequire(join(ROOT, "experiments", "001-native-link", "tooling", "package.json"));
const pw = require("playwright");
const EVIDENCE = join(HERE, "evidence");

// Figma Beta values bound on the PAGE Default panels (Audit 020 §3; get_variable_defs on 189:70, 2026-12-07).
const FIGMA = {
  light: { link: "#482ec7", hover: "#201a59", outer: "#5a3ff0", inner: "#ffffff", row: "beta-189-57-light-inline-row.png" },
  dark: { link: "#b1b7fe", hover: "#e9ebfe", outer: "#7067fe", inner: "#0e0e10", row: "beta-189-203-dark-inline-row.png" },
};

const FIGMA_LABEL = "Всички проекти"; // the label on the Figma Beta panels 189:57 and 189:203

const hex = (rgb) => {
  const m = rgb.match(/\d+(\.\d+)?/g);
  return m ? "#" + m.slice(0, 3).map((n) => Math.round(+n).toString(16).padStart(2, "0")).join("") : rgb;
};

const engines = process.argv.slice(2).length ? process.argv.slice(2) : ["chromium", "firefox", "webkit"];
const results = { date: new Date().toISOString(), engines: {} };
let failed = 0;

async function runEngine(name) {
  const browser = await pw[name].launch();
  const out = { version: browser.version(), checks: [] };
  const check = (label, pass, detail) => {
    out.checks.push({ label, pass: pass === null ? null : !!pass, detail });
    if (pass === false) { failed++; console.log(`  FAIL ${name} ${label} ${JSON.stringify(detail)}`); }
  };
  try {
    for (const mode of ["light", "dark"]) {
      const f = FIGMA[mode];
      const ctx = await browser.newContext({ viewport: { width: 640, height: 200 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      const url = pathToFileURL(join(HERE, "index.html")).href + `?mode=${mode}`;
      await page.goto(url);
      // Sofia Sans comes from the pinned example asset (fonts/README.md). Wait for both weights before any capture.
      const ensureFace = () => page.evaluate(async () => {
        // allSettled: a missing or broken asset must fail the checks below, not stop the harness.
        await Promise.allSettled(["400", "600"].map((w) => document.fonts.load(`${w} 16px "Sofia Sans"`, "Всички условия")));
        await document.fonts.ready;
        return [...document.fonts].filter((x) => x.family.replace(/["']/g, "") === "Sofia Sans").map((x) => x.status);
      });
      // Comparison only: the first link takes the Figma panel label, so both rows show the same text.
      const setLabel = () => page.evaluate((t) => { document.querySelector("#link-terms .io-link__label").textContent = t; }, FIGMA_LABEL);
      // Same text, weight and size with Sofia Sans first and two different fallbacks: equal widths mean every glyph
      // came from Sofia Sans. The fallback-only width shows that the probe can tell the faces apart.
      const rendered = () => page.evaluate(() => {
        const probe = (text, weight, family) => {
          const s = document.createElement("span");
          s.style.cssText = `position:absolute;white-space:nowrap;font:${weight} 16px ${family}`;
          s.textContent = text;
          document.body.append(s);
          const w = s.getBoundingClientRect().width;
          s.remove();
          return w;
        };
        return [["#p-terms", "400"], ["#p-terms-strong", "600"], ["#link-terms .io-link__label", "400"]].map(([sel, w]) => {
          const t = document.querySelector(sel).textContent.replace(/\s+/g, " ").trim();
          const a = probe(t, w, '"Sofia Sans", monospace'), b = probe(t, w, '"Sofia Sans", serif'), c = probe(t, w, "monospace");
          return { sel, weight: w, pass: Math.abs(a - b) < 0.01 && Math.abs(a - c) > 1, widths: [a, b, c].map((x) => +x.toFixed(2)) };
        });
      });
      const faces = await ensureFace();
      await setLabel();
      check(`${mode} Sofia Sans faces loaded from the pinned asset`, faces.length > 0 && faces.every((s) => s === "loaded"), faces);
      const r1 = await rendered();
      check(`${mode} text renders in Sofia Sans (Body/M 400, Body/M Strong 600, comparison label)`, r1.every((x) => x.pass), r1);
      if (name === "chromium") {
        // Chromium reports the face it actually used for each node's text.
        const cdp = await ctx.newCDPSession(page);
        await cdp.send("DOM.enable");
        await cdp.send("CSS.enable");
        const { root } = await cdp.send("DOM.getDocument");
        const used = {};
        for (const sel of ["#p-terms", "#link-terms .io-link__label", "#p-terms-strong", "#link-terms-strong .io-link__label"]) {
          const { nodeId } = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector: sel });
          used[sel] = (await cdp.send("CSS.getPlatformFontsForNode", { nodeId })).fonts;
        }
        const all = Object.values(used).flat();
        check(`${mode} Chromium platform font = Sofia Sans (custom) for both paragraphs and labels`,
          Object.values(used).every((u) => u.length) && all.every((x) => x.familyName === "Sofia Sans" && x.isCustomFont), used);
        await cdp.detach();
      }
      const read = () => page.evaluate(() => {
        const a = document.querySelector("#link-terms"), l = a.querySelector(".io-link__label");
        const s = getComputedStyle(a), ls = getComputedStyle(l);
        const strong = document.querySelector("#link-terms-strong .io-link__label");
        const r = a.getBoundingClientRect();
        return {
          color: s.color, outlineColor: s.outlineColor, outlineStyle: s.outlineStyle, outlineWidth: s.outlineWidth,
          outlineOffset: s.outlineOffset, boxShadow: s.boxShadow, focusVisible: a.matches(":focus-visible"),
          active: document.activeElement && document.activeElement.id,
          weight: ls.fontWeight, paraWeight: getComputedStyle(a.parentElement).fontWeight,
          strongWeight: getComputedStyle(strong).fontWeight, strongParaWeight: getComputedStyle(strong.closest("p")).fontWeight,
          family: ls.fontFamily, size: ls.fontSize, lineHeight: ls.lineHeight, decoration: ls.textDecorationLine,
          rect: { x: r.x, y: r.y, width: r.width, height: r.height },
        };
      });
      // The link box plus the 4px focus ring (outer 2px band at a 2px offset).
      const shot = async (r) => page.screenshot({ clip: { x: r.x - 4, y: r.y - 4, width: r.width + 8, height: r.height + 8 } });
      const clips = {};

      const d = await read();
      check(`${mode} default colour = Figma context/link/default ${f.link}`, hex(d.color) === f.link, hex(d.color));
      check(`${mode} label underlined`, d.decoration.includes("underline"), d.decoration);
      check(`${mode} Body/M typography inherited (16px / 24px)`, d.size === "16px" && d.lineHeight === "24px", [d.size, d.lineHeight]);
      check(`${mode} font-family declares Sofia Sans first`, /^"?Sofia Sans/.test(d.family), d.family);
      check(`${mode} PAGE weight inherits Body/M (400)`, d.weight === d.paraWeight && d.weight === "400", [d.weight, d.paraWeight]);
      check(`${mode} PAGE weight inherits Body/M Strong (600)`, d.strongWeight === d.strongParaWeight && d.strongWeight === "600", [d.strongWeight, d.strongParaWeight]);
      check(`${mode} no focus ring at rest`, d.outlineStyle === "none" && d.boxShadow === "none", [d.outlineStyle, d.boxShadow]);
      clips.default = await shot(d.rect);

      await page.mouse.move(d.rect.x + 10, d.rect.y + d.rect.height / 2);
      await page.waitForTimeout(300); // colour transition (120ms)
      const h = await read();
      check(`${mode} hover colour = Figma context/link/hover ${f.hover}`, hex(h.color) === f.hover, hex(h.color));
      clips.hover = await shot(h.rect);

      await page.mouse.down();
      await page.waitForTimeout(300);
      const p = await read();
      check(`${mode} pressed colour = hover colour`, hex(p.color) === f.hover, hex(p.color));
      clips.pressed = await shot(p.rect);
      await page.mouse.move(600, 190);
      await page.mouse.up();
      await page.waitForTimeout(300);

      await page.goto(url);
      await ensureFace();
      await setLabel();
      await page.keyboard.press("Tab");
      let k = await read();
      if (k.active === "link-terms") {
        check(`${mode} Tab reaches the link`, true, k.active);
      } else {
        // WebKit, like Safari, does not tab to links by default (tabsToLinks off); record it, then focus by script.
        check(`${mode} Tab reaches the link (engine default: not reached)`, name === "webkit" ? null : false, k.active);
        await page.focus("#link-terms");
        k = await read();
      }
      await page.waitForTimeout(300);
      k = await read();
      check(`${mode} :focus-visible on keyboard focus`, k.focusVisible, k.focusVisible);
      check(`${mode} outer band ${f.outer}, 2px, offset 2px (total 4px)`,
        hex(k.outlineColor) === f.outer && k.outlineStyle === "solid" && k.outlineWidth === "2px" && k.outlineOffset === "2px",
        [hex(k.outlineColor), k.outlineStyle, k.outlineWidth, k.outlineOffset]);
      check(`${mode} inner band ${f.inner}, 2px`, hex(k.boxShadow) === f.inner && /\b2px\b/.test(k.boxShadow), k.boxShadow);
      check(`${mode} focus keeps default colour`, hex(k.color) === f.link, hex(k.color));
      clips.focus = await shot(k.rect);

      await page.keyboard.press("Enter");
      await page.waitForURL(/terms\.html/, { timeout: 5000 }).catch(() => {});
      const title = await page.title();
      check(`${mode} Enter navigates to terms.html in the same tab`, page.url().includes("/terms.html") && title === "Условия за ползване" && ctx.pages().length === 1, [page.url().split("/").pop(), title]);

      if (name === "chromium") {
        // Visual comparison: Figma Beta row (inline · none · false) above the code rendering, same state order.
        const figma = readFileSync(join(EVIDENCE, "figma", f.row)).toString("base64");
        const img = (b) => `data:image/png;base64,${b.toString("base64")}`;
        const cells = ["default", "hover", "pressed", "focus"].map((s) => `<img src="${img(clips[s])}">`).join("");
        const bg = mode === "light" ? "#ffffff" : "#0e0e10", fg = mode === "light" ? "#0c0c10" : "#ececf2";
        const cmp = await ctx.newPage();
        await cmp.setViewportSize({ width: 944, height: 120 });
        await cmp.setContent(`<body style="margin:8px;background:${bg};color:${fg};font:12px system-ui">
          <div>Figma Beta ${mode} — default · hover · pressed · focus</div><img src="data:image/png;base64,${figma}">
          <div style="margin-top:8px">Code (examples/page-terms, Chromium ${out.version}, Sofia Sans 4.101; label set to the Figma panel text)</div><div style="display:grid;grid-template-columns:repeat(4,171px);padding-left:244px">${cells}</div></body>`);
        mkdirSync(join(EVIDENCE, "chromium"), { recursive: true });
        await cmp.screenshot({ path: join(EVIDENCE, `comparison-${mode}.png`), fullPage: true });
        for (const [s, b] of Object.entries(clips)) writeFileSync(join(EVIDENCE, "chromium", `${mode}-${s}.png`), b);
      }
      await ctx.close();
    }
  } finally {
    await browser.close();
  }
  return out;
}

try {
  for (const e of engines) {
    results.engines[e] = await runEngine(e);
    const c = results.engines[e].checks;
    console.log(`${e} ${results.engines[e].version}: ${c.filter((x) => x.pass).length}/${c.filter((x) => x.pass !== null).length} passed, ${c.filter((x) => x.pass === null).length} engine-default`);
  }
} catch (err) {
  console.error("HARNESS ERROR", err);
  process.exit(2);
}
writeFileSync(join(EVIDENCE, "results.json"), JSON.stringify(results, null, 2) + "\n");
process.exit(failed ? 1 : 0);

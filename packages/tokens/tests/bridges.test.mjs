// Stage 0.5: the Tailwind v4 and Bootstrap 5.3 bridges. Pure functions of properties.json, so they are checked
// against the tracked property list without a build.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { GENERATED } from "../compile.mjs";
import { bootstrap, tailwind } from "../bridges.mjs";

const props = Object.keys(JSON.parse(readFileSync(join(GENERATED, "properties.json"), "utf8")));
const read = (f) => readFileSync(join(GENERATED, f), "utf8");
const refs = (css) => [...css.matchAll(/var\((--io-[a-z0-9-]+)\)/g)].map((m) => m[1]);

test("bridges are deterministic and match the tracked files", () => {
  assert.equal(tailwind(props), tailwind(props));
  assert.equal(tailwind(props), read("tailwind.css"));
  assert.equal(bootstrap(props), read("bootstrap.css"));
});

test("tailwind.css clears the default color, spacing and radius namespaces and defines no literal values", () => {
  const css = read("tailwind.css");
  for (const ns of ["color", "spacing", "radius"]) assert.match(css, new RegExp(`--${ns}-\\*: initial;`));
  assert.match(css, /^@theme inline \{/m);
  assert.doesNotMatch(css, /--color-(blue|red|gray|white|black)\b/);
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|\d(px|rem|em)\b/i);
  for (const line of css.split("\n").filter((l) => /^\s+--[a-z-]+: /.test(l) && !l.includes("initial")))
    assert.match(line, /^\s+--[a-z0-9-]+: var\(--io-[a-z0-9-]+\);$/, line);
});

test("every bridge reference is an emitted --io-* property", () => {
  const have = new Set(props);
  for (const f of ["tailwind.css", "bootstrap.css"]) for (const n of refs(read(f))) assert.ok(have.has(n), `${f}: ${n}`);
  assert.ok(refs(read("tailwind.css")).length > 100);
});

test("bootstrap.css maps colors, body font, border radius and focus ring on :root", () => {
  const css = read("bootstrap.css");
  for (const bs of ["--bs-body-color", "--bs-body-bg", "--bs-link-color", "--bs-body-font-family", "--bs-border-radius", "--bs-focus-ring-width", "--bs-focus-ring-color"])
    assert.match(css, new RegExp(`${bs}: var\\(--io-`));
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b/i);
  // Every declared value is exactly one var(--io-*): no literal numbers or keywords.
  for (const line of css.split("\n").filter((l) => /^\s+--bs-/.test(l))) assert.match(line, /^\s+--bs-[a-z-]+: var\(--io-[a-z0-9-]+\);$/, line);
});

test("a bridge refuses a property list that lacks a mapped property", () => {
  assert.throws(() => bootstrap(props.filter((n) => n !== "--io-color-text-default")), /undefined properties/);
});

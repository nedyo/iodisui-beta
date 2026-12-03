# Audit 020 appendix — Task 007 read-only extraction and trace scripts

Evidence for [Audit 020](020-task-007-figma-link-mapping-pilot.md). These scripts are recorded here so a reviewer can reproduce the results. They are documentation, not repository automation, and nothing in the repository runs them.

**Corrected after independent review** ([Audit 021](021-task-007-independent-review.md)). The scripts are printed as they were run. The notes now state each script's actual coverage. Codex's independent checks are not reproduced here; Audit 020 marks their results **[Codex]**.

- **Figma scripts** are bodies for the official Figma MCP `use_figma` tool (Plugin API, top-level `await`/`return`). Each one only reads. The same body runs in Legacy `O4Zl7Rog77r6MCzweL6z03` and Beta `VJL5k5tsvOXUysEA3pgVNC`, with `FULL = true` in Legacy and `FULL = false` in Beta, so Beta returns hashes only. Hashes are FNV-1a 32-bit over the normalized text. They cover only the fields each script selects, after normalization: colours are rounded to 8-bit hex, style IDs are substituted by name before the section 1 comparison, and descendant node IDs are not in the section 1 dump. The `bytes` fields are `text.length`, a count of UTF-16 code units, not bytes.
- **The trace** is a Python standard-library script, run as `python -I trace.py <repo-root>` against `682fa96`. It reads `tokens/*.json`, `src/tokens/tokens.css` and `src/tokens/properties.json`, and writes nothing. SHA-256 `fe0f12068e99188bb1106a73aff1786d605c0faec3d058ecb884eb27740557dd`.

## 1. Anatomy and binding dump

The Beta run was repeated with its two text-style IDs replaced by the Legacy IDs of the same-named styles: `S:1c47cf31…` became `S:9f638a30…` (Body/M Link) and `S:8448c70e…` became `S:8ccd0dd0…` (Label/M). The resulting hash, `b752ff42`, equals Legacy's. Each line is keyed by the variant ID and the descendant layer names, so descendant node IDs are not compared.

```js
const FULL = true; // Beta run: false (hash only)
const M = figma.mixed;
const hex = c => '#' + [c.r,c.g,c.b].map(x=>Math.round(x*255).toString(16).padStart(2,'0')).join('');
const bv = o => { if(!o) return ''; const r=[]; for (const k of Object.keys(o).sort()) { const v=o[k]; if (Array.isArray(v)) r.push(k+'=['+v.map(x=>x&&x.id).join(',')+']'); else if (v && v.id) r.push(k+'='+v.id); else if (v && typeof v==='object') r.push(k+'={'+bv(v)+'}'); } return r.join(';'); };
const paint = p => p.type==='SOLID' ? `${hex(p.color)}${p.opacity!==1?'@'+p.opacity:''}${p.visible===false?'(hidden)':''}${p.boundVariables&&p.boundVariables.color?'<'+p.boundVariables.color.id+'>':''}` : p.type;
const val = v => v===M ? 'MIXED' : (typeof v==='object' && v!==null ? JSON.stringify(v) : String(v));
const lines = []; const varIds = new Set(); const styleIds = new Set(); const mains = {};
async function walk(n, path) {
  const f = [];
  f.push(n.type);
  if ('visible' in n && !n.visible) f.push('hidden');
  if (n.boundVariables && Object.keys(n.boundVariables).length) f.push('bv{'+bv(n.boundVariables)+'}');
  if ('fills' in n && n.fills!==M && n.fills.length) f.push('fill['+n.fills.map(paint).join(',')+']');
  if ('fills' in n && n.fills===M) f.push('fill[MIXED]');
  if ('strokes' in n && n.strokes.length) f.push('stroke['+n.strokes.map(paint).join(',')+'] w='+val(n.strokeWeight)+' align='+n.strokeAlign);
  if ('effects' in n && n.effects.length) f.push('fx['+n.effects.map(e=>e.type+(e.color?hex(e.color)+'@'+e.color.a.toFixed(2):'')+' r='+e.radius+' s='+(e.spread||0)+(e.boundVariables?'<'+bv(e.boundVariables)+'>':'')).join(',')+']');
  if ('cornerRadius' in n && n.cornerRadius!==0) f.push('radius='+val(n.cornerRadius));
  if ('layoutMode' in n && n.layoutMode!=='NONE') f.push(`al=${n.layoutMode} gap=${n.itemSpacing} pad=${n.paddingTop},${n.paddingRight},${n.paddingBottom},${n.paddingLeft}`);
  for (const k of ['fillStyleId','strokeStyleId','effectStyleId','textStyleId']) if (k in n && n[k] && n[k]!=='' ) { f.push(k+'='+val(n[k])); if (n[k]!==M) styleIds.add(n[k]); }
  if (n.type==='TEXT') f.push(`text="${n.characters}" font=${val(n.fontName)} size=${val(n.fontSize)} lh=${val(n.lineHeight)} w=${val(n.fontWeight)} deco=${val(n.textDecoration)}`);
  if (n.componentPropertyReferences && Object.keys(n.componentPropertyReferences).length) f.push('propRef='+JSON.stringify(n.componentPropertyReferences));
  if (n.explicitVariableModes && Object.keys(n.explicitVariableModes).length) f.push('modes='+JSON.stringify(n.explicitVariableModes));
  if (n.type==='INSTANCE') { const mc = await n.getMainComponentAsync(); if (mc) { const ms = mc.parent && mc.parent.type==='COMPONENT_SET' ? mc.parent : null; mains[mc.id] = {name: mc.name, set: ms&&ms.name, key: mc.key, remote: mc.remote}; f.push('main='+mc.id); } }
  if (n.boundVariables) JSON.stringify(n.boundVariables).replace(/VariableID:[^"]+/g, m=>varIds.add(m));
  for (const k of ['fills','strokes','effects']) if (k in n && n[k]!==M) JSON.stringify(n[k]).replace(/VariableID:[^"]+/g, m=>varIds.add(m));
  lines.push(path + ' :: ' + f.join(' '));
  if ('children' in n) for (const c of n.children) await walk(c, path + '/' + c.name);
}
const set = await figma.getNodeByIdAsync('188:119');
await figma.setCurrentPageAsync(set.parent);
lines.push('SET :: modes=' + JSON.stringify(set.explicitVariableModes||{}) + ' bv{'+bv(set.boundVariables)+'} fill['+(set.fills||[]).map(paint).join(',')+']');
for (const v of set.children) await walk(v, v.id + '|' + v.name.replace(/appearance=|direction=|newTab=|state=/g,''));
const text = lines.join('\n');
let h = 0x811c9dc5; for (let i=0;i<text.length;i++){ h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193)>>>0; }
return { fnv1a: h.toString(16), lineCount: lines.length, bytes: text.length, varIds: [...varIds].sort(), styleIds: [...styleIds].sort(), mains, dump: FULL ? text : undefined };
```

## 2. Variable, collection and text-style resolution

This script follows every alias from the 20 variant bindings plus the 3 set-frame bindings. Keys are returned separately and are not hashed.

```js
const FULL = true; // Beta run: false
const SIDS = ["S:8ccd0dd0ccd10a9ae5f45e26e8364a33a0a8ec67,","S:9f638a304c021369d78d0f52a48b63c8d842c131,"]; // Beta: ["S:8448c70e18a926668920f928cf9ac59a59af960e,","S:1c47cf3105bb02137675c061824957f2ef28d3e9,"]
const M = figma.mixed;
const hex = c => '#' + [c.r,c.g,c.b].map(x=>Math.round(x*255).toString(16).padStart(2,'0')).join('') + (c.a!==undefined && c.a!==1 ? '@'+c.a.toFixed(3) : '');
const fnv = t => { let h = 0x811c9dc5; for (let i=0;i<t.length;i++){ h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193)>>>0; } return h.toString(16); };
const seed = ["VariableID:207:19","VariableID:207:20","VariableID:207:21","VariableID:207:22","VariableID:40:127","VariableID:53:23","VariableID:53:24","VariableID:53:25","VariableID:53:3","VariableID:53:32","VariableID:53:39","VariableID:53:4","VariableID:66:2","VariableID:66:20","VariableID:66:21","VariableID:66:24","VariableID:66:25","VariableID:66:5","VariableID:66:7","VariableID:93:3","VariableID:53:33","VariableID:53:7","VariableID:53:11"];
const vars = {}; const keys = {}; const colls = {}; const q = [...seed];
while (q.length) { const id = q.shift(); if (id in vars) continue; const v = await figma.variables.getVariableByIdAsync(id);
  if (!v) { vars[id] = null; continue; }
  keys[id] = v.key;
  const vals = {};
  for (const m of Object.keys(v.valuesByMode)) { const x = v.valuesByMode[m];
    if (x && x.type === 'VARIABLE_ALIAS') { vals[m] = '->' + x.id; q.push(x.id); }
    else if (x && typeof x === 'object' && 'r' in x) vals[m] = hex(x); else vals[m] = x; }
  vars[id] = { name: v.name, coll: v.variableCollectionId, remote: v.remote, type: v.resolvedType, scopes: v.scopes.join(','), code: v.codeSyntax, hidden: v.hiddenFromPublishing, desc: v.description || undefined, vals };
  if (!(v.variableCollectionId in colls)) colls[v.variableCollectionId] = null;
}
const ckeys = {};
for (const cid of Object.keys(colls)) { const c = await figma.variables.getVariableCollectionByIdAsync(cid);
  if (!c) continue; ckeys[cid] = c.key;
  colls[cid] = { name: c.name, remote: c.remote, defaultModeId: c.defaultModeId, modes: c.modes.map(m => m.modeId + '=' + m.name).join(' | '), varCount: c.variableIds.length, hidden: c.hiddenFromPublishing, ext: c.isExtension || undefined, parent: c.parentVariableCollectionId || undefined };
}
const styles = {}; const skeys = {};
for (const sid of SIDS) { const s = await figma.getStyleByIdAsync(sid); if (!s) { styles[sid]=null; continue; }
  skeys[sid] = s.key;
  styles[s.name] = { type: s.type, remote: s.remote, font: s.fontName, size: s.fontSize, lh: s.lineHeight, ls: s.letterSpacing, deco: s.textDecoration, bv: Object.fromEntries(Object.entries(s.boundVariables||{}).map(([k,v])=>[k, v.id])), desc: s.description };
  for (const v of Object.values(s.boundVariables||{})) if (!(v.id in vars)) { const vv = await figma.variables.getVariableByIdAsync(v.id); vars[v.id] = vv ? {name: vv.name, coll: vv.variableCollectionId, note: 'style-only'} : null; }
}
const localColls = (await figma.variables.getLocalVariableCollectionsAsync()).map(c => c.id + ' ' + c.name + ' [' + c.modes.map(m=>m.name).join('/') + '] n=' + c.variableIds.length);
const payload = JSON.stringify({ vars, colls, styles });
return { hash: fnv(payload), bytes: payload.length, localColls, keys, ckeys, skeys, data: FULL ? JSON.parse(payload) : undefined };
```

## 3. Consumer resolution in the PAGE Default panels

`Variable.resolveForConsumer` is evaluated on every Link instance in `189:44` (light-default) and `189:190` (dark-default), and in `189:673` and `189:679`, which contain no Link instances. `checked` counts every qualifying instance (40). The coverage of the checks is narrower:

- `mismatchCount` compares only the first bound paint of `label`, `focusOuter` and `focusInner`: binding ID against the main component's, and rendered against resolved colour, rounded to 8-bit RGB.
- A missing part is skipped (`if (!n) continue`). The icon glyph is not checked.
- Font weight, top stroke width and resolved modes are recorded only in `rows`, for 16 selected rows (`inline/none/false` and `standalone/forward/false`, each state, both panels). They do not enter `mismatchCount`.
- `overrides` is never read.

Codex's independent checks of the same panels, including the width and height overrides on every instance, are summarized in [Audit 020 §3](020-task-007-figma-link-mapping-pilot.md#3-variable-binding-and-alias-resolution).

```js
// read-only: resolve Link bindings in PAGE Light/Dark Default panels via Figma's own resolver
const FULL = true; // Beta run: false
const hex = c => '#' + [c.r,c.g,c.b].map(x=>Math.round(x*255).toString(16).padStart(2,'0')).join('');
const fnv = t => { let h = 0x811c9dc5; for (let i=0;i<t.length;i++){ h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193)>>>0; } return h.toString(16); };
const PANELS = ['189:44','189:190','189:673','189:679'];
const doc = await figma.getNodeByIdAsync('189:36');
await figma.setCurrentPageAsync(doc.parent);
const vcache = {};
const gv = async id => vcache[id] || (vcache[id] = await figma.variables.getVariableByIdAsync(id));
const fmt = v => (v && typeof v === 'object' && 'r' in v) ? hex(v) : v;
async function res(node, id) { const v = await gv(id); const r = v.resolveForConsumer(node); return fmt(r.value); }
const rows = {}; let checked = 0; const mismatches = [];
for (const pid of PANELS) {
  const panel = await figma.getNodeByIdAsync(pid);
  const insts = panel.findAllWithCriteria({types:['INSTANCE']});
  for (const i of insts) {
    const mc = await i.getMainComponentAsync(); if (!mc || !mc.parent || mc.parent.id !== '188:119') continue;
    checked++;
    const vp = mc.variantProperties; const vkey = `${vp.appearance}/${vp.direction}/${vp.newTab}/${vp.state}`;
    const out = {};
    for (const part of ['label','focusOuter','focusInner']) {
      const n = i.children.find(c => c.name === part); const m = mc.children.find(c => c.name === part);
      if (!n) continue;
      const prop = part === 'label' ? 'fills' : 'strokes';
      const bid = n.boundVariables && n.boundVariables[prop] && n.boundVariables[prop][0] && n.boundVariables[prop][0].id;
      const mid = m && m.boundVariables && m.boundVariables[prop] && m.boundVariables[prop][0] && m.boundVariables[prop][0].id;
      const rendered = n[prop].length ? hex(n[prop][0].color) : null;
      const resolved = bid ? await res(n, bid) : null;
      if (bid !== mid || rendered !== resolved) mismatches.push({pid, inst: i.id, part, bid, mid, rendered, resolved});
      out[part] = `${(await gv(bid)).name}=${resolved}` + (rendered!==resolved ? ` (rendered ${rendered})` : '');
      if (part === 'label') {
        const wid = n.boundVariables.fontWeight && n.boundVariables.fontWeight[0].id;
        out.weight = wid ? `${(await gv(wid)).name}=${await res(n, wid)} (rendered ${String(n.fontWeight)})` : 'unbound';
      }
      if (part !== 'label') { const sw = n.boundVariables.strokeTopWeight && n.boundVariables.strokeTopWeight.id; out[part+'W'] = sw ? `${(await gv(sw)).name}=${await res(n, sw)} (rendered ${n.strokeTopWeight})` : 'unbound'; }
    }
    const rm = i.resolvedVariableModes;
    out.modes = `Sem=${rm['VariableCollectionId:40:2']} Den=${rm['VariableCollectionId:53:2']} Surf=${rm['VariableCollectionId:207:18']}`;
    const k = pid + ' ' + panel.name + ' | ' + vkey;
    if (!rows[k] && (vkey.startsWith('inline/none/false') || vkey.startsWith('standalone/forward/false'))) rows[k] = out;
  }
}
const payload = JSON.stringify(rows);
return { hash: fnv(payload + JSON.stringify(mismatches)), checked, mismatchCount: mismatches.length, mismatches: mismatches.slice(0, 10), rows: FULL ? rows : undefined };
```

## 4. Figma → DTCG → CSS trace

The Figma chains below were transcribed from the section 2 output, which matched by hash in both files. The trace does not read Figma. The fixture lists 26 variables, each checked in Light and Dark (52 rows): 20 bound in the variants, 3 bound on the set frame and 3 unbound in Link. Only the first 5 WEB strings are transcribed. The other 21 are constructed by the loop from the expected naming rule (`f"var(--io-{name.replace('/', '-')})"`), so the `web` check confirms itself for them; Codex extracted all 26 live. `norm_css` converts `rem` at 16px and strips `px` and `ms` to bare numbers, so units and the browser cascade are not validated.

The negative control edited a copy so that `context/link/hover` Dark aliased `brand/accent/dark/11` instead of `dark/12` (terminal value unchanged by construction), and so that `space/gap/sm` was 9 instead of 8. Both errors were reported, along with the two expected D1 rows. In Codex's additional in-memory control, a `2px` value changed to `2ms` passed undetected.

```python
"""Task 007: deterministic Figma -> DTCG -> CSS trace for the Link slice (PAGE, Default density, Light and Dark).

Figma side: alias chains and resolved values extracted read-only with use_figma (Legacy O4Zl7Rog77r6MCzweL6z03;
Beta VJL5k5tsvOXUysEA3pgVNC returned the identical payload hash 1f6d3684). Each chain is a list of
(collection, name) from the bound variable to the terminal primitive, followed by the terminal value.
Repo side: tokens/*.json (canonical DTCG) and src/tokens/{tokens.css,properties.json} (generated).
Usage: python -I trace.py <repo-root>
"""
import json, re, sys
from pathlib import Path

root = Path(sys.argv[1])
T = {f: json.loads((root / "tokens" / f"{f}.json").read_text(encoding="utf-8"))
     for f in ["primitives", "brand.iodis", "semantic.light", "semantic.dark", "surface.page", "density.default"]}
props = json.loads((root / "src/tokens/properties.json").read_text(encoding="utf-8"))
css = (root / "src/tokens/tokens.css").read_text(encoding="utf-8")

# ---- Figma extraction (Legacy = Beta). id, collection, name, WEB codeSyntax, chain per mode, terminal value per mode
SURF, SEM, DEN, BR, PRIM = "Surface", "Semantic", "Density", "Brand", "Primitives"
F = [
 ("207:19", SURF, "context/link/default", "var(--io-context-link-default)",
  {"light": [(SEM, "color/text/link/default"), (BR, "brand/accent/light/11"), (PRIM, "color/violet/light/11"), "#482ec7"],
   "dark":  [(SEM, "color/text/link/default"), (BR, "brand/accent/dark/11"),  (PRIM, "color/violet/dark/11"),  "#b1b7fe"]}),
 ("207:20", SURF, "context/link/hover", "var(--io-context-link-hover)",
  {"light": [(SEM, "color/text/link/hover"), (BR, "brand/accent/light/12"), (PRIM, "color/violet/light/12"), "#201a59"],
   "dark":  [(SEM, "color/text/link/hover"), (BR, "brand/accent/dark/12"),  (PRIM, "color/violet/dark/12"),  "#e9ebfe"]}),
 ("207:21", SURF, "context/link/inline-weight", "var(--io-context-link-inline-weight)",
  {"light": [(DEN, "font/weight/regular"), (PRIM, "font/weight/400"), 400], "dark": [(DEN, "font/weight/regular"), (PRIM, "font/weight/400"), 400]}),
 ("207:22", SURF, "context/focus/outer", "var(--io-context-focus-outer)",
  {"light": [(SEM, "color/focus/outer"), (BR, "brand/accent/light/9"), (PRIM, "color/violet/light/9"), "#5a3ff0"],
   "dark":  [(SEM, "color/focus/outer"), (BR, "brand/accent/dark/9"),  (PRIM, "color/violet/dark/9"),  "#7067fe"]}),
 ("40:127", SEM, "color/focus/inner", "var(--io-color-focus-inner)",
  {"light": [(BR, "brand/neutral/light/1"), (PRIM, "color/gray/light/1"), "#ffffff"],
   "dark":  [(BR, "brand/neutral/dark/1"),  (PRIM, "color/gray/dark/1"),  "#0e0e10"]}),
]
for vid, name, prim, value in [
 ("53:23", "size/target/min", "size/24", 24), ("53:24", "size/icon/sm", "size/16", 16), ("53:25", "size/icon/md", "size/20", 20),
 ("53:3", "space/gap/xs", "space/4", 4), ("53:4", "space/gap/sm", "space/8", 8), ("53:32", "radius/inline", "radius/6", 6),
 ("53:39", "stroke/focus/inner", "stroke/2", 2), ("93:3", "stroke/focus/total", "stroke/4", 4),
 ("66:2", "font/family/text", "font/family/sans", "Sofia Sans"), ("66:20", "font/body/md/size", "font/size/16", 16),
 ("66:21", "font/body/md/line-height", "font/line-height/24", 24), ("66:24", "font/label/md/size", "font/size/16", 16),
 ("66:25", "font/label/md/line-height", "font/line-height/24", 24), ("66:5", "font/weight/medium", "font/weight/500", 500),
 ("66:7", "font/letter-spacing/default", "font/letter-spacing/0", 0),
 # bound on the component-set frame (documentation layout), not on any variant
 ("53:33", "radius/surface/sm", "radius/12", 12), ("53:7", "space/gap/xl", "space/24", 24), ("53:11", "space/inset/lg", "space/16", 16),
 # present in Figma, used by the CSS pilot, NOT bound in the Link component
 ("53:40", "stroke/focus/outer", "stroke/2", 2), ("53:47", "motion/duration/fast", "duration/120", 120),
 ("53:50", "motion/easing/standard", "easing/standard", "cubic-bezier(0.2, 0, 0, 1)"),
]:
    ch = [(PRIM, prim), value]
    F.append((vid, DEN, name, f"var(--io-{name.replace('/', '-')})", {"light": ch, "dark": ch}))

FILE = {SURF: "surface.page", DEN: "density.default", BR: "brand.iodis", PRIM: "primitives"}
def dtcg_path(coll, name):  # legacy export-tokens.py ref(): primitives get the "primitive." prefix, "/" -> "."
    return ("primitive." if coll == PRIM else "") + name.replace("/", ".")
def lookup(path, mode):
    for f in ([f"semantic.{mode}"] if path.startswith(("color.",)) and not path.startswith("color.violet") else []) + list(T):
        node = T[f]
        for p in path.split("."):
            node = node.get(p) if isinstance(node, dict) else None
            if node is None: break
        if isinstance(node, dict) and "$value" in node:
            return f, node
    return None, None
def terminal(v):
    if isinstance(v, dict) and "hex" in v: return v["hex"].lower()
    if isinstance(v, dict) and "value" in v: return v["value"]
    return v
def dtcg_chain(path, mode):
    out = []
    while True:
        f, tok = lookup(path, mode)
        if tok is None: return out + [("MISSING", path)], None
        out.append((f, path))
        v = tok["$value"]
        m = re.fullmatch(r"\{([^{}]+)\}", v) if isinstance(v, str) else None
        if not m: return out, terminal(v)
        path = m.group(1)

def css_block(selector_line):
    i = css.index(selector_line); j = css.index("}", i)
    return dict(re.findall(r"(--io-[\w-]+):\s*([^;]+);", css[i:j]))
blocks = [m.start() for m in re.finditer(r"^:root \{", css, re.M)]
BASE = {}
for b in blocks: BASE.update(dict(re.findall(r"(--io-[\w-]+):\s*([^;]+);", css[b:css.index("}", b)])))
LIGHT = css_block(':root:is([data-brand], :not([data-brand]))[data-mode="light"] {')
DARK = css_block(':root:is([data-brand], :not([data-brand]))[data-mode="dark"] {')
DENSITY = css_block(':root:not([data-density="compact"]) {')
PAGE = css_block(':root, [data-surface="page"] {')
def css_value(prop, mode):
    for blk in (PAGE, LIGHT if mode == "light" else DARK, DENSITY, BASE):
        if prop in blk: return blk[prop]
    return None
def css_resolve(prop, mode, depth=0):
    v = css_value(prop, mode)
    m = re.fullmatch(r"var\((--io-[\w-]+)\)", v or "")
    return css_resolve(m.group(1), mode, depth + 1) if m and depth < 8 else v
def norm_css(v):
    if v is None: return None
    v = v.strip()
    if m := re.fullmatch(r"([\d.]+)rem", v): return float(m.group(1)) * 16
    if m := re.fullmatch(r"([\d.]+)(px|ms)", v): return float(m.group(1))
    if re.fullmatch(r"#[0-9a-f]{6}", v): return v
    if v.startswith("'Sofia Sans'"): return "Sofia Sans"
    try: return float(v)
    except ValueError: return v
def norm(v):
    if isinstance(v, list): return "cubic-bezier(" + ", ".join(str(x) for x in v) + ")"
    return float(v) if isinstance(v, (int, float)) else v

rows, problems = [], []
for vid, coll, name, web, chains in F:
    path = dtcg_path(coll, name); prop = "--io-" + path.replace(".", "-")
    for mode in ("light", "dark"):
        fchain = chains[mode]; fval = fchain[-1]
        dch, dval = dtcg_chain(path if coll != SEM else path, mode)
        fnames = [dtcg_path(c, n) for c, n in fchain[:-1]]
        dnames = [p for _, p in dch[1:]]
        chain_ok = fnames == dnames
        val_ok = norm(fval) == norm(dval) or (isinstance(fval, str) and fval == norm(dval))
        cv = css_resolve(prop, mode); craw = css_value(prop, mode)
        css_ok = norm_css(cv) == norm(fval) or norm_css(cv) == fval
        web_ok = web == f"var({prop})"
        rows.append((vid, name, mode, path, " > ".join(dnames) or "-", dval, prop, craw, cv, chain_ok, val_ok, css_ok, web_ok, prop in props))
        if not (chain_ok and val_ok and web_ok and prop in props): problems.append((vid, name, mode, fnames, dnames, fval, dval))
        if not css_ok: problems.append(("CSS", vid, name, mode, craw, cv, fval))

print(f"{'fig':7} {'mode':5} {'DTCG path':30} chain val css web prop  css-raw -> resolved")
for r in rows:
    vid, name, mode, path, ch, dval, prop, craw, cv, a, b, c, d, e = r
    print(f"{vid:7} {mode:5} {path:30} {'Y' if a else 'N':5} {'Y' if b else 'N':3} {'Y' if c else 'N':3} {'Y' if d else 'N':3} {'Y' if e else 'N':4}  {craw} -> {cv}")
print("\nPROBLEMS:", len(problems))
for p in problems: print(" ", p)
print("rows", len(rows))
```

## 5. Extra variables, inline specimen and reactions

As printed, this script does not parse: both `join(` arguments in the `return` statement contain a literal line break. Repair is deferred ([Audit 021](021-task-007-independent-review.md#remaining-discrepancies-and-limits)), because Codex independently confirmed the specimen and reaction evidence.

```js
const fnv = t => { let h = 0x811c9dc5; for (let i=0;i<t.length;i++){ h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193)>>>0; } return h.toString(16); };
const want = ['stroke/focus/outer','motion/duration/fast','motion/easing/standard','color/bg/default','font/weight/regular','duration/120','easing/standard','color/text/default'];
const vars = await figma.variables.getLocalVariablesAsync();
const found = vars.filter(v => want.includes(v.name)).map(v => [v.id, v.name, v.variableCollectionId, v.resolvedType, (v.codeSyntax||{}).WEB||'', JSON.stringify(v.valuesByMode)].join('|')).sort();
const page = figma.root.children.find(p => p.id === '188:2');
await figma.setCurrentPageAsync(page);
const segs = [];
for (const pid of ['189:673','189:679']) { const p = await figma.getNodeByIdAsync(pid); for (const t of p.findAllWithCriteria({types:['TEXT']})) for (const s of t.getStyledTextSegments(['fills','fontWeight','textDecoration'])) segs.push([pid, t.id, s.characters, s.textDecoration, s.fontWeight, s.fills[0] && s.fills[0].boundVariables && s.fills[0].boundVariables.color ? s.fills[0].boundVariables.color.id : ''].join('|')); }
const set = await figma.getNodeByIdAsync('188:119');
const reactionTotal = set.children.reduce((a,c)=>a+(c.reactions?c.reactions.length:0),0);
return { fileKey: figma.fileKey, foundHash: fnv(found.join('
')), foundCount: found.length, segHash: fnv(segs.join('
')), segCount: segs.length, reactionTotal };
```

## 6. Publish status

An earlier version also called `getPublishStatusAsync()` on the two text styles. It is declared in the typings but threw `no such property` at runtime in both files, before reading anything.

```js
const set = await figma.getNodeByIdAsync('188:119');
const out = { fileKey: figma.fileKey, set: await set.getPublishStatusAsync(), variants: {}, colls: {}, vars: {} };
for (const c of set.children) { const s = await c.getPublishStatusAsync(); out.variants[s] = (out.variants[s]||0)+1; }
for (const c of await figma.variables.getLocalVariableCollectionsAsync()) out.colls[c.name] = await c.getPublishStatusAsync();
for (const id of ['VariableID:207:19','VariableID:207:20','VariableID:207:22','VariableID:40:127','VariableID:93:3','VariableID:53:39']) { const v = await figma.variables.getVariableByIdAsync(id); out.vars[v.name] = await v.getPublishStatusAsync(); }
return out;
```

const RUN = { mode: 'plan', part: 0 }; // the only line that changes between calls: mode 'plan' | 'graph' | 'records' | 'screen'; part 0-based
// Task 008: read-only extraction of the local variable graph for the official Figma MCP `use_figma` tool (Plugin API).
// It calls getters only: no setter, create, delete, publish or setPluginData. Run identically in Beta and Legacy.
//   plan    -> inventory, part layout and the SHA-256 of the full ordered record list (no record bodies)
//   graph   -> collections (modes, variable order), effect styles and remote alias targets
//   records -> one part of the variable records
//   screen  -> per-record screening hashes (record without its key) and key hashes, for the Legacy comparison
// Integrity: `sha256` is SHA-256 over the UTF-8 bytes of JSON.stringify(data), computed here, in Figma. The local
// verifier re-serializes the stored `data` the same way and must reproduce it, so stored evidence cannot be a
// transcription that differs from what Figma returned. `selfTest` proves this SHA-256 implementation on "abc".
const LIMIT = 40000; // bytes of JSON per records part, under the 48,000-byte return limit

function utf8bytes(s) {
  const out = [];
  for (let i = 0; i < s.length; i++) {
    let c = s.charCodeAt(i);
    if (c >= 0xd800 && c < 0xdc00 && i + 1 < s.length) {
      const d = s.charCodeAt(i + 1);
      if (d >= 0xdc00 && d < 0xe000) { c = 0x10000 + ((c - 0xd800) << 10) + (d - 0xdc00); i++; }
    }
    if (c < 0x80) out.push(c);
    else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
  }
  return out;
}
function sha256(str) {
  const bytes = utf8bytes(str);
  const rr = (v, n) => (v >>> n) | (v << (32 - n));
  const H = [], K = []; const comp = {};
  for (let cand = 2, n = 0; n < 64; cand++) {
    if (comp[cand]) continue;
    for (let i = cand * cand; i < 400; i += cand) comp[i] = true;
    if (n < 8) H[n] = (Math.pow(cand, 1 / 2) * 4294967296) | 0;
    K[n++] = (Math.pow(cand, 1 / 3) * 4294967296) | 0;
  }
  const bitLen = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  const hi = Math.floor(bitLen / 4294967296), lo = bitLen >>> 0;
  bytes.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255, (lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);
  let h = H.slice();
  const w = new Array(64);
  for (let off = 0; off < bytes.length; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = (bytes[off + 4 * i] << 24) | (bytes[off + 4 * i + 1] << 16) | (bytes[off + 4 * i + 2] << 8) | bytes[off + 4 * i + 3];
    for (let i = 16; i < 64; i++) {
      const s0 = rr(w[i - 15], 7) ^ rr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rr(w[i - 2], 17) ^ rr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i++) {
      const t1 = (hh + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
      const t2 = ((rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    h = [(h[0] + a) | 0, (h[1] + b) | 0, (h[2] + c) | 0, (h[3] + d) | 0, (h[4] + e) | 0, (h[5] + f) | 0, (h[6] + g) | 0, (h[7] + hh) | 0];
  }
  return h.map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
}
const selfTest = sha256('abc') === 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';

// Values are stored raw: colours as Figma's floats (r, g, b, a), numbers, strings and booleans unchanged, aliases as
// {alias: target variable ID}. Nothing is rounded here.
const value = x => {
  if (x && typeof x === 'object' && x.type === 'VARIABLE_ALIAS') return { alias: x.id };
  if (x && typeof x === 'object' && 'r' in x) return { r: x.r, g: x.g, b: x.b, a: x.a };
  return x;
};
const cols = await figma.variables.getLocalVariableCollectionsAsync();
const byId = {};
for (const v of await figma.variables.getLocalVariablesAsync()) byId[v.id] = v;
const records = [];
for (const c of cols) for (const id of c.variableIds) {
  const v = byId[id];
  if (!v) { records.push({ id, missing: true, collection: c.id }); continue; }
  const values = {};
  for (const m of Object.keys(v.valuesByMode)) values[m] = value(v.valuesByMode[m]);
  records.push({ id: v.id, key: v.key, name: v.name, collection: v.variableCollectionId, type: v.resolvedType,
    scopes: v.scopes, codeSyntax: v.codeSyntax, hidden: v.hiddenFromPublishing, remote: v.remote,
    description: v.description, values });
}
const recordIds = new Set(records.map(r => r.id));
const unlisted = Object.keys(byId).filter(id => !recordIds.has(id)).sort(); // local variables in no collection list
const allText = JSON.stringify(records);

// Part layout: consecutive records in collection order, each part's JSON under LIMIT bytes.
const parts = []; let cur = [], size = 2;
for (const r of records) {
  const s = utf8bytes(JSON.stringify(r)).length + 1;
  if (cur.length && size + s > LIMIT) { parts.push(cur); cur = []; size = 2; }
  cur.push(r); size += s;
}
if (cur.length) parts.push(cur);

const meta = { fileKey: figma.fileKey, editorType: figma.editorType, apiVersion: figma.apiVersion || null,
  extractedAt: new Date().toISOString(), selfTest, mode: RUN.mode, part: RUN.part, partCount: parts.length,
  recordCount: records.length, localVariableCount: Object.keys(byId).length, unlisted,
  allRecordsSha256: sha256(allText), allRecordsBytes: utf8bytes(allText).length };

let data;
if (RUN.mode === 'plan') {
  data = { meta, parts: parts.map(p => ({ first: p[0].id, last: p[p.length - 1].id, n: p.length, bytes: utf8bytes(JSON.stringify(p)).length })),
    collections: cols.map(c => ({ id: c.id, name: c.name, n: c.variableIds.length })) };
} else if (RUN.mode === 'records') {
  data = { meta, records: parts[RUN.part] };
} else if (RUN.mode === 'graph') {
  data = { meta };
  {
    data.collections = [];
    for (const c of cols) data.collections.push({ id: c.id, key: c.key, name: c.name, modes: c.modes,
      defaultModeId: c.defaultModeId, hidden: c.hiddenFromPublishing, remote: c.remote,
      isExtension: c.isExtension || false, variableIds: c.variableIds });
    // Effect styles: the canonical shadow composites come from them, not from variables (legacy export-tokens.py).
    data.effectStyles = (await figma.getLocalEffectStylesAsync()).map(s => ({ id: s.id, key: s.key, name: s.name,
      description: s.description, remote: s.remote, effects: s.effects.map(e => ({ type: e.type, visible: e.visible,
        blendMode: e.blendMode, color: e.color ? value(e.color) : null, offset: e.offset || null, radius: e.radius,
        spread: e.spread === undefined ? null : e.spread,
        boundVariables: Object.fromEntries(Object.entries(e.boundVariables || {}).map(([k, b]) => [k, b.id])) })) }));
    // Remote dependencies: every alias target that is not a local variable.
    const remote = {};
    for (const r of records) for (const x of Object.values(r.values || {})) if (x && x.alias && !byId[x.alias]) {
      const t = await figma.variables.getVariableByIdAsync(x.alias);
      remote[x.alias] = t ? { name: t.name, key: t.key, remote: t.remote, collection: t.variableCollectionId } : null;
    }
    data.remoteAliasTargets = remote;
  }
} else if (RUN.mode === 'screen') {
  const sh = s => sha256(s).slice(0, 16);
  data = { meta, collections: cols.map(c => ({ id: c.id, name: c.name, key: sh(c.key),
      body: sh(JSON.stringify({ name: c.name, modes: c.modes, defaultModeId: c.defaultModeId, hidden: c.hiddenFromPublishing, variableIds: c.variableIds })) })),
    records: records.map(r => { const { key, ...rest } = r; return [r.id, sh(JSON.stringify(rest)), sh(String(key))]; }) };
}
const text = JSON.stringify(data);
return { sha256: sha256(text), bytes: utf8bytes(text).length, data };

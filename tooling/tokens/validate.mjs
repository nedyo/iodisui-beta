// Input validation of the canonical DTCG inputs. Runs before any Style Dictionary run; no dependency.
// Ported from the legacy exporter (scripts/export-tokens.py at 8ec83455: flatten, literal_ok, validate_set,
// prefix_conflicts, css_name and the ADR-0023 and ADR-0038 export checks) and extended with the rules Audit 010 lists.
// validateInputs(src) returns a sorted list of error messages; an empty list means the inputs are valid.
import * as R from "./rules.mjs";

export const REF = /^\{([^{}]+)\}$/;
const isNum = (x) => typeof x === "number" && Number.isFinite(x);
const isObj = (x) => x !== null && typeof x === "object" && !Array.isArray(x);

// Every token by dotted path. Descends into tokens too, so a token with children shows up as a segment prefix.
export function flatten(tree, errors = [], label = "", prefix = [], out = new Map()) {
  for (const [k, v] of Object.entries(tree)) {
    if (k.startsWith("$")) continue;
    const path = [...prefix, k].join(".");
    if (!R.SEGMENT.test(k)) errors.push(`${label}: segment "${k}" of ${path} breaks the ADR-0016 naming rule`);
    if (!isObj(v)) { errors.push(`${label}: ${path} is neither a token nor a group`); continue; }
    if ("$value" in v) out.set(path, v);
    flatten(v, errors, label, [...prefix, k], out);
  }
  return out;
}

// DTCG 2025.10 value forms (legacy literal_ok).
export function literalOk(type, v) {
  switch (type) {
    case "color":
      return isObj(v) && Object.keys(v).every((k) => ["colorSpace", "components", "alpha", "hex"].includes(k)) &&
        v.colorSpace === "srgb" && Array.isArray(v.components) && v.components.length === 3 &&
        v.components.every((c) => isNum(c) && c >= 0 && c <= 1) && typeof v.hex === "string" && /^#[0-9A-F]{6}$/.test(v.hex) &&
        (!("alpha" in v) || (isNum(v.alpha) && v.alpha >= 0 && v.alpha < 1));
    case "dimension": case "duration":
      return isObj(v) && Object.keys(v).sort().join() === "unit,value" && isNum(v.value) &&
        (type === "dimension" ? ["px", "rem"] : ["ms", "s"]).includes(v.unit);
    case "cubicBezier":
      return Array.isArray(v) && v.length === 4 && v.every(isNum) && v[0] >= 0 && v[0] <= 1 && v[2] >= 0 && v[2] <= 1;
    case "fontFamily": return typeof v === "string" || (Array.isArray(v) && v.every((x) => typeof x === "string"));
    case "fontWeight": return isNum(v) && v >= 1 && v <= 1000;
    case "number": return isNum(v);
    default: return false;
  }
}

export const collectionOf = (file) => file === "primitives" ? ["primitives", null] : file.split(".");

// The values of one token as [where, value, field]: one entry, or one per shadow layer field.
function parts(path, t, err) {
  if (t.$type !== "shadow") return [[path, t.$value, null]];
  if (!Array.isArray(t.$value) || !t.$value.length) { err(`${path} shadow is not a list of layers`); return []; }
  return t.$value.flatMap((layer, i) => {
    if (!isObj(layer) || Object.keys(layer).sort().join() !== Object.keys(R.SHADOW_FIELDS).sort().join()) { err(`${path}[${i}] fields`); return []; }
    return Object.keys(R.SHADOW_FIELDS).map((f) => [`${path}[${i}].${f}`, layer[f], f]);
  });
}

export function validateInputs(src) {
  const errors = [];
  const flat = Object.fromEntries(Object.entries(src).map(([f, tree]) => [f, flatten(tree, errors, f)]));
  const files = Object.keys(flat);
  const byCollection = (c) => files.filter((f) => collectionOf(f)[0] === c).sort();

  // ---- per file: namespace, $type, value forms, allowed aliases ----
  for (const [f, toks] of Object.entries(flat)) {
    const [col, mode] = collectionOf(f);
    for (const [p, t] of toks) {
      const ns = p.split(".")[0];
      if ((col === "primitives") !== (ns === "primitive") || (col === "brand") !== (ns === "brand"))
        errors.push(`${f}: ${p} is outside the namespace of its collection (ADR-0016)`);
      if (!R.TYPES.has(t.$type)) { errors.push(`${f}: ${p} has $type ${t.$type}`); continue; }
      for (const [where, v, field] of parts(p, t, (m) => errors.push(`${f}: ${m}`))) {
        const target = typeof v === "string" ? REF.exec(v)?.[1] : undefined;
        if (target === undefined) {
          if (field) errors.push(`${f}: ${where} must reference a ${R.SHADOW_FIELDS[field]} token, got ${JSON.stringify(v)}`);
          else if (!literalOk(t.$type, v)) errors.push(`${f}: ${p} literal ${JSON.stringify(v)} is not a DTCG 2025.10 ${t.$type}`);
          else if (col !== "primitives") errors.push(`${f}: ${p} is a literal; only Primitives hold literal values`);
          else if (t.$type === "dimension" && v.unit !== "px") errors.push(`${f}: ${p} unit ${v.unit}: the unit rules convert px inputs only`);
        } else if (col === "primitives") errors.push(`${f}: ${p} is an alias; Primitives hold literal values only`);
        else if (!R.aliasAllowed(col, mode, field, target)) errors.push(`${f}: ${where} aliases {${target}}, not allowed: ${R.ALIAS_RULE[col]}`);
      }
    }
  }

  // ---- mode-file path parity: every mode file of a collection defines the same paths with the same $type ----
  for (const col of ["brand", "semantic", "density", "viewport", "surface"]) {
    const [first, ...rest] = byCollection(col);
    for (const g of rest) {
      const a = flat[first], b = flat[g];
      const diff = [...new Set([...a.keys(), ...b.keys()])].filter((p) => a.get(p)?.$type !== b.get(p)?.$type || !a.has(p) || !b.has(p)).sort();
      if (diff.length) errors.push(`mode-file path parity: ${first} and ${g} differ at ${diff.join(", ")}`);
    }
  }

  // ---- build runs (legacy ADR-0024 merge sets): every brand x mode x density x surface, and every viewport ----
  const runErrors = new Map(); // message -> run labels, so a problem shared by many runs is reported once
  const runErr = (label, msg) => runErrors.set(msg, [...(runErrors.get(msg) ?? []), label]);
  const runs = [];
  for (const b of byCollection("brand")) for (const m of byCollection("semantic")) for (const d of byCollection("density")) for (const s of byCollection("surface"))
    runs.push(["primitives", b, m, d, s]);
  for (const v of byCollection("viewport")) runs.push(["primitives", v]);
  for (const names of runs) {
    const label = names.slice(1).join("+");
    const merged = new Map();
    for (const n of names) for (const [p, t] of flat[n] ?? []) {
      if (merged.has(p)) runErr(label, `${p} is defined in two files of one build run`);
      merged.set(p, t);
    }
    for (const p of merged.keys()) {
      const segs = p.split(".");
      for (let i = 1; i < segs.length; i++) if (merged.has(segs.slice(0, i).join("."))) runErr(label, `${segs.slice(0, i).join(".")} is a segment prefix of ${p}`);
    }
    const resolve = (p, stack = []) => {
      if (stack.includes(p)) {
        const cyc = stack.slice(stack.indexOf(p)), start = cyc.indexOf([...cyc].sort()[0]);
        runErr(label, `alias cycle: ${[...cyc.slice(start), ...cyc.slice(0, start), cyc[start]].join(" -> ")}`);
        return null;
      }
      const t = merged.get(p), target = typeof t?.$value === "string" ? REF.exec(t.$value)?.[1] : undefined;
      return !t ? null : target ? resolve(target, [...stack, p]) : t;
    };
    for (const [p, t] of merged) {
      if (!R.TYPES.has(t.$type)) continue;
      for (const [where, v, field] of parts(p, t, () => {})) {
        const ref = typeof v === "string" ? REF.exec(v)?.[1] : undefined;
        if (ref === undefined) continue;
        const want = field ? R.SHADOW_FIELDS[field] : t.$type, target = merged.get(ref);
        if (!target) runErr(label, `${where} references missing {${ref}}`);
        else if (target.$type !== want) runErr(label, `${where} ($type ${want}) references {${ref}} ($type ${target.$type})`);
        else {
          const end = field ? resolve(ref) : resolve(p); // detects cycles through every alias
          if (end && !field && names[1].startsWith("viewport.") && end.$type === "color") runErr(label, `ADR-0013: viewport token ${p} resolves to a colour`);
        }
      }
    }
  }
  for (const [msg, labels] of runErrors) errors.push(`${msg} [${labels.length} build run(s), first ${labels[0]}]`);

  // ---- owners and the export set: one collection per public path, no prefix or CSS name collision ----
  const claims = new Map();
  for (const col of ["semantic", "density", "viewport", "surface"]) for (const f of byCollection(col)) for (const p of flat[f].keys())
    claims.set(p, new Set([...(claims.get(p) ?? []), col]));
  const exportSet = [...claims.keys()].sort();
  for (const [p, cs] of claims) if (cs.size > 1) errors.push(`${p} is claimed by two owners: ${[...cs].join(", ")}`);
  const pathSet = new Set(exportSet), names = new Map();
  for (const p of exportSet) {
    const segs = p.split(".");
    for (let i = 1; i < segs.length; i++) if (pathSet.has(segs.slice(0, i).join("."))) errors.push(`export set: ${segs.slice(0, i).join(".")} is a segment prefix of ${p}`);
    if (R.NOT_EMITTED.has(p)) errors.push(`ADR-0013: ${p} is build metadata and must not be exported`);
    const n = R.cssName(p);
    names.set(n, [...(names.get(n) ?? []), p]);
  }
  for (const [n, ps] of names) if (ps.length > 1) errors.push(`CSS name collision: ${ps.join(" and ")} -> --${n}`);

  // ---- legacy export checks that read the inputs alone ----
  for (const m of byCollection("semantic")) for (const st of R.STATUSES) { // ADR-0038
    const pairs = flat[m].get(`color.status.${st}.text-hover`)?.$extensions?.["io.iodis.pairs"];
    if (!pairs?.on?.includes(`color.status.${st}.surface`) || pairs.min !== 4.5)
      errors.push(`ADR-0038: ${m}: color.status.${st}.text-hover lacks its color.status.${st}.surface pair at 4.5`);
  }
  for (const d of byCollection("density")) { // ADR-0023: total focus ring width = inner + outer
    const px = (p) => flat.primitives?.get(REF.exec(flat[d].get(p)?.$value ?? "")?.[1])?.$value?.value; // Density aliases Primitives only
    const [total, inner, outer] = ["total", "inner", "outer"].map((k) => px(`stroke.focus.${k}`));
    if (!isNum(total) || total !== inner + outer) errors.push(`ADR-0023: ${d}: stroke.focus.total ${total} != inner ${inner} + outer ${outer}`);
  }
  return [...new Set(errors)].sort();
}

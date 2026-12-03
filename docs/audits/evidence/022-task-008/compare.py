"""Task 008: full variable parity baseline of iodisUI Beta's Figma variable graph against tokens/ and src/tokens/.

Read-only. Inputs:
  figma/beta/*.json      the extracted Beta graph (records-0..5, graph), proven by verify_integrity.py first
  figma/legacy/screen.json  Legacy screening hashes (screening only, never proof)
  tokens/*.json          the 17 canonical DTCG inputs, read through the independent resolver (tooling/tokens/independent)
  src/tokens/tokens.css, src/tokens/properties.json   the generated artifacts, read with the independent cascade.py
Production tooling is imported, never modified or executed as a suite: resolver.load_inputs/expectations/Scope and
the unit and colour rules, cascade.parse_stylesheet/cascade/match_list, verify.canonical.

Checks (each difference gets exactly one class; see CLASSES):
  inventory   collections, modes, variable counts, values present for every mode, remote dependencies
  modes       Figma collection modes <-> the 17 DTCG files, both directions
  coverage    every (variable, mode) <-> a DTCG token in the mapped file, both directions
  records     per (variable, mode): type, alias edge (target collection and path) or typed literal value at full
              precision, description
  web         WEB code syntax against the generated artifacts (declared in tokens.css, listed in properties.json, and
              mapping back to this variable's path); private and Figma-only variables carry none
  effects     Elevation/* effect styles <-> canonical shadow composites, layer by layer and mode by mode
  resolution  every cross-collection context (mode x density x viewport x surface): the Figma alias chain is walked to
              its terminal literal and converted with the resolver's ADR rules, then compared with (a) the resolver's
              independent expectation from tokens/ and (b) a static evaluation of tokens.css with cascade.py
              (a Python model of the cascade, not a browser)
  surfaces    declared values of the five surface rules against the Figma Surface alias edges
  legacy      screening: per-record hashes of Beta (recomputed from the proven records) against the Legacy extract
Negative controls mutate copies of the inputs in memory and require the checks to report a non-baseline discrepancy.

Usage: python -I compare.py [--out results.json]      (run from anywhere; writes results.json next to this file)
Exit 0 when integrity holds and every negative control is detected; 1 otherwise. Parity findings do not change the
exit code: they are the result.
"""
import contextlib
import copy
import glob
import hashlib
import html
import io
import json
import os
import re
import struct
import sys

sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", "..", ".."))
sys.path.insert(0, os.path.join(ROOT, "tooling", "tokens", "independent"))
sys.path.insert(0, HERE)
import cascade  # noqa: E402
import resolver  # noqa: E402
import verify  # noqa: E402  (verify.canonical only; verify.main is not run)
import verify_integrity  # noqa: E402

TOKENS = os.path.join(ROOT, "tokens")
ARTIFACTS = os.path.join(ROOT, "src", "tokens")

CLASSES = ("intentional export omission", "approved representation difference", "unsupported Figma representation",
           "missing mapping", "genuine discrepancy", "unresolved")
FILE_PREFIX = {"Primitives": "primitives", "Brand": "brand", "Semantic": "semantic", "Density": "density",
               "Viewport": "viewport", "Surface": "surface"}
PRIVATE_COLLECTIONS = ("Primitives", "Brand")  # ADR-0006, ADR-0016: no --io- property
FIGMA_TYPES = {"COLOR": {"color"}, "FLOAT": {"dimension", "number", "fontWeight", "duration"},
               "STRING": {"fontFamily", "cubicBezier"}}
# A width inside each ADR-0013 range (16px root) for the static stylesheet evaluation.
RANGE_WIDTH = {"base": 320, "sm": 640, "md": 768, "lg": 1024, "xl": 1280, "2xl": 1536}
BEZIER = re.compile(r"^cubic-bezier\(\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\)$")
WEB = re.compile(r"^var\((--io-[a-z0-9-]+)\)$")
CODE_SUFFIX = re.compile(r"^(.*) Code: var\((--io-[a-z0-9-]+)\)\.$", re.S)


def sha256_file(path):
    """SHA-256 of the file with CRLF normalized to LF, so a core.autocrlf checkout reproduces results.json."""
    with open(path, "rb") as f:
        return hashlib.sha256(f.read().replace(b"\r\n", b"\n")).hexdigest()


def canonical_json(obj):
    return json.dumps(obj, separators=(",", ":"), ensure_ascii=False).encode("utf-8")


# --- Inputs -----------------------------------------------------------------------------------------------------
def load_figma():
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        status = verify_integrity.main()
    if status != 0:
        raise SystemExit("FAIL integrity:\n" + buf.getvalue())
    records = []
    for path in sorted(glob.glob(os.path.join(HERE, "figma", "beta", "records-*.json")),
                       key=lambda p: int(re.search(r"records-(\d+)", p).group(1))):
        with open(path, encoding="utf-8") as f:
            records += json.load(f)["data"]["records"]
    with open(os.path.join(HERE, "figma", "beta", "graph.json"), encoding="utf-8") as f:
        graph = json.load(f)["data"]
    with open(os.path.join(HERE, "figma", "legacy", "screen.json"), encoding="utf-8") as f:
        legacy = json.load(f)["data"]
    return records, graph, legacy


def load_artifacts():
    with open(os.path.join(ARTIFACTS, "tokens.css"), encoding="utf-8") as f:
        rules = cascade.parse_stylesheet(f.read())
    with open(os.path.join(ARTIFACTS, "properties.json"), encoding="utf-8") as f:
        props = json.load(f)
    return rules, props


# --- Figma model ------------------------------------------------------------------------------------------------
class Figma:
    def __init__(self, records, graph):
        self.recs = {r["id"]: r for r in records}
        self.order = [r["id"] for r in records]
        self.cols = {c["id"]: c for c in graph["collections"]}
        self.col_by_name = {c["name"]: c for c in graph["collections"]}
        self.effects = graph["effectStyles"]
        self.remote_targets = graph["remoteAliasTargets"]

    def col(self, vid):
        return self.cols[self.recs[vid]["collection"]]["name"]

    def path(self, vid):
        """Legacy export-tokens.py ref(): Primitives get the `primitive.` prefix, `/` becomes `.`."""
        r = self.recs[vid]
        return ("primitive." if self.col(vid) == "Primitives" else "") + r["name"].replace("/", ".")

    def mode_file(self, col_name, mode_name):
        if col_name == "Primitives":
            return "primitives"
        return f"{FILE_PREFIX[col_name]}.{mode_name.lower()}"

    def modes(self, col_name):
        return [(m["modeId"], m["name"]) for m in self.col_by_name[col_name]["modes"]]

    def resolve(self, vid, ctx, chain=()):
        """Walk aliases, each in the mode the context gives the target's collection. Returns (record, literal, chain)."""
        if vid in chain:
            raise ValueError("alias cycle " + " -> ".join(chain + (vid,)))
        r = self.recs.get(vid)
        if r is None:
            raise KeyError(f"alias target {vid} is not a local variable")
        v = r["values"][ctx[self.col(vid)]]
        if isinstance(v, dict) and "alias" in v:
            return self.resolve(v["alias"], ctx, chain + (vid,))
        return r, v, chain + (vid,)


def exporter_type(name, rtype):
    """Legacy export-tokens.py primitive type rules (pinned 8ec83455), restated."""
    if rtype == "COLOR":
        return "color"
    if name.startswith("font/family/"):
        return "fontFamily"
    if name.startswith("font/weight/"):
        return "fontWeight"
    top = name.split("/")[0]
    if top == "duration":
        return "duration"
    if top == "easing":
        return "cubicBezier"
    if top in ("scale", "layer") or name.startswith("grid/columns/"):
        return "number"
    return "dimension"


def f32(x):
    return struct.unpack("<f", struct.pack("<f", x))[0]


def num_equal(figma, canonical):
    """('exact'|'float32'|None): Figma stores 32-bit floats; float32 equality is the only accepted tolerance."""
    if figma == canonical:
        return "exact"
    if f32(canonical) == figma:
        return "float32"
    return None


def colour_parts(c):
    """Figma float colour -> the DTCG fields the legacy exporter writes (4-decimal components, 8-bit hex, alpha < 1)."""
    comps = [round(c[k], 4) for k in "rgb"]
    hexv = "#" + "".join(f"{round(c[k] * 255):02X}" for k in "rgb")
    alpha = None if c["a"] == 1 else round(c["a"], 4)
    return comps, hexv, alpha


def figma_css(path, rec, lit, canon_prim):
    """CSS text for a Figma terminal literal, using the resolver's ADR rules (units from the public path).
    Returns (css, note) where note names a representation rule applied."""
    typ = exporter_type(rec["name"], rec["type"])
    if typ == "color":
        comps, hexv, alpha = colour_parts(lit)
        v = {"hex": hexv} if alpha is None else {"hex": hexv, "alpha": alpha}
        return resolver.colour(v, path), None
    if typ == "dimension":
        unit = resolver.dimension_unit(path)
        return (resolver.fmt(lit / 16) + "rem" if unit == "rem" else resolver.fmt(lit) + unit), None
    if typ == "duration":
        return resolver.fmt(lit) + "ms", None
    if typ == "cubicBezier":
        m = BEZIER.match(lit)
        return ("cubic-bezier(" + ", ".join(resolver.fmt(float(x)) for x in m.groups()) + ")" if m else None), None
    if typ == "fontFamily":
        prim = canon_prim.get("primitive." + rec["name"].replace("/", "."))
        fallback = ((prim or {}).get("$extensions") or {}).get("io.iodis.fallback")
        if not fallback:
            return None, "no canonical fallback"
        return ", ".join([f'"{lit}"'] + fallback), "fallback list from canonical (Figma STRING holds the family only)"
    return resolver.fmt(lit), None


# --- Checks -----------------------------------------------------------------------------------------------------
class Findings:
    def __init__(self):
        self.items, self.counts = [], {}

    def ok(self, check, n=1):
        self.counts.setdefault(check, {"compared": 0, "matched": 0})
        self.counts[check]["compared"] += n
        self.counts[check]["matched"] += n

    def diff(self, check, cls, subject, detail, rule):
        assert cls in CLASSES, cls
        self.counts.setdefault(check, {"compared": 0, "matched": 0})
        self.counts[check]["compared"] += 1
        self.items.append({"check": check, "class": cls, "subject": subject, "detail": detail, "rule": rule})

    def keys(self):
        return {(i["check"], i["class"], i["subject"], json.dumps(i["detail"], sort_keys=True)) for i in self.items}


def check_inventory(fg, files, F):
    cols = list(fg.cols.values())
    F.ok("inventory") if len(cols) == 6 else F.diff("inventory", "genuine discrepancy", "collections",
                                                     {"count": len(cols)}, "six collections")
    for c in cols:
        mode_ids = {m["modeId"] for m in c["modes"]}
        for vid in c["variableIds"]:
            r = fg.recs.get(vid)
            if r is None:
                F.diff("inventory", "genuine discrepancy", vid, "listed in the collection but not returned", "complete")
                continue
            if set(r["values"]) == mode_ids:
                F.ok("inventory")
            else:
                F.diff("inventory", "genuine discrepancy", f"{c['name']}/{r['name']}",
                       {"modes": sorted(r["values"]), "collection_modes": sorted(mode_ids)}, "a value for every mode")
            if r["remote"]:
                F.diff("inventory", "unresolved", f"{c['name']}/{r['name']}", "remote variable", "local graph")
    if fg.remote_targets:
        F.diff("inventory", "unresolved", "remoteAliasTargets", fg.remote_targets, "no remote dependency")
    else:
        F.ok("inventory")


def check_modes(fg, files, F):
    mapped = set()
    for name in FILE_PREFIX:
        for mid, mname in fg.modes(name):
            fname = fg.mode_file(name, mname)
            mapped.add(fname)
            if fname in files:
                F.ok("modes")
            else:
                F.diff("modes", "missing mapping", f"{name}:{mname}", {"file": fname + ".json"}, "mode -> DTCG file")
    for fname in sorted(set(files) - mapped):
        F.diff("modes", "missing mapping", fname + ".json", "no Figma collection mode", "DTCG file -> mode")


def check_records(fg, files, F):
    canon_prim = files["primitives"]
    seen = {f: set() for f in files}
    for vid in fg.order:
        r, col = fg.recs[vid], fg.col(vid)
        path = fg.path(vid)
        subj = f"{col}/{r['name']}"
        for mid, mname in fg.modes(col):
            fname = fg.mode_file(col, mname)
            if fname not in files:
                continue
            tok = files[fname].get(path)
            if tok is None and col == "Viewport" and path in resolver.NOT_EXPORTED:
                check_not_exported(fg, vid, mid, mname, F)
                continue
            if tok is None:
                F.diff("coverage", "missing mapping", f"{subj} [{mname}]", {"path": path, "file": fname},
                       "variable -> token")
                continue
            seen[fname].add(path)
            F.ok("coverage")
            where = f"{subj} [{mname}]"
            # type
            allowed = FIGMA_TYPES.get(r["type"], set())
            if tok["$type"] not in allowed:
                F.diff("records", "genuine discrepancy", where, {"figma": r["type"], "dtcg": tok["$type"]}, "type")
            elif col == "Primitives" and exporter_type(r["name"], r["type"]) != tok["$type"]:
                F.diff("records", "genuine discrepancy", where,
                       {"exporter_rule": exporter_type(r["name"], r["type"]), "dtcg": tok["$type"]}, "type")
            else:
                F.ok("records")
            # value: alias edge or typed literal
            fv, dv = r["values"][mid], tok["$value"]
            dm = resolver.REF.match(dv) if isinstance(dv, str) else None
            if isinstance(fv, dict) and "alias" in fv:
                target = fv["alias"]
                if target not in fg.recs:
                    F.diff("records", "unresolved", where, {"alias": target}, "alias target is not local")
                    continue
                want = "{" + fg.path(target) + "}"
                if dv == want:
                    F.ok("records")
                else:
                    F.diff("records", "genuine discrepancy", where,
                           {"figma_alias": f"{fg.col(target)}/{fg.recs[target]['name']}", "figma_ref": want, "dtcg": dv},
                           "alias edge")
            elif dm:
                F.diff("records", "genuine discrepancy", where, {"figma_literal": fv, "dtcg": dv}, "alias edge")
            else:
                compare_literal(r, fv, tok, where, F)
            # description (Figma HTML-escapes; the legacy exporter unescapes)
            fd, dd = r["description"], tok.get("$description", "")
            if fd == dd:
                F.ok("descriptions")
            elif html.unescape(fd) == dd:
                F.diff("descriptions", "approved representation difference", where, {"escaped": True},
                       "Figma stores descriptions HTML-escaped; the exporter unescapes")
            else:
                F.diff("descriptions", "genuine discrepancy", where, {"figma": html.unescape(fd), "dtcg": dd},
                       "description")
    # reverse coverage: every DTCG token has a Figma variable in the mapped collection mode
    for fname, toks in files.items():
        for path in sorted(set(toks) - seen[fname]):
            if fname.startswith("semantic.") and toks[path]["$type"] == "shadow":
                F.diff("coverage", "approved representation difference", f"{fname}:{path}",
                       "composite built from an Elevation/* effect style (checked under effects)",
                       "ADR-0011; legacy export-tokens.py shadow composites")
            else:
                F.diff("coverage", "missing mapping", f"{fname}:{path}", "no Figma variable", "token -> variable")


def check_not_exported(fg, vid, mid, mname, F):
    """ADR-0013 Figma-only Viewport variables: absent from the canonical inputs by design, so their values are checked
    against the ADR-0013 table the resolver restates (breakpoint/min = the range's lower bound in px, base 0;
    grid/offset = 0) instead of against a token."""
    r, path = fg.recs[vid], fg.path(vid)
    ctx = {"Primitives": fg.modes("Primitives")[0][0], "Viewport": mid}
    try:
        _, lit, chain = fg.resolve(vid, ctx)
    except (KeyError, ValueError) as e:
        F.diff("coverage", "missing mapping", f"Viewport/{r['name']} [{mname}]", str(e), "alias target")
        return
    if path == "breakpoint.min":
        lo = next(lo for n, lo, hi in resolver.VIEWPORT_TABLE if n == mname)
        want = 0 if lo is None else lo * 16
    else:
        want = 0
    if lit == want and r["hidden"] and not r["codeSyntax"]:
        F.diff("coverage", "intentional export omission", f"Viewport/{r['name']} [{mname}]",
               {"value_px": lit, "adr_0013_px": want, "alias": fg.recs[chain[-1]]["name"]},
               "ADR-0013 Figma-only variable, not exported (legacy NOT_EXPORTED); value checked against ADR-0013")
    else:
        F.diff("coverage", "genuine discrepancy", f"Viewport/{r['name']} [{mname}]",
               {"value_px": lit, "adr_0013_px": want, "hidden": r["hidden"], "codeSyntax": r["codeSyntax"]},
               "ADR-0013 Figma-only variable value")


def compare_literal(r, fv, tok, where, F):
    typ, dv = tok["$type"], tok["$value"]
    if typ == "color":
        comps, hexv, alpha = colour_parts(fv)
        got = {"components": comps, "hex": hexv, "alpha": alpha}
        want = {"components": dv.get("components"), "hex": dv.get("hex"), "alpha": dv.get("alpha")}
        if dv.get("colorSpace") == "srgb" and got == want:
            F.ok("records")
        else:
            F.diff("records", "genuine discrepancy", where, {"figma": fv, "figma_as_dtcg": got, "dtcg": dv}, "colour")
        return
    if typ in ("dimension", "duration"):
        unit = "px" if typ == "dimension" else "ms"
        if not isinstance(dv, dict) or dv.get("unit") != unit:
            F.diff("records", "genuine discrepancy", where, {"figma": fv, "dtcg": dv}, f"{typ} unit {unit}")
            return
        dv = dv["value"]
    if typ == "cubicBezier":
        m = BEZIER.match(fv) if isinstance(fv, str) else None
        if m and [float(x) for x in m.groups()] == [float(x) for x in dv]:
            F.diff("records", "approved representation difference", where, {"figma": fv, "dtcg": dv},
                   "easing: Figma STRING cubic-bezier() text, DTCG cubicBezier array (legacy exporter)")
        else:
            F.diff("records", "genuine discrepancy", where, {"figma": fv, "dtcg": dv}, "cubic bezier")
        return
    if typ == "fontFamily":
        if fv == dv:
            F.diff("records", "approved representation difference", where,
                   {"family": fv, "canonical_fallback": (tok.get("$extensions") or {}).get("io.iodis.fallback")},
                   "family matches; the io.iodis.fallback list exists only in DTCG (Figma STRING, ADR-0020)")
        else:
            F.diff("records", "genuine discrepancy", where, {"figma": fv, "dtcg": dv}, "font family")
        return
    how = num_equal(fv, dv) if isinstance(fv, (int, float)) and isinstance(dv, (int, float)) else None
    if how == "exact":
        F.ok("records")
    elif how == "float32":
        F.diff("records", "unsupported Figma representation", where, {"figma": fv, "dtcg": dv},
               "Figma FLOAT is 32-bit: the stored value is exactly the float32 of the canonical value")
    else:
        F.diff("records", "genuine discrepancy", where, {"figma": fv, "dtcg": dv}, typ)


def declared_props(rules):
    return {p for r in rules for p, _ in r["decls"] if p.startswith("--")}


def check_web(fg, exp, rules, props, F):
    declared = declared_props(rules)
    for vid in fg.order:
        r, col = fg.recs[vid], fg.col(vid)
        path, subj = fg.path(vid), f"{col}/{r['name']}"
        public = resolver.css_name(path) in exp["paths"] and exp["paths"][resolver.css_name(path)] == path
        cs = r["codeSyntax"]
        if set(cs) - {"WEB"}:
            F.diff("web", "unresolved", subj, {"platforms": sorted(cs)}, "only WEB is defined")
        if col in PRIVATE_COLLECTIONS or path in resolver.NOT_EXPORTED:
            leaked = resolver.css_name(path) in declared or resolver.css_name(path) in props
            if not cs and not leaked:
                F.diff("web", "intentional export omission", subj,
                       "no code syntax and no CSS property",
                       "ADR-0006/0016 private" if col in PRIVATE_COLLECTIONS else "ADR-0013 not exported")
            else:
                F.diff("web", "genuine discrepancy", subj, {"codeSyntax": cs, "in_css": leaked}, "private stays private")
            continue
        m = WEB.match(cs.get("WEB", ""))
        if not m:
            F.diff("web", "genuine discrepancy", subj, {"codeSyntax": cs}, "WEB is var(--io-...)")
            continue
        name = m.group(1)
        problems = []
        if name not in declared:
            problems.append("not declared in tokens.css")
        if name not in props:
            problems.append("not in properties.json")
        if exp["paths"].get(name) != path:
            problems.append(f"maps to {exp['paths'].get(name)} in the canonical expectations, not {path}")
        if not public:
            problems.append("variable path is not public in the canonical expectations")
        if problems:
            F.diff("web", "genuine discrepancy", subj, {"web": cs["WEB"], "problems": problems}, "WEB code syntax")
        else:
            F.ok("web")
    # reverse: every generated public property is reachable from exactly one Figma WEB or one effect style
    webs = {}
    for vid in fg.order:
        m = WEB.match(fg.recs[vid]["codeSyntax"].get("WEB", ""))
        if m:
            webs.setdefault(m.group(1), []).append(vid)
    styles = {}
    for s in fg.effects:
        m = CODE_SUFFIX.match(s["description"])
        if m:
            styles.setdefault(m.group(2), []).append(s["name"])
    for name in sorted(props):
        n = len(webs.get(name, [])) + len(styles.get(name, []))
        if n == 1:
            F.ok("web-reverse")
        else:
            F.diff("web-reverse", "missing mapping" if n == 0 else "genuine discrepancy", name,
                   {"variables": webs.get(name, []), "effect_styles": styles.get(name, [])}, "one Figma source")


def effect_layers(fg, style, ctx):
    """Resolved (offsetX, offsetY, blur, spread, colour) per layer in a context, plus the bound variable paths."""
    out = []
    for e in style["effects"]:
        bound = e["boundVariables"]
        vals, paths = {}, {}
        for field, key in (("offsetX", "offsetX"), ("offsetY", "offsetY"), ("blur", "radius"), ("spread", "spread"),
                           ("color", "color")):
            if key in bound:
                rec, lit, _ = fg.resolve(bound[key], ctx)
                vals[field], paths[field] = lit, fg.path(bound[key])
            else:
                raw = {"offsetX": e["offset"]["x"], "offsetY": e["offset"]["y"], "blur": e["radius"],
                       "spread": e["spread"], "color": e["color"]}[field]
                vals[field], paths[field] = raw, None
        out.append({"type": e["type"], "visible": e["visible"], "blend": e["blendMode"], "vals": vals,
                    "paths": paths})
    return out


def shadow_css(layers):
    parts = []
    for L in layers:
        v = L["vals"]
        comps, hexv, alpha = colour_parts(v["color"])
        col = resolver.colour({"hex": hexv} if alpha is None else {"hex": hexv, "alpha": alpha}, "shadow")
        parts.append(" ".join([resolver.fmt(v[k]) + "px" for k in ("offsetX", "offsetY", "blur", "spread")] + [col]))
    return ", ".join(parts)


def check_effects(fg, files, F):
    names = {}
    for s in fg.effects:
        if not s["name"].startswith("Elevation/"):
            F.diff("effects", "unresolved", s["name"], "effect style outside Elevation/*", "shadow composites")
            continue
        names["shadow." + s["name"].split("/", 1)[1].lower()] = s
    for m in ("light", "dark"):
        toks = {p: t for p, t in files[f"semantic.{m}"].items() if t["$type"] == "shadow"}
        mid = [i for i, n in fg.modes("Semantic") if n.lower() == m][0]
        ctx = {"Primitives": fg.modes("Primitives")[0][0], "Brand": fg.modes("Brand")[0][0], "Semantic": mid}
        for path in sorted(set(toks) | set(names)):
            subj = f"{path} [{m}]"
            if path not in names or path not in toks:
                F.diff("effects", "missing mapping", subj, {"style": path in names, "token": path in toks},
                       "style <-> composite")
                continue
            style, tok = names[path], toks[path]
            layers = effect_layers(fg, style, ctx)
            if len(layers) != len(tok["$value"]):
                F.diff("effects", "genuine discrepancy", subj, {"figma": len(layers), "dtcg": len(tok["$value"])},
                       "layer count")
                continue
            scope = resolver.Scope(files["primitives"], files["brand.iodis"], files[f"semantic.{m}"])
            for i, (L, D) in enumerate(zip(layers, tok["$value"])):
                if (L["type"], L["visible"], L["blend"]) != ("DROP_SHADOW", True, "NORMAL"):
                    F.diff("effects", "genuine discrepancy", f"{subj} layer {i}",
                           [L["type"], L["visible"], L["blend"]], "visible normal drop shadow")
                for field in ("offsetX", "offsetY", "blur", "spread", "color"):
                    ref = resolver.REF.match(D[field]).group(1)
                    where = f"{subj} layer {i} {field}"
                    if L["paths"][field] is not None:
                        if L["paths"][field] == ref:
                            F.ok("effects")
                        else:
                            F.diff("effects", "genuine discrepancy", where, {"figma": L["paths"][field], "dtcg": ref},
                                   "bound variable = composite reference")
                        continue
                    term = scope.final(ref)["$value"]  # unbound: compare the literal with the referenced terminal
                    lit = L["vals"][field]
                    same = (num_equal(lit, term["value"]) is not None) if isinstance(term, dict) and "value" in term \
                        else False
                    if same:
                        F.diff("effects", "approved representation difference", where, {"figma_literal": lit, "dtcg": ref},
                               "unbound effect field holds the referenced value (Figma binds no variable here)")
                    else:
                        F.diff("effects", "genuine discrepancy", where, {"figma_literal": lit, "dtcg": ref, "value": term},
                               "unbound effect field value")
            m_code = CODE_SUFFIX.match(style["description"])
            desc = html.unescape(m_code.group(1)) if m_code else html.unescape(style["description"])
            if m_code and m_code.group(2) == resolver.css_name(path) and desc == tok.get("$description", ""):
                F.diff("effects", "approved representation difference", f"{subj} description",
                       {"code": m_code.group(2)}, "style description = token description + ' Code: var(--io-...).'")
            else:
                F.diff("effects", "genuine discrepancy", f"{subj} description",
                       {"figma": style["description"], "dtcg": tok.get("$description")}, "description")


def contexts(fg):
    for _, m in fg.modes("Semantic"):
        for _, d in fg.modes("Density"):
            for _, v in fg.modes("Viewport"):
                for _, s in fg.modes("Surface"):
                    yield m.lower(), d.lower(), v, s


def check_resolution(fg, files, exp, rules, F):
    """Figma terminal values in every context vs the resolver expectation and the static stylesheet evaluation."""
    canon_prim = files["primitives"]
    mode_id = {c: {n.lower(): i for i, n in fg.modes(c)} for c in FILE_PREFIX}
    one = {c: fg.modes(c)[0][0] for c in ("Primitives", "Brand")}
    public = [vid for vid in fg.order if fg.col(vid) in ("Semantic", "Density", "Viewport", "Surface")
              and fg.path(vid) not in resolver.NOT_EXPORTED]
    shadows = {"shadow." + s["name"].split("/", 1)[1].lower(): s for s in fg.effects if s["name"].startswith("Elevation/")}
    root_cache = {}
    for m, d, v, s in contexts(fg):
        ctx = dict(one, Semantic=mode_id["Semantic"][m], Density=mode_id["Density"][d],
                   Viewport=mode_id["Viewport"][v.lower()], Surface=mode_id["Surface"][s])
        cx = f"{m}/{d}/{v}/{s}"
        key = (m, d, v)
        if key not in root_cache:
            env = {"width": RANGE_WIDTH[v], "font": 16, "system": m}
            root_el = {"root": True, "attrs": {"data-brand": "iodis", "data-mode": m, "data-density": d}}
            root_cache[key] = (env, cascade.cascade(rules, root_el, env))
        env, root = root_cache[key]
        child = cascade.cascade(rules, {"root": False, "attrs": {"data-surface": s}}, env, root)
        theme = exp["theme"][("iodis", m, d)]
        for vid in public:
            col, path = fg.col(vid), fg.path(vid)
            name = resolver.css_name(path)
            if col != "Surface" and s != "page":
                continue  # root properties are computed on the root, without the surface child: once per (m, d, v)
            subj = f"{col}/{fg.recs[vid]['name']}"
            try:
                rec, lit, chain = fg.resolve(vid, ctx)
                got, note = figma_css(path, rec, lit, canon_prim)
                if col == "Surface":
                    target = exp["surfaces"][s][name]
                    want_exp = None if target["declared"] == "initial" else theme[target["target"]]
                    want_css = child.get(name)
                elif col == "Viewport":
                    want_exp, want_css = exp["ranges"][v][name], root.get(name)
                else:
                    want_exp, want_css = theme[name], root.get(name)
            except (KeyError, ValueError) as e:
                F.diff("resolution", "missing mapping", f"{subj} @ {m}/{d}/{v}/{s}", {"error": str(e)[:160]},
                       "context resolution")
                continue
            want_css = verify.canonical(want_css)
            for label, want in (("expected", want_exp), ("css", want_css)):
                check = "resolution" if label == "expected" else "static-css"
                if got == want and note is None:
                    F.ok(check)
                elif got == want:
                    F.diff(check, "approved representation difference", f"{subj} @ {cx}", {"value": got, "note": note},
                           "ADR-0020 family fallback")
                elif col == "Surface" and want is None and path == resolver.PAGE_INITIAL_ROLE and s == "page":
                    F.diff(check, "approved representation difference", f"{subj} @ {cx}",
                           {"figma": got, label: "initial (inherits the host weight)"}, "ADR-0041 page initial")
                else:
                    F.diff(check, "genuine discrepancy", f"{subj} @ {cx}",
                           {"figma": got, label: want, "chain": [fg.recs[c]["name"] for c in chain]}, "terminal value")
        if s == "page" and v == "base":
            for path, style in sorted(shadows.items()):
                ctx_s = dict(one, Semantic=mode_id["Semantic"][m])
                got = shadow_css(effect_layers(fg, style, ctx_s))
                name = resolver.css_name(path)
                for check, want in (("resolution", theme.get(name)), ("static-css", verify.canonical(root.get(name)))):
                    if got == want:
                        F.ok(check)
                    else:
                        F.diff(check, "genuine discrepancy", f"{style['name']} @ {m}/{d}", {"figma": got, "want": want},
                               "shadow composite")


def check_surface_rules(fg, rules, F):
    mode_id = {n: i for i, n in fg.modes("Surface")}
    for rule in rules:
        hits = [s for s in mode_id
                if cascade.match_list(rule["compiled"], {"root": False, "attrs": {"data-surface": s}}) is not None]
        decls = {p: val for p, val in rule["decls"] if p.startswith("--io-context-")}
        if not decls:
            continue
        if len(hits) != 1:
            F.diff("surfaces", "unresolved", rule["selector"], hits, "one surface per rule")
            continue
        s = hits[0]
        for vid in fg.order:
            if fg.col(vid) != "Surface":
                continue
            r = fg.recs[vid]
            name = resolver.css_name(fg.path(vid))
            target = r["values"][mode_id[s]]["alias"]
            want = f"var({resolver.css_name(fg.path(target))})"
            got = decls.get(name)
            if got == want:
                F.ok("surfaces")
            elif s == "page" and fg.path(vid) == resolver.PAGE_INITIAL_ROLE and got == "initial":
                F.diff("surfaces", "approved representation difference", f"{s} {name}",
                       {"figma_alias": fg.recs[target]["name"], "css": got}, "ADR-0041 page initial")
            else:
                F.diff("surfaces", "genuine discrepancy", f"{s} {name}", {"figma": want, "css": got}, "surface rule")


def check_legacy(fg, graph, legacy, F):
    """Screening only: equal hashes say the extracted bodies serialize identically, not that the files are linked."""
    lm = {i: (b, k) for i, b, k in legacy["records"]}
    same_body = same_key = 0
    for vid in fg.order:
        r = fg.recs[vid]
        rest = {k: v for k, v in r.items() if k != "key"}
        body = hashlib.sha256(canonical_json(rest)).hexdigest()[:16]
        key = hashlib.sha256(r["key"].encode("utf-8")).hexdigest()[:16]
        lb, lk = lm.get(vid, (None, None))
        if lb == body:
            same_body += 1
        else:
            F.diff("legacy-screen", "unresolved", f"{fg.col(vid)}/{r['name']}", "record body hash differs", "screening")
        same_key += lk == key
    for vid in sorted(set(lm) - set(fg.order)):
        F.diff("legacy-screen", "unresolved", vid, "Legacy-only variable", "screening")
    cols = []
    for c in graph["collections"]:
        body = hashlib.sha256(canonical_json({"name": c["name"], "modes": c["modes"], "defaultModeId": c["defaultModeId"],
                                              "hidden": c["hidden"], "variableIds": c["variableIds"]})).hexdigest()[:16]
        lc = next((x for x in legacy["collections"] if x["id"] == c["id"]), None)
        cols.append({"collection": c["name"], "body_equal": bool(lc and lc["body"] == body),
                     "key_equal": bool(lc and lc["key"] == hashlib.sha256(c["key"].encode()).hexdigest()[:16])})
    return {"records": len(fg.order), "legacy_records": len(lm), "body_hash_equal": same_body,
            "key_hash_equal": same_key, "collections": cols,
            "beta_whole_graph_sha256": None, "legacy_whole_graph_sha256": legacy["meta"]["allRecordsSha256"]}


def run_all(records, graph, files, exp, rules, props):
    fg = Figma(records, graph)
    F = Findings()
    check_inventory(fg, files, F)
    check_modes(fg, files, F)
    check_records(fg, files, F)
    check_web(fg, exp, rules, props, F)
    check_effects(fg, files, F)
    check_resolution(fg, files, exp, rules, F)
    check_surface_rules(fg, rules, F)
    return fg, F


# --- Negative controls ------------------------------------------------------------------------------------------
def find(records, col_suffix, name):
    return next(r for r in records if r["name"] == name and r["collection"].endswith(col_suffix))


def controls(records, graph, files, rules, props, base_exp):
    """Each control mutates copies, recomputes expectations where the canonical inputs change, and must yield a
    discrepancy (genuine discrepancy or missing mapping) that the baseline does not have."""
    def wrong_alias(R, G, Fl, Ru, P):  # Semantic color/text/default Light: brand neutral 12 -> 11
        find(R, "40:2", "color/text/default")["values"]["40:0"] = {"alias": "VariableID:40:14"}

    def wrong_value(R, G, Fl, Ru, P):  # primitive gray light 2, red channel one 8-bit step
        find(R, "35:2", "color/gray/light/2")["values"]["35:0"]["r"] += 1 / 255

    def wrong_alpha(R, G, Fl, Ru, P):  # translucent primitive alpha
        find(R, "35:2", "color/scrim/light")["values"]["35:0"]["a"] = 0.5

    def wrong_number(R, G, Fl, Ru, P):  # 0.98 -> 0.97 (beyond float32)
        find(R, "35:2", "scale/98")["values"]["35:0"] = 0.9700000286102295

    def wrong_type(R, G, Fl, Ru, P):  # canonical $type dimension -> number for one primitive
        Fl["primitives"]["primitive.space.4"]["$type"] = "number"

    def wrong_unit(R, G, Fl, Ru, P):  # canonical unit px -> ms
        Fl["primitives"]["primitive.radius.8"]["$value"] = {"value": 8, "unit": "ms"}

    def mode_swap(R, G, Fl, Ru, P):  # Density size/control/md: Default and Compact swapped
        v = find(R, "53:2", "size/control/md")["values"]
        v["53:0"], v["53:1"] = v["53:1"], v["53:0"]

    def surface_mode_swap(R, G, Fl, Ru, P):  # Surface context/link/default: info and success swapped
        v = find(R, "207:18", "context/link/default")["values"]
        v["207:1"], v["207:2"] = v["207:2"], v["207:1"]

    def missing_variable(R, G, Fl, Ru, P):  # drop one Density variable from the extract
        rid = find(R, "53:2", "font/body/md/size")["id"]
        R[:] = [r for r in R if r["id"] != rid]
        for c in G["collections"]:
            c["variableIds"] = [i for i in c["variableIds"] if i != rid]

    def missing_token(R, G, Fl, Ru, P):  # drop one canonical token from one mode file
        del Fl["semantic.dark"]["color.border.input"]

    def renamed(R, G, Fl, Ru, P):  # Figma variable renamed (mapping no longer found)
        find(R, "40:2", "color/icon/muted")["name"] = "color/icon/subtle"

    def detached(R, G, Fl, Ru, P):  # alias replaced by its own resolved literal
        find(R, "53:2", "radius/inline")["values"]["53:0"] = 4

    def wrong_web(R, G, Fl, Ru, P):
        find(R, "40:2", "color/text/muted")["codeSyntax"] = {"WEB": "var(--io-color-text-mute)"}

    def leaked_web(R, G, Fl, Ru, P):  # a private Brand variable gains code syntax
        find(R, "40:3", "brand/accent/light/9")["codeSyntax"] = {"WEB": "var(--io-brand-accent-light-9)"}

    def wrong_css(R, G, Fl, Ru, P):  # generated dark rule value changed
        for r in Ru:
            if r["selector"].endswith('[data-mode="dark"]') and r["media"] is None:
                r["decls"] = [(p, "#000000" if p == "--io-color-text-default" else v) for p, v in r["decls"]]

    def wrong_surface_rule(R, G, Fl, Ru, P):
        for r in Ru:
            if r["selector"] == '[data-surface="warning"]':
                r["decls"] = [(p, "var(--io-color-status-danger-text)" if p == "--io-context-link-default" else v)
                              for p, v in r["decls"]]

    def wrong_effect(R, G, Fl, Ru, P):  # effect layer bound to the wrong blur primitive
        s = next(s for s in G["effectStyles"] if s["name"] == "Elevation/Floating")
        s["effects"][1]["boundVariables"]["radius"] = "VariableID:35:254"

    def wrong_description(R, G, Fl, Ru, P):
        find(R, "53:2", "space/gap/lg")["description"] = "Use for something else."

    out = []
    for fn in (wrong_alias, wrong_value, wrong_alpha, wrong_number, wrong_type, wrong_unit, mode_swap,
               surface_mode_swap, missing_variable, missing_token, renamed, detached, wrong_web, leaked_web, wrong_css,
               wrong_surface_rule, wrong_effect, wrong_description):
        R, G, Fl, Ru, P = (copy.deepcopy(x) for x in (records, graph, files, rules, props))
        fn(R, G, Fl, Ru, P)
        refused = None
        try:
            exp_m = expectations_from(Fl)
        except resolver.ResolveError as e:  # the canonical resolver refuses the mutated inputs: keep the baseline
            refused, exp_m = str(e)[:200], base_exp  # expectations so the parity checks still run on the mutation
        _, F = run_all(R, G, Fl, exp_m, Ru, P)
        new = [i for i in F.items if (i["check"], i["class"], i["subject"], json.dumps(i["detail"], sort_keys=True))
               not in BASELINE_KEYS and i["class"] in ("genuine discrepancy", "missing mapping")]
        out.append({"control": fn.__name__, "detected": bool(new), "count": len(new),
                    "by": sorted({f"{i['check']}: {i['class']}" for i in new}),
                    "example": new[0] if new else None, "resolver_refused": refused})
    return out


def expectations_from(files):
    """resolver.expectations() reads a directory; rebuild it from (possibly mutated) in-memory files without writing."""
    orig = resolver.load_inputs
    resolver.load_inputs = lambda _d: files
    try:
        return resolver.expectations(TOKENS)
    finally:
        resolver.load_inputs = orig


BASELINE_KEYS = set()


def main():
    global BASELINE_KEYS
    sys.stdout.reconfigure(encoding="utf-8")
    out_path = os.path.join(HERE, "results.json")
    args = sys.argv[1:]
    if args[:1] == ["--out"] and len(args) == 2:
        out_path = os.path.abspath(args[1])
    elif args:
        sys.exit(__doc__)
    records, graph, legacy = load_figma()
    files = resolver.load_inputs(TOKENS)
    exp = resolver.expectations(TOKENS)
    rules, props = load_artifacts()
    fg, F = run_all(records, graph, files, exp, rules, props)
    BASELINE_KEYS = F.keys()
    screen = check_legacy(fg, graph, legacy, F)
    screen["beta_whole_graph_sha256"] = hashlib.sha256(canonical_json(records)).hexdigest()
    neg = controls(records, graph, files, rules, props, exp)

    by_class = {c: 0 for c in CLASSES}
    for i in F.items:
        by_class[i["class"]] += 1
    by_check_class = {}
    for i in F.items:
        by_check_class.setdefault(i["check"], {}).setdefault(i["class"], 0)
        by_check_class[i["check"]][i["class"]] += 1
    groups = {}
    for i in F.items:
        g = groups.setdefault((i["check"], i["class"], i["rule"]), {"check": i["check"], "class": i["class"],
                                                                     "rule": i["rule"], "n": 0, "examples": []})
        g["n"] += 1
        if len(g["examples"]) < 3:
            g["examples"].append({"subject": i["subject"], "detail": i["detail"]})
    inputs = {"figma": {os.path.relpath(p, HERE).replace(os.sep, "/"): sha256_file(p)
                        for p in sorted(glob.glob(os.path.join(HERE, "figma", "*", "*.json")))},
              "tokens": {f: sha256_file(os.path.join(TOKENS, f)) for f in sorted(os.listdir(TOKENS))},
              "artifacts": {f: sha256_file(os.path.join(ARTIFACTS, f)) for f in ("tokens.css", "properties.json")},
              "imported_tooling": {f: sha256_file(os.path.join(ROOT, "tooling", "tokens", "independent", f))
                                   for f in ("resolver.py", "cascade.py", "verify.py")}}
    counts = {c["name"]: len(c["variableIds"]) for c in graph["collections"]}
    result = {
        "schema": "iodisui.task-008.parity/1",
        "figma": {"beta_file": graph["meta"]["fileKey"], "legacy_file": legacy["meta"]["fileKey"],
                  "variables": len(records), "collections": counts,
                  "modes": {c["name"]: [m["name"] for m in c["modes"]] for c in graph["collections"]},
                  "effect_styles": [s["name"] for s in graph["effectStyles"]],
                  "remote_alias_targets": graph["remoteAliasTargets"]},
        "canonical": {"files": len(files), "tokens": {k: len(v) for k, v in files.items()},
                      "public_properties": len(props), "resolver_gaps": exp["gaps"], "resolver_notes": exp["notes"],
                      "spinner_paths_in_figma": {p: p in {fg.path(v) for v in fg.order}
                                                 for p in resolver.SPINNER_PATHS}},
        "coverage": F.counts,
        "classes": by_class,
        "by_check": by_check_class,
        "groups": sorted(groups.values(), key=lambda g: (g["check"], CLASSES.index(g["class"]), g["rule"])),
        "findings": F.items,
        "legacy_screen": screen,
        "negative_controls": neg,
        "inputs": inputs,
    }
    with open(out_path, "w", encoding="utf-8", newline="\n") as f:
        json.dump(result, f, indent=1, ensure_ascii=False, sort_keys=False)
        f.write("\n")

    print(f"Beta {graph['meta']['fileKey']}: {len(records)} variables, collections {counts}")
    for check, c in F.counts.items():
        print(f"  {check:14} compared {c['compared']:6}  matched {c['matched']:6}  "
              f"classified {c['compared'] - c['matched']:5}  {by_check_class.get(check, {})}")
    print("classes:", by_class)
    print(f"legacy screen: {screen['body_hash_equal']}/{screen['records']} record bodies equal, "
          f"{screen['key_hash_equal']} keys equal")
    for n in neg:
        print(f"  control {n['control']:20} {'detected' if n['detected'] else 'MISSED'} {n['count']:4}  {n['by']}"
              + ("  (resolver also refused the inputs)" if n['resolver_refused'] else ""))
    print(f"wrote {out_path}")
    return 0 if all(n["detected"] for n in neg) else 1


if __name__ == "__main__":
    sys.exit(main())

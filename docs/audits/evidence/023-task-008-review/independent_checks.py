"""Independent Audit 022 checks. Run with python -I independent_checks.py <repo> <evidence directory>."""
from collections import Counter
from copy import deepcopy
from hashlib import sha256
from itertools import product
from pathlib import Path
import contextlib
import importlib.util
import io
import json
import re
import sys
import tempfile

sys.dont_write_bytecode = True
repo, out = (Path(arg) for arg in sys.argv[1:])
evidence = repo / "docs/audits/evidence/022-task-008"

def read(path):
    return json.loads(path.read_text(encoding="utf-8"))

def digest(obj):
    return sha256(json.dumps(obj, ensure_ascii=False, separators=(",", ":")).encode()).hexdigest()

def payload(path):
    return read(evidence / "figma" / path)["data"]

def unique_dict(rows, key):
    index = {key(row): row for row in rows}
    assert len(index) == len(rows)
    return index

def flatten(obj, prefix=()):
    if "$value" in obj:
        yield ".".join(prefix), obj
    else:
        for name, child in obj.items():
            if not name.startswith("$"):
                yield from flatten(child, prefix + (name,))

parts = [payload(f"beta/records-{i}.json")["records"] for i in range(6)]
records = [record for part in parts for record in part]
by_id = unique_dict(records, lambda r: r["id"])
graph = payload("beta/graph.json")
cols = unique_dict(graph["collections"], lambda c: c["id"])
assert len(cols) == len({c["name"] for c in cols.values()}) == 6
beta_key = "VJL5k5tsvOXUysEA3pgVNC"
legacy_key = "O4Zl7Rog77r6MCzweL6z03"
plan = payload("beta/plan.json")
assert len(list((evidence / "figma").glob("*/*.json"))) == 10
for path in (evidence / "figma").glob("*/*.json"):
    meta = read(path)["data"]["meta"]
    side = path.parent.name
    assert meta["fileKey"] == (beta_key if side == "beta" else legacy_key)
    assert meta["recordCount"] == meta["localVariableCount"] == 553 and meta["unlisted"] == []
    assert meta["mode"] == path.stem.split("-")[0]
    if meta["mode"] == "records":
        assert meta["part"] == int(path.stem.split("-")[1])
    assert meta["partCount"] == 6
for layout, part in zip(plan["parts"], parts, strict=True):
    assert layout == {"first":part[0]["id"], "last":part[-1]["id"], "n":len(part),
                      "bytes":len(json.dumps(part, ensure_ascii=False, separators=(",", ":")).encode())}
assert [vid for c in cols.values() for vid in c["variableIds"]] == [r["id"] for r in records]
assert plan["collections"] == [{"id":c["id"], "name":c["name"], "n":len(c["variableIds"])} for c in cols.values()]
assert len({r["key"] for r in records}) == 553 and len({c["key"] for c in cols.values()}) == 6
mode_counts = {}
for cid, c in cols.items():
    mids = {m["modeId"] for m in c["modes"]}
    assert len(mids) == len(c["modes"]) == len({m["name"] for m in c["modes"]})
    assert c["defaultModeId"] == c["modes"][0]["modeId"] and not c["remote"] and not c["isExtension"]
    mode_counts[c["name"]] = len(mids)
    for vid in c["variableIds"]:
        assert by_id[vid]["collection"] == cid and set(by_id[vid]["values"]) == mids
assert sum(mode_counts.values()) == 17 and graph["remoteAliasTargets"] == {}
assert all(not r["remote"] for r in records)

path_by_id = {r["id"]: ("primitive." if cols[r["collection"]]["name"] == "Primitives" else "")
              + ".".join(r["name"].split("/")) for r in records}
assert len(set(path_by_id.values())) == 553
mode_files = {("primitives" if c["name"] == "Primitives" else f'{c["name"].lower()}.{m["name"].lower()}'):
              (c, m["modeId"]) for c in cols.values() for m in c["modes"]}
dtcg = {p.stem: dict(flatten(read(p))) for p in (repo / "tokens").glob("*.json") if p.stem != "provenance"}
assert dtcg.keys() == mode_files.keys() and len(mode_files) == 17
omitted = {"breakpoint.min", "grid.offset"}
edges = Counter()
mapped_slots = alias_slots = 0
for fname, (c, mid) in mode_files.items():
    expected = {path_by_id[vid] for vid in c["variableIds"]} - omitted
    shadows = {"shadow.raised", "shadow.floating", "shadow.overlay"} if c["name"] == "Semantic" else set()
    assert set(dtcg[fname]) == expected | shadows
    for vid in c["variableIds"]:
        r = by_id[vid]
        p = path_by_id[vid]
        value = r["values"][mid]
        target = value.get("alias") if isinstance(value, dict) else None
        if target:
            t = by_id[target]
            assert r["type"] == t["type"]
            edges[c["name"], cols[t["collection"]]["name"]] += 1
        if p in omitted:
            want = "primitive.space.0" if p == "grid.offset" else "primitive.breakpoint." + str(
                [0,640,768,1024,1280,1536][[m["modeId"] for m in c["modes"]].index(mid)])
            assert path_by_id[target] == want and r["type"] == "FLOAT" and not r["scopes"] and r["hidden"] and not r["codeSyntax"]
            assert dtcg["primitives"][want]["$value"] == {"value":int(want.rsplit(".", 1)[1]), "unit":"px"}
            continue
        mapped_slots += 1
        if target:
            assert dtcg[fname][p]["$value"] == "{" + path_by_id[target] + "}"
            alias_slots += 1
        else:
            assert c["name"] == "Primitives"
assert mapped_slots == 828
assert alias_slots == mapped_slots - 271

def resolve(vid, modes, trail=()):
    assert vid not in trail
    r = by_id[vid]
    value = r["values"][modes[r["collection"]]]
    if isinstance(value, dict) and "alias" in value:
        return resolve(value["alias"], modes, (*trail, vid))
    return r, value

resolved = 0
for modes in product(*[[m["modeId"] for m in c["modes"]] for c in cols.values()]):
    ctx = dict(zip(cols, modes, strict=True))
    for vid in by_id:
        r, _ = resolve(vid, ctx)
        assert r["type"] == by_id[vid]["type"]
        resolved += 1
assert resolved == 553 * 120
print("Independent structure: 553 unique IDs/keys/paths; plan and membership reconcile; 17 modes/files;",
      f"{mapped_slots} mapped slots ({alias_slots} alias edges), 12 exact ADR-0013 omission slots;",
      f"{resolved} graph walks across 120 contexts.")
print("Alias mode slots by collection edge:", dict(sorted(edges.items())))

styles = unique_dict(graph["effectStyles"], lambda s: s["name"])
css = (repo / "src/tokens/tokens.css").read_text(encoding="utf-8")
prop_map = read(repo / "src/tokens/properties.json")
css_declared = set(re.findall(r"(?m)^\s*(--io-[\w-]+):", css))
web_map = {r["codeSyntax"]["WEB"][4:-1]: r["name"] for r in records if r["codeSyntax"]}
assert len(web_map) == sum(bool(r["codeSyntax"]) for r in records) == 202
shadow_props = {"--io-shadow-" + name.split("/")[1].lower() for name in styles}
assert len(shadow_props) == len(styles) == 3 and not web_map.keys() & shadow_props
assert css_declared == set(prop_map) == web_map.keys() | shadow_props
for level in ("raised", "floating", "overlay"):
    style = styles[f"Elevation/{level.title()}"]
    prop = f"--io-shadow-{level}"
    assert prop_map[prop] == "color"
    desc, annotation = style["description"].rsplit(" Code: ", 1)
    assert annotation == f"var({prop})."
    for mode in ("light", "dark"):
        tok = dtcg[f"semantic.{mode}"][f"shadow.{level}"]
        assert desc == tok["$description"]
        assert len(style["effects"]) == len(tok["$value"]) == 2
        for e, layer, kind in zip(style["effects"], tok["$value"], ("key","ambient"), strict=True):
            assert (e["type"], e["visible"], e["blendMode"]) == ("DROP_SHADOW", True, "NORMAL")
            assert set(e["boundVariables"]) == {"color", "offsetY", "radius"}
            assert e["offset"]["x"] == e["spread"] == 0
            assert layer["offsetX"] == layer["spread"] == "{primitive.space.0}"
            assert layer["color"] == ("{color.shadow.key}" if kind == "key" else f"{{color.shadow.ambient.{level}}}")
            assert layer["offsetY"] == f"{{primitive.shadow.{level}.{kind}.y}}"
            assert layer["blur"] == f"{{primitive.shadow.{level}.{kind}.blur}}"
            for figma_field, dtcg_field in [("color","color"),("offsetY","offsetY"),("radius","blur")]:
                assert layer[dtcg_field] == "{" + path_by_id[e["boundVariables"][figma_field]] + "}"
assert dtcg["primitives"]["primitive.font.family.sans"]["$extensions"]["io.iodis.fallback"] == ["system-ui", "sans-serif"]
assert dtcg["primitives"]["primitive.font.family.mono"]["$extensions"]["io.iodis.fallback"] == ["monospace"]
assert dtcg["surface.page"]["context.link.inline-weight"]["$value"] == "{font.weight.regular}"
assert re.search(r':root, \[data-surface="page"\]\s*\{[^}]*--io-context-link-inline-weight:\s*initial;', css)
print("Independent artifacts: exact 205-name set across CSS and registry; 202 variable WEB names plus three ADR-0011 shadows.")
print("All ordered shadow binding fields, unbound zeros, suffixes, ADR-0020 fallbacks and the PAGE initial declaration agree.")

def normalized_live(r):
    r = deepcopy(r)
    r["values"] = {m: {"alias":v["id"]} if isinstance(v, dict) and v.get("type") == "VARIABLE_ALIAS" else v
                   for m,v in r["values"].items()}
    return r

beta = read(out / "live-beta.json")
legacy = read(out / "live-legacy.json")
assert beta["fileKey"] == beta_key and legacy["fileKey"] == legacy_key
for r in beta["variables"]:
    assert normalized_live(r) == by_id[r["id"]]
for c in beta["collections"]:
    assert {k:v for k,v in c.items() if k != "count"} == {k:v for k,v in cols[c["id"]].items() if k != "variableIds"}
    assert c["count"] == len(cols[c["id"]]["variableIds"])
for s in beta["effects"]:
    frozen = styles[s["name"]]
    for k in ("id","key","name","description","remote"):
        assert s[k] == frozen[k]
    style_level_ids = {a["id"] for a in s["styleBindings"]["effects"]}
    layer_ids = set()
    for live, saved in zip(s["effects"], frozen["effects"], strict=True):
        bindings = {k:v["id"] for k,v in live["boundVariables"].items()}
        layer_ids.update(bindings.values())
        assert bindings == saved["boundVariables"]
        assert all(live[k] == saved[k] for k in saved if k != "boundVariables")
        assert live["showShadowBehindNode"] is False
    assert layer_ids == style_level_ids
screen = {row[0]:row[1:] for row in payload("legacy/screen.json")["records"]}
for r in legacy["variables"]:
    nr = normalized_live(r)
    k = nr.pop("key")
    assert [digest(nr)[:16], sha256(k.encode()).hexdigest()[:16]] == screen[nr["id"]]
    assert nr == {n:v for n,v in by_id[nr["id"]].items() if n != "key"} and k != by_id[nr["id"]]["key"]
print("Live evidence: seven Beta records across all six collections, six collection descriptors and three complete sampled",
      "effect styles match; seven Legacy bodies and key hashes match the screen, with different live keys from Beta.")

spec = importlib.util.spec_from_file_location("audit022_compare", evidence / "compare.py")
compare = importlib.util.module_from_spec(spec)
spec.loader.exec_module(compare)
files = compare.resolver.load_inputs(compare.TOKENS)
exp = compare.resolver.expectations(compare.TOKENS)
rules, props = compare.load_artifacts()
fg, baseline = compare.run_all(records, graph, files, exp, rules, props)

def probe(name, *, records=records, graph=graph, rules=rules, props=props):
    _, observed = compare.run_all(records, graph, files, exp, rules, props)
    new = [f for f in observed.items if
           (f["check"], f["class"], f["subject"], json.dumps(f["detail"], sort_keys=True)) not in baseline.keys()]
    actionable = Counter((f["check"], f["class"]) for f in new if f["class"] in
                         {"genuine discrepancy", "missing mapping", "unresolved"})
    print(name, dict(actionable))
    return actionable

wrong_owner = dict(props, **{"--io-shadow-raised": "surface"})
assert not probe("Shadow registry owner changed from color to surface:", props=wrong_owner)
unbound = deepcopy(graph)
raised = next(s for s in unbound["effectStyles"] if s["name"] == "Elevation/Raised")
del raised["effects"][0]["boundVariables"]["offsetY"]
assert not probe("ADR-0011 required raised key-layer y binding removed, literal retained:", graph=unbound)
no_suffix = deepcopy(graph)
raised = next(s for s in no_suffix["effectStyles"] if s["name"] == "Elevation/Raised")
raised["description"] = raised["description"].split(" Code: ")[0]
assert probe("Raised suffix removed, style and CSS values untouched:", graph=no_suffix) == {
    ("web-reverse", "missing mapping"): 1, ("effects", "genuine discrepancy"): 2}
changed_default = deepcopy(graph)
sem = next(c for c in changed_default["collections"] if c["name"] == "Semantic")
sem["defaultModeId"] = sem["modes"][1]["modeId"]
assert not probe("Semantic default changed from Light to Dark:", graph=changed_default)
wrong_width_shadow = compare.cascade.parse_stylesheet(css + '''
@media (width >= 40em) {
  :root[data-brand="iodis"][data-mode="light"] { --io-shadow-raised: 0px 0px 0px 0px #000000; }
}
''')
env = {"width":640, "font":16, "system":"light"}
root_el = {"root":True, "attrs":{"data-brand":"iodis","data-mode":"light","data-density":"default"}}
assert compare.cascade.cascade(rules, root_el, env)["--io-shadow-raised"] != compare.cascade.cascade(
    wrong_width_shadow, root_el, env)["--io-shadow-raised"]
assert not probe("Shadow CSS override at sm and wider:", rules=wrong_width_shadow)

radius = next(r for r in records if r["name"] == "radius/inline")
ctx = {c["id"]:c["defaultModeId"] for c in cols.values()}
_, literal = resolve(radius["id"], ctx)
print("Committed detached control uses 4; original terminal is", literal)
same_value = deepcopy(records)
next(r for r in same_value if r["id"] == radius["id"])["values"]["53:0"] = literal
assert probe("Density alias replaced with its actual original terminal literal:", records=same_value) == {
    ("records", "genuine discrepancy"): 1}
for side in ("Primitives", "Brand"):
    rr = [r for r in records if cols[r["collection"]]["name"] == side]
    print(side, "scoped records:", sum(bool(r["scopes"]) for r in rr),
          "variable hidden flags:", dict(Counter(r["hidden"] for r in rr)),
          "collection hidden:", next(c["hidden"] for c in cols.values() if c["name"] == side))

with tempfile.TemporaryDirectory(dir=out) as folder:
    scratch = Path(folder)
    for src in (evidence / "figma").glob("*/*.json"):
        if src.name == "plan.json":
            continue
        dest = scratch / src.relative_to(evidence)
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(src.read_bytes())
    original = compare.verify_integrity.HERE
    compare.verify_integrity.HERE = scratch
    try:
        log = io.StringIO()
        with contextlib.redirect_stdout(log):
            assert compare.verify_integrity.main() == 0
        assert "8 payloads checked; problems: 0" in log.getvalue()
    finally:
        compare.verify_integrity.HERE = original
print("Both plans absent from a scratch copy: committed integrity verifier exits 0 on eight payloads.")
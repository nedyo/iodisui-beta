"""Write the Audit 007 reduced acceptance fixture from the pinned legacy DTCG snapshot. Not candidate code.

The slice keeps the public tokens the fixture checks, every Brand and Primitive token they reference (transitively),
the `io.iodis.fallback` metadata, both modes, both densities, all six viewport files and the two inline Link roles
(`context.link.default`, `context.link.inline-weight`) in all five surface files. It adds the test-only brand
`synthetic`, whose Link accent slots point at the gray ramp step of the same mode. Values, aliases and `$type` are copied
unchanged; `$description` and `io.iodis.pairs` are dropped. Inputs are read from the pinned Git objects (pinned.py).

Usage:
  python -I experiments/002-token-compiler/scripts/extract-fixture.py <legacy-repo-root> [--check]
Writes fixture/tokens/*.json and fixture/provenance.json. With --check, writes nothing and exits 1 if they differ.
"""
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.dont_write_bytecode = True  # no __pycache__ next to the scripts
sys.path.insert(0, HERE)
from pinned import LEGACY_REV, flatten, read_pinned  # noqa: E402

EXP = os.path.dirname(HERE)
OUT = os.path.join(EXP, "fixture", "tokens")
MODES, DENSITIES = ("light", "dark"), ("default", "compact")
VIEWPORTS = ("base", "sm", "md", "lg", "xl", "2xl")
SURFACES = ("page", "info", "success", "warning", "danger")
STATUSES = SURFACES[1:]

SEMANTIC = ["color.text.link.default", *[f"color.status.{s}.text" for s in STATUSES],
            "color.shadow.key", "color.shadow.ambient.raised", "shadow.raised"]
DENSITY = ["space.gap.sm", "size.target.min", "font.letter-spacing.default", "font.family.text",
           "font.weight.regular", "font.weight.semibold"]
SURFACE = ["context.link.default", "context.link.inline-weight"]
REF = re.compile(r"\{([^{}]+)\}")


def refs(value):
    if isinstance(value, str):
        return REF.findall(value)
    if isinstance(value, list):
        return [r for v in value for r in refs(v)]
    if isinstance(value, dict):
        return [r for v in value.values() for r in refs(v)]
    return []


def slim(token):
    out = {"$type": token["$type"], "$value": token["$value"]}
    fb = token.get("$extensions", {}).get("io.iodis.fallback")
    if fb is not None:
        out["$extensions"] = {"io.iodis.fallback": fb}
    return out


def nest(flat):
    tree = {}
    for path, token in flat.items():
        node = tree
        for part in path.split(".")[:-1]:
            node = node.setdefault(part, {})
        node[path.split(".")[-1]] = token
    return tree


def main():
    argv = sys.argv[1:]
    check = "--check" in argv
    argv = [a for a in argv if a != "--check"]
    if len(argv) != 1:
        sys.exit(__doc__)
    names = (["primitives.json", "brand.iodis.json"] + [f"semantic.{m}.json" for m in MODES]
             + [f"density.{d}.json" for d in DENSITIES] + [f"viewport.{v}.json" for v in VIEWPORTS]
             + [f"surface.{s}.json" for s in SURFACES])
    blobs, content = read_pinned(os.path.abspath(argv[0]), [f"tokens/{n}" for n in names])
    src = {n: flatten(json.loads(content[f"tokens/{n}"].decode("utf-8"))) for n in names}
    errors = []

    def pick(name, paths):
        missing = [p for p in paths if p not in src[name]]
        errors.extend(f"{name}: {p} not in the pinned snapshot" for p in missing)
        return {p: slim(src[name][p]) for p in paths if p in src[name]}

    files = {}
    for m in MODES:
        files[f"semantic.{m}.json"] = pick(f"semantic.{m}.json", SEMANTIC)
    for d in DENSITIES:
        files[f"density.{d}.json"] = pick(f"density.{d}.json", DENSITY)
    for v in VIEWPORTS:
        files[f"viewport.{v}.json"] = pick(f"viewport.{v}.json", list(src[f"viewport.{v}.json"]))
    for s in SURFACES:
        files[f"surface.{s}.json"] = pick(f"surface.{s}.json", SURFACE)
        for p, t in files[f"surface.{s}.json"].items():  # surface targets must already be in the slice
            for r in refs(t["$value"]):
                if r not in SEMANTIC + DENSITY:
                    errors.append(f"surface.{s}: {p} aliases {r}, outside the fixture slice")

    brand_paths = sorted({r for n in files for t in files[n].values() for r in refs(t["$value"]) if r.startswith("brand.")})
    files["brand.iodis.json"] = pick("brand.iodis.json", brand_paths)
    synthetic = {}
    for p in brand_paths:  # brand.accent.<mode>.<step> -> primitive.color.gray.<mode>.<step>
        m = re.fullmatch(r"brand\.accent\.(light|dark)\.(\d+)", p)
        if not m:
            errors.append(f"synthetic brand: no rule for {p}")
            continue
        synthetic[p] = {"$type": "color", "$value": f"{{primitive.color.gray.{m.group(1)}.{m.group(2)}}}"}
    files["brand.synthetic.json"] = synthetic

    prims, todo = {}, [r for n in files for t in files[n].values() for r in refs(t["$value"]) if r.startswith("primitive.")]
    while todo:
        p = todo.pop()
        if p in prims:
            continue
        if p not in src["primitives.json"]:
            errors.append(f"primitive {p} not in the pinned snapshot")
            continue
        prims[p] = slim(src["primitives.json"][p])
        todo.extend(refs(prims[p]["$value"]))
    files["primitives.json"] = {p: prims[p] for p in src["primitives.json"] if p in prims}  # pinned order
    if errors:
        sys.exit("FAIL\n" + "\n".join(errors))

    rendered = {n: json.dumps(nest(files[n]), indent=2, ensure_ascii=False) + "\n" for n in sorted(files)}
    rendered_prov = json.dumps({
        "legacy_revision": LEGACY_REV,
        "legacy_blobs": blobs,
        "test_only": {"brand.synthetic.json": "Audit 007 test-only brand: Link accent slots -> primitive gray ramp, same mode and step"},
        "dropped": ["$description", "$extensions.io.iodis.pairs"],
        "counts": {n: len(files[n]) for n in sorted(files)},
    }, indent=2) + "\n"
    outputs = {os.path.join(OUT, n): s for n, s in rendered.items()}
    outputs[os.path.join(EXP, "fixture", "provenance.json")] = rendered_prov
    if check:
        stale = [p for p, s in outputs.items() if not os.path.exists(p) or open(p, encoding="utf-8", newline="").read() != s]
        extra = sorted(set(os.listdir(OUT)) - set(rendered)) if os.path.isdir(OUT) else []
        if stale or extra:
            sys.exit("FAIL\n" + "\n".join([f"differs: {os.path.relpath(p, EXP)}" for p in stale] + [f"extra: {e}" for e in extra]))
        print(f"OK: fixture matches the pinned snapshot at {LEGACY_REV} ({len(rendered)} token files)")
        return
    os.makedirs(OUT, exist_ok=True)
    for p, s in outputs.items():
        with open(p, "w", encoding="utf-8", newline="\n") as f:
            f.write(s)
    print(f"Wrote {len(rendered)} token files from {LEGACY_REV}: " + ", ".join(f"{n} {len(files[n])}" for n in sorted(files)))


if __name__ == "__main__":
    main()

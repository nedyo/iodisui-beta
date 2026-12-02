"""Independent expected results for the Audit 007 reduced fixture. Not candidate code; never reads candidate output.

Resolves the fixture's public tokens from the FULL pinned legacy snapshot (pinned Git objects, not fixture/tokens), with
its own alias resolver and its own CSS value rules written from the legacy ADRs:
  ADR-0006/0011: colours fully resolved; opaque -> #RRGGBB, translucent -> rgba(r, g, b, alpha as pinned);
  ADR-0009: space and size in rem (px / 16), except size/target/min in px;
  ADR-0020: letter spacing unitless, weights unitless, family = quoted family + io.iodis.fallback items;
  ADR-0013: viewport intervals in em, grid columns unitless, gutter and margin in rem;
  ADR-0011: shadow geometry in px (the ADR recipe is px; no other unit rule exists, Audit 006 gap 6);
  ADR-0038/0041: surface roles are one var() to the aliased Semantic or Density property; PAGE inline weight `initial`.
Owners follow ADR-0013 (colour, viewport, density, base, in that order) plus the ADR-0038 surface owner.
The test-only `synthetic` brand is defined here independently: brand accent slots -> gray ramp, same mode and step.

Usage:
  python -I experiments/002-token-compiler/scripts/expected.py <legacy-repo-root> [--check]
Writes expected/expected.json. With --check, writes nothing and exits 1 if it differs.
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
OUT = os.path.join(EXP, "expected", "expected.json")
BRANDS, MODES, DENSITIES = ("iodis", "synthetic"), ("light", "dark"), ("default", "compact")
INTERVALS = {"base": "(width < 40em)", "sm": "(40em <= width < 48em)", "md": "(48em <= width < 64em)",
             "lg": "(64em <= width < 80em)", "xl": "(80em <= width < 96em)", "2xl": "(width >= 96em)"}  # ADR-0013
ALIASES = {r: f"(width >= {lo})" for r, lo in (("sm", "40em"), ("md", "48em"), ("lg", "64em"), ("xl", "80em"), ("2xl", "96em"))}
SURFACES = ("page", "info", "success", "warning", "danger")
# The fixture's public tokens (Audit 007): chosen here, not read from fixture/tokens.
SEMANTIC = ["color.text.link.default", "color.status.info.text", "color.status.success.text", "color.status.warning.text",
            "color.status.danger.text", "color.shadow.key", "color.shadow.ambient.raised", "shadow.raised"]
DENSITY = ["space.gap.sm", "size.target.min", "font.letter-spacing.default", "font.family.text",
           "font.weight.regular", "font.weight.semibold"]
VIEWPORT = ["grid.columns", "grid.gutter", "grid.margin"]
SURFACE = ["context.link.default", "context.link.inline-weight"]
REF = re.compile(r"^\{([^{}]+)\}$")


def name(path):
    return "--io-" + path.replace(".", "-")


def num(x):
    return f"{round(x, 4):g}"


class Resolver:
    def __init__(self, tokens):
        self.t = tokens

    def token(self, path, seen=()):
        if path in seen:
            raise SystemExit(f"FAIL\ncycle {' -> '.join(seen + (path,))}")
        tok = self.t.get(path)
        if tok is None:
            raise SystemExit(f"FAIL\nmissing {path}")
        m = REF.match(tok["$value"]) if isinstance(tok["$value"], str) else None
        return self.token(m.group(1), seen + (path,)) if m else tok

    def css(self, path):
        tok = self.token(path)
        typ, v = tok["$type"], tok["$value"]
        if typ == "shadow":
            return ", ".join(self.layer(layer) for layer in v)
        return self.literal(path, tok)

    def layer(self, layer):
        px = lambda field: num(self.token(REF.match(layer[field]).group(1))["$value"]["value"]) + "px"
        color = self.literal(None, self.token(REF.match(layer["color"]).group(1)))
        return f"{px('offsetX')} {px('offsetY')} {px('blur')} {px('spread')} {color}"

    def literal(self, path, tok):
        typ, v = tok["$type"], tok["$value"]
        if typ == "color":
            if "alpha" not in v:
                return v["hex"].upper()
            r, g, b = (int(v["hex"][i:i + 2], 16) for i in (1, 3, 5))
            return f"rgba({r}, {g}, {b}, {num(v['alpha'])})"
        if typ == "dimension":
            assert v["unit"] == "px", (path, v)
            if path == "size.target.min":
                return num(v["value"]) + "px"
            if path == "font.letter-spacing.default":
                return num(v["value"])
            return num(v["value"] / 16) + "rem"
        if typ == "fontFamily":
            return ", ".join([f'"{v}"'] + tok["$extensions"]["io.iodis.fallback"])
        if typ in ("fontWeight", "number"):
            return num(v)
        raise SystemExit(f"FAIL\nno rule for {path} ({typ})")


def main():
    argv = sys.argv[1:]
    check = "--check" in argv
    argv = [a for a in argv if a != "--check"]
    if len(argv) != 1:
        sys.exit(__doc__)
    names = (["primitives.json", "brand.iodis.json"] + [f"semantic.{m}.json" for m in MODES]
             + [f"density.{d}.json" for d in DENSITIES] + [f"viewport.{v}.json" for v in INTERVALS]
             + [f"surface.{s}.json" for s in SURFACES])
    blobs, content = read_pinned(os.path.abspath(argv[0]), [f"tokens/{n}" for n in names])
    src = {n: flatten(json.loads(content[f"tokens/{n}"].decode("utf-8"))) for n in names}
    synthetic = {f"brand.accent.{m}.{step}": {"$type": "color", "$value": f"{{primitive.color.gray.{m}.{step}}}"}
                 for m in MODES for step in range(1, 13)}

    states = {}
    for b in BRANDS:
        brand = src["brand.iodis.json"] if b == "iodis" else {**src["brand.iodis.json"], **synthetic}
        for m in MODES:
            for d in DENSITIES:
                r = Resolver({**src["primitives.json"], **brand, **src[f"semantic.{m}.json"], **src[f"density.{d}.json"]})
                states[f"{b}/{m}/{d}"] = {name(p): r.css(p) for p in SEMANTIC + DENSITY}
    viewport = {v: {name(p): Resolver({**src["primitives.json"], **src[f"viewport.{v}.json"]}).css(p) for p in VIEWPORT}
                for v in INTERVALS}

    owners = {}
    for p in SEMANTIC + DENSITY:
        typ = src["semantic.light.json"].get(p, src["density.default.json"].get(p))["$type"]
        vals = {s[name(p)] for s in states.values()}
        dens = {d: {states[f"{b}/{m}/{d}"][name(p)] for b in BRANDS for m in MODES} for d in DENSITIES}
        if typ in ("color", "shadow"):
            owners[name(p)] = "color"
        elif dens["default"] != dens["compact"]:
            owners[name(p)] = "density"
        else:
            owners[name(p)] = "base"
        if owners[name(p)] == "base" and len(vals) != 1:
            raise SystemExit(f"FAIL\n{p}: base value varies")
    owners.update({name(p): "viewport" for p in VIEWPORT})
    owners.update({name(p): "surface" for p in SURFACE})

    surface, surface_resolved = {}, {}
    for s in SURFACES:
        surface[s] = {}
        for p in SURFACE:
            target = REF.match(src[f"surface.{s}.json"][p]["$value"]).group(1)
            initial = s == "page" and p == "context.link.inline-weight"  # ADR-0041
            surface[s][name(p)] = {"declared": "initial" if initial else f"var({name(target)})", "alias": name(target)}
    for key, vals in states.items():
        surface_resolved[key] = {s: {n: (None if e["declared"] == "initial" else vals[e["alias"]])
                                     for n, e in surface[s].items()} for s in SURFACES}

    doc = {
        "legacy_revision": LEGACY_REV,
        "legacy_blobs": blobs,
        "default_brand": "iodis",
        "brands": list(BRANDS),
        "owners": dict(sorted(owners.items())),
        "states": states,
        "viewport": viewport,
        "intervals": INTERVALS,
        "media_aliases": {f"--io-breakpoint-{r}": q for r, q in ALIASES.items()},
        "surface": surface,
        "surface_resolved": surface_resolved,
    }
    text = json.dumps(doc, indent=2, ensure_ascii=False) + "\n"
    if check:
        if not os.path.exists(OUT) or open(OUT, encoding="utf-8", newline="").read() != text:
            sys.exit("FAIL\nexpected/expected.json differs from the pinned snapshot")
        print(f"OK: expected/expected.json matches the pinned snapshot at {LEGACY_REV}")
        return
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)
    print(f"Wrote expected/expected.json: {len(owners)} public properties, {len(states)} theme states, {len(viewport)} viewport ranges")


if __name__ == "__main__":
    main()

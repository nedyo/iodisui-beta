"""Independent expected values for the generated token artifacts (Phase 2D).

Written from the canonical DTCG inputs in tokens/ and the pinned legacy ADRs (8ec83455) only. It never reads compiler
code, compiler configuration or compiler output, and shares no code with the JavaScript compiler. Every contract below is
restated here from the ADR it cites, so a wrong compiler rule and a wrong expectation have to be written twice to agree.

Contracts restated (legacy ADR numbers):
  0006  Primitives and Brand are private: no --io- property. Owners base, color, density; a value containing a colour is
        color-owned (composites too). Default brand iodis: a missing or unknown data-brand resolves to it. A missing or
        invalid data-mode follows prefers-color-scheme. data-density other than "compact" is default.
  0013  Fourth owner viewport. Owner order after resolution: colour -> color; Viewport -> viewport; Default != Compact ->
        density; else base. Exclusive intervals in em; @custom-media lower bounds; breakpoint/min, grid/offset not
        exported. A Viewport token never resolves to a colour.
  0038  Fifth owner surface: five rules, each role one var() to the aliased Semantic or Density property.
  0041  context/link/inline-weight is the literal `initial` on page only.
  0009  space and size in rem (px / 16), except size/target/min in px.
  0010  radius in rem, radius/full 9999px; stroke/* in px.
  0011  shadows fully resolved, two layers, px geometry; alpha colours as pinned.
  0012  durations in ms, easings as cubic-bezier().
  0020  font sizes and line heights in rem, weights unitless, letter spacing unitless 0, family = quoted family name
        followed by the primitive's io.iodis.fallback items, joined with ", ".
  0024  input forms: colour {hex "#RRGGBB", alpha only when < 1}, dimension {value, unit "px"}, duration {value, "ms"}.
  0031  Spinner tokens (reported as a source gap when absent, never invented).
"""
import json
import os
import re

# --- Contracts (restated from the ADRs above) -------------------------------------------------------------------
BRANDS = ("iodis",)  # brand.<b>.json present in the inputs; iodis is the default brand (ADR-0006)
DEFAULT_BRAND = "iodis"
MODES = ("light", "dark")  # ADR-0001, ADR-0006
DENSITIES = ("default", "compact")  # ADR-0003, ADR-0009
SURFACES = ("page", "info", "success", "warning", "danger")  # ADR-0038
# ADR-0013 literal table: range -> (lower em or None, upper em or None); @custom-media alias for every range but base.
VIEWPORT_TABLE = (("base", None, 40), ("sm", 40, 48), ("md", 48, 64), ("lg", 64, 80), ("xl", 80, 96), ("2xl", 96, None))
BREAKPOINT_PX = {"sm": 640, "md": 768, "lg": 1024, "xl": 1280, "2xl": 1536}  # ADR-0013 table, px at 16px = 1em
NOT_EXPORTED = ("breakpoint.min", "grid.offset")  # ADR-0013
PRIVATE_NAMESPACES = ("primitive.", "brand.")  # ADR-0006, ADR-0016
PAGE_INITIAL_ROLE = "context.link.inline-weight"  # ADR-0041
SPINNER_PATHS = ("primitive.duration.1000", "primitive.easing.linear", "motion.duration.spin", "motion.easing.linear")

INPUT_FILES = (["primitives.json"] + [f"brand.{b}.json" for b in BRANDS] + [f"semantic.{m}.json" for m in MODES]
               + [f"density.{d}.json" for d in DENSITIES] + [f"viewport.{v[0]}.json" for v in VIEWPORT_TABLE]
               + [f"surface.{s}.json" for s in SURFACES])
REF = re.compile(r"^\{([^{}]+)\}$")


class ResolveError(Exception):
    pass


def css_name(path):
    """ADR-0005, ADR-0016: --io- followed by the path segments joined with '-'."""
    return "--io-" + path.replace(".", "-")


def fmt(x):
    """Shortest decimal form, at most four decimals (the input precision of ADR-0024)."""
    text = f"{round(x, 4):.4f}".rstrip("0").rstrip(".")
    return "0" if text in ("", "-0") else text


def dimension_unit(path):
    if path == "size.target.min":
        return "px"  # ADR-0009 (WCAG 2.5.8 measures CSS px)
    if path == "radius.full" or path.startswith("stroke."):
        return "px"  # ADR-0010
    if path == "font.letter-spacing.default":
        return ""  # ADR-0020: unitless 0
    return "rem"  # ADR-0009, ADR-0010, ADR-0013, ADR-0020, ADR-0012 distances


# --- Input reading ----------------------------------------------------------------------------------------------
def flatten(tree, prefix=()):
    """DTCG groups to {dotted path: token}. A token is an object with $value; keys starting with $ are not groups."""
    out = {}
    for key, node in tree.items():
        if key.startswith("$"):
            continue
        if not isinstance(node, dict):
            raise ResolveError(f"{'.'.join(prefix + (key,))}: not a group or token")
        path = prefix + (key,)
        if "$value" in node:
            if "$type" not in node:
                raise ResolveError(f"{'.'.join(path)}: no $type")
            out[".".join(path)] = node
        else:
            out.update(flatten(node, path))
    return out


def load_inputs(tokens_dir):
    present = sorted(f for f in os.listdir(tokens_dir) if f.endswith(".json") and f != "provenance.json")
    if present != sorted(INPUT_FILES):
        raise ResolveError(f"inputs differ from the 17 contract files: extra {sorted(set(present) - set(INPUT_FILES))}, "
                           f"missing {sorted(set(INPUT_FILES) - set(present))}")
    files = {}
    for name in INPUT_FILES:
        with open(os.path.join(tokens_dir, name), encoding="utf-8") as f:
            files[name[:-5]] = flatten(json.load(f))
    return files


# --- Resolution -------------------------------------------------------------------------------------------------
class Scope:
    """One build context: a set of collections merged without overlap, resolved by its own alias walk."""

    def __init__(self, *collections):
        self.t = {}
        for coll in collections:
            for path, tok in coll.items():
                if path in self.t:
                    raise ResolveError(f"{path} is defined twice in one context")
                self.t[path] = tok

    def final(self, path, seen=()):
        """Follow aliases to the literal token; the type must stay the same along the chain."""
        if path in seen:
            raise ResolveError("alias cycle " + " -> ".join(seen + (path,)))
        tok = self.t.get(path)
        if tok is None:
            raise ResolveError(f"missing reference {path}" + (f" (from {seen[-1]})" if seen else ""))
        value = tok["$value"]
        m = REF.match(value) if isinstance(value, str) else None
        if not m:
            return tok
        target = self.final(m.group(1), seen + (path,))
        if target["$type"] != tok["$type"]:
            raise ResolveError(f"{path} ({tok['$type']}) aliases a {target['$type']}")
        return target

    def field(self, ref, typ, owner):
        m = REF.match(ref) if isinstance(ref, str) else None
        if not m:
            raise ResolveError(f"{owner}: shadow field {ref!r} is not a reference")
        tok = self.final(m.group(1), (owner,))
        if tok["$type"] != typ:
            raise ResolveError(f"{owner}: shadow field {ref} is a {tok['$type']}, expected {typ}")
        return tok

    def css(self, path):
        """Expected CSS value of a public token (ADR rules in the module docstring)."""
        tok = self.final(path)
        typ, v = tok["$type"], tok["$value"]
        if typ == "shadow":  # ADR-0011: layers in order, px geometry, resolved colour
            layers = []
            for layer in v:
                geom = []
                for key in ("offsetX", "offsetY", "blur", "spread"):
                    d = self.field(layer[key], "dimension", path)["$value"]
                    geom.append(fmt(px(d, path)) + "px")
                geom.append(colour(self.field(layer["color"], "color", path)["$value"], path))
                layers.append(" ".join(geom))
            return ", ".join(layers)
        if typ == "color":
            return colour(v, path)
        if typ == "dimension":
            unit, n = dimension_unit(path), px(v, path)
            return fmt(n / 16) + "rem" if unit == "rem" else fmt(n) + unit
        if typ == "duration":
            if v.get("unit") != "ms":
                raise ResolveError(f"{path}: duration unit {v.get('unit')!r}")
            return fmt(v["value"]) + "ms"
        if typ == "cubicBezier":
            if len(v) != 4:
                raise ResolveError(f"{path}: cubic bezier needs four numbers")
            return "cubic-bezier(" + ", ".join(fmt(n) for n in v) + ")"
        if typ == "fontFamily":
            fallback = (tok.get("$extensions") or {}).get("io.iodis.fallback")
            if not isinstance(v, str) or not isinstance(fallback, list) or not fallback:
                raise ResolveError(f"{path}: family needs a name and an io.iodis.fallback list (ADR-0020)")
            return ", ".join([f'"{v}"'] + fallback)
        if typ in ("fontWeight", "number"):
            return fmt(v)
        raise ResolveError(f"{path}: no CSS rule for $type {typ}")


def px(v, path):
    if not isinstance(v, dict) or v.get("unit") != "px":
        raise ResolveError(f"{path}: dimension input must be {{value, unit: px}} (ADR-0024)")
    return v["value"]


def colour(v, path):
    """ADR-0006/0011: opaque -> #rrggbb; translucent -> rgba(r, g, b, alpha as pinned)."""
    hexv = v.get("hex") if isinstance(v, dict) else None
    if not isinstance(hexv, str) or not re.fullmatch(r"#[0-9A-Fa-f]{6}", hexv):
        raise ResolveError(f"{path}: colour needs a 6-digit hex (ADR-0024)")
    if "alpha" not in v:
        return hexv.lower()
    alpha = v["alpha"]
    if not 0 <= alpha < 1:
        raise ResolveError(f"{path}: alpha {alpha} must be below 1 (ADR-0024)")
    r, g, b = (int(hexv[i:i + 2], 16) for i in (1, 3, 5))
    return f"rgba({r}, {g}, {b}, {fmt(alpha)})"


def contains_colour(scope, path):
    return scope.final(path)["$type"] in ("color", "shadow")


# --- Expectations -----------------------------------------------------------------------------------------------
def collection_paths(files, prefix, names):
    """Paths and types of one collection; every mode file must hold the same paths with the same $type."""
    shapes = {n: {p: t["$type"] for p, t in files[f"{prefix}.{n}"].items()} for n in names}
    first = shapes[names[0]]
    for n in names[1:]:
        if shapes[n] != first:
            diff = sorted(set(first.items()) ^ set(shapes[n].items()))
            raise ResolveError(f"{prefix}.{names[0]} and {prefix}.{n} differ in paths or types: {diff[:4]}")
    return sorted(first)


def expectations(tokens_dir):
    files = load_inputs(tokens_dir)
    prim = files["primitives"]
    gaps, notes = [], []

    for path in prim:
        if not path.startswith("primitive."):
            raise ResolveError(f"primitives.json: {path} is outside the primitive namespace (ADR-0016)")
    for b in BRANDS:
        for path in files[f"brand.{b}"]:
            if not path.startswith("brand."):
                raise ResolveError(f"brand.{b}.json: {path} is outside the brand namespace")

    semantic = collection_paths(files, "semantic", MODES)
    density = collection_paths(files, "density", DENSITIES)
    viewport_all = collection_paths(files, "viewport", [v[0] for v in VIEWPORT_TABLE])
    surface = collection_paths(files, "surface", SURFACES)
    viewport = [p for p in viewport_all if p not in NOT_EXPORTED]
    for p in NOT_EXPORTED:
        notes.append(f"{p}: {'present and excluded' if p in viewport_all else 'absent from the inputs'} (ADR-0013)")

    public = {}
    for coll, paths in (("semantic", semantic), ("density", density), ("viewport", viewport), ("surface", surface)):
        for p in paths:
            if p.startswith(PRIVATE_NAMESPACES):
                raise ResolveError(f"{coll}: private path {p} would become public")
            if p in public:
                raise ResolveError(f"{p} is defined in {public[p]} and {coll} (one owner, ADR-0013)")
            public[p] = coll
    names = {}
    for p in public:
        n = css_name(p)
        if n in names:
            raise ResolveError(f"{p} and {names[n]} both become {n}")
        names[n] = p

    # Theme states: brand x mode x density, resolved through Primitives -> Brand -> Semantic / Density.
    theme = {}
    for b in BRANDS:
        for m in MODES:
            for d in DENSITIES:
                scope = Scope(prim, files[f"brand.{b}"], files[f"semantic.{m}"], files[f"density.{d}"])
                theme[(b, m, d)] = {p: scope.css(p) for p in semantic + density}
                theme[(b, m, d)]["__scope__"] = scope

    owners = {}
    any_scope = theme[(DEFAULT_BRAND, MODES[0], DENSITIES[0])]["__scope__"]
    for p in semantic + density:
        by_density = {d: {theme[(b, m, d)][p] for b in BRANDS for m in MODES} for d in DENSITIES}
        values = set().union(*by_density.values())
        if contains_colour(any_scope, p):
            owners[p] = "color"  # ADR-0006/0013: a value containing a colour
        elif len({frozenset(v) for v in by_density.values()}) > 1:
            if any(len(v) > 1 for v in by_density.values()):
                raise ResolveError(f"{p} varies by density and by brand or mode (ADR-0006: split the property)")
            owners[p] = "density"
        elif len(values) > 1:
            raise ResolveError(f"{p} varies by brand or mode without a colour (no owner, ADR-0006)")
        else:
            owners[p] = "base"
        for state, vals in theme.items():
            if contains_colour(vals["__scope__"], p) != (owners[p] == "color"):
                raise ResolveError(f"{p} contains a colour in some states only")

    ranges = {}
    for v, lo, hi in VIEWPORT_TABLE:
        scope = Scope(prim, files[f"viewport.{v}"])
        for p in viewport:
            if contains_colour(scope, p):
                raise ResolveError(f"{p} resolves to a colour in viewport.{v} (ADR-0013)")
            m = REF.match(files[f"viewport.{v}"][p]["$value"]) if isinstance(files[f"viewport.{v}"][p]["$value"], str) else None
            if not m or not m.group(1).startswith("primitive."):
                raise ResolveError(f"viewport.{v}: {p} must alias a Primitive (ADR-0013)")
        ranges[v] = {p: scope.css(p) for p in viewport}
    for p in viewport:
        owners[p] = "viewport"

    surfaces = {}
    for s in SURFACES:
        surfaces[s] = {}
        for p in surface:
            raw = files[f"surface.{s}"][p]["$value"]
            m = REF.match(raw) if isinstance(raw, str) else None
            if not m:
                raise ResolveError(f"surface.{s}: {p} must be an alias (ADR-0038)")
            target = m.group(1)
            if public.get(target) not in ("semantic", "density"):
                raise ResolveError(f"surface.{s}: {p} aliases {target}, not an emitted Semantic or Density token")
            if owners[target] not in ("color", "density", "base"):
                raise ResolveError(f"surface.{s}: {p} aliases {target} owned by {owners[target]}")
            if files[f"surface.{s}"][p]["$type"] != any_scope.final(target)["$type"]:
                raise ResolveError(f"surface.{s}: {p} type differs from {target}")
            initial = s == "page" and p == PAGE_INITIAL_ROLE  # ADR-0041
            surfaces[s][p] = {"target": target, "declared": "initial" if initial else f"var({css_name(target)})"}
    owners.update({p: "surface" for p in surface})

    alias_media = {}
    for v, lo, hi in VIEWPORT_TABLE:
        if lo is None:
            continue
        bp = prim.get(f"primitive.breakpoint.{BREAKPOINT_PX[v]}")
        if bp is None or px(bp["$value"], f"primitive.breakpoint.{BREAKPOINT_PX[v]}") != lo * 16:
            raise ResolveError(f"primitive.breakpoint.{BREAKPOINT_PX[v]} does not equal the ADR-0013 {v} bound {lo}em")
        alias_media[f"--io-breakpoint-{v}"] = f"(width >= {fmt(lo)}em)"

    all_paths = set(prim) | {p for b in BRANDS for p in files[f"brand.{b}"]} | set(semantic) | set(density)
    for p in SPINNER_PATHS:
        if p not in all_paths:
            gaps.append(f"{p} is absent (ADR-0031 Spinner); reported, not invented")

    for vals in theme.values():
        del vals["__scope__"]
    private = sorted(css_name(p) for p in all_paths | set(viewport_all) if p not in public)
    return {
        "owners": {css_name(p): o for p, o in sorted(owners.items())},
        "paths": {css_name(p): p for p in owners},
        "theme": {k: {css_name(p): v for p, v in vals.items()} for k, vals in theme.items()},
        "ranges": {k: {css_name(p): v for p, v in vals.items()} for k, vals in ranges.items()},
        "surfaces": {s: {css_name(p): {"target": css_name(e["target"]), "declared": e["declared"]}
                         for p, e in roles.items()} for s, roles in surfaces.items()},
        "custom_media": alias_media,
        "private_names": private,
        "gaps": gaps,
        "notes": notes,
    }


# --- Expected values in a document state (ADR-0006, ADR-0013, ADR-0038) -----------------------------------------
def effective(state):
    """Map an <html> attribute state to (brand, mode, density). Missing or unknown values fall back per axis."""
    brand = state["brand"] if state["brand"] in BRANDS else DEFAULT_BRAND
    mode = state["mode"] if state["mode"] in MODES else state["system"]
    density = "compact" if state["density"] == "compact" else "default"
    return brand, mode, density


def viewport_range(width_px, root_font_px=16):
    em = width_px / root_font_px  # media query em is the initial font size
    for name, lo, hi in VIEWPORT_TABLE:
        if (lo is None or em >= lo) and (hi is None or em < hi):
            return name
    raise ResolveError(f"no ADR-0013 range for {width_px}px")


def nearest_surface(chain):
    """ADR-0038: the nearest ancestor-or-self data-surface with a known value; none -> page."""
    for value in reversed(chain):
        if value in SURFACES:
            return value
    return "page"

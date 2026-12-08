"""Phase 2D.2: export the independent expectations and test contexts for the browser regression harness.

Reuses resolver.py (expected names, owners, types and values) and the Phase 2D.1 context matrix in verify.py. Every
expected value, every attribute fallback (ADR-0006), every viewport range (ADR-0013) and every nearest surface
(ADR-0038) is decided here, in Python, so the JavaScript harness only looks values up and compares. Nothing here reads
compiler code or compiler output.

Contexts added for browsers, all resolved by the same resolver functions:
  widths       the ADR-0013 test widths at a 16px default font, and every range and boundary at a 32px default font
  edge states  further invalid attribute values (empty, wrong case) at the surface width
  author font  an author font-size on <html>, which media queries must ignore (they use the initial font size)

Phase 2D.3 reuses the same export for the PostCSS custom-media check (packages/tokens/media/), adding only the
resolver's five ADR-0013 alias queries (`custom_media`).

Usage: python -I packages/tokens/independent/export.py [--tokens <dir>] [--skip-provenance]
Prints one JSON document on stdout. Exits 1 when provenance or resolution fails.
"""
import json
import os
import sys

sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import resolver  # noqa: E402
import verify  # noqa: E402

# 16px: the 2D.1 (ADR-0013) widths. 32px: the same ranges and boundaries at twice the width, plus one point per range.
WIDTHS_16 = [w for w, f in verify.WIDTHS if f == 16]
WIDTHS_32 = [640, 1279, 1280, 1535, 1536, 2047, 2048, 2559, 2560, 3071, 3072, 3840]
EDGE_BRANDS = ("", "IODIS")
EDGE_MODES = ("", "DARK", "Light")
EDGE_DENSITIES = ("", "COMPACT")
MARKUP_STATE = {"brand": "iodis", "mode": "dark", "density": "compact"}  # page.html, read before any script runs
AUTHOR_FONT = {"font": 16, "author_root_px": 32, "widths": [639, 640, 1279, 1280]}


def types_of(tokens_dir, paths):
    files = resolver.load_inputs(tokens_dir)
    pick = ("semantic.light", "density.default", "viewport.base", "surface.page")
    out = {}
    for name, path in paths.items():
        found = [files[f][path]["$type"] for f in pick if path in files[f]]
        if len(found) != 1:
            raise resolver.ResolveError(f"{path}: expected in exactly one public collection")
        out[name] = found[0]
    return out


def key(state):
    return "/".join(resolver.effective(state))


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    args = sys.argv[1:]
    tokens_dir = verify.CANONICAL
    skip = False
    while args:
        a = args.pop(0)
        if a == "--tokens" and args:
            tokens_dir = os.path.abspath(args.pop(0))
        elif a == "--skip-provenance":
            skip = True
        else:
            sys.exit(__doc__)
    canonical = os.path.normcase(os.path.abspath(tokens_dir)) == os.path.normcase(verify.CANONICAL)
    if skip and canonical:
        sys.exit("FAIL --skip-provenance is refused for the canonical tokens/ directory")
    provenance = None
    if not skip:
        rep = verify.Report()
        ok, passed = verify.run_provenance(tokens_dir, rep)
        if not ok:
            print("FAIL provenance: " + json.dumps(rep.groups["provenance"]["examples"]), file=sys.stderr)
            return 1
        provenance = passed
    try:
        exp = resolver.expectations(tokens_dir)
        types = types_of(tokens_dir, exp["paths"])
    except resolver.ResolveError as e:
        print(f"FAIL resolver: {e}", file=sys.stderr)
        return 1

    states = []
    for s in verify.states():
        states.append(dict(s, key=key(s), edge=False))
    for system in verify.SYSTEMS:
        for b in verify.BRAND_VALUES + EDGE_BRANDS:
            for m in verify.MODE_VALUES + EDGE_MODES:
                for d in verify.DENSITY_VALUES + EDGE_DENSITIES:
                    s = {"brand": b, "mode": m, "system": system, "density": d}
                    if b in EDGE_BRANDS or m in EDGE_MODES or d in EDGE_DENSITIES:
                        states.append(dict(s, key=key(s), edge=True))
    widths = [{"width": w, "font": f, "range": resolver.viewport_range(w, f)}
              for f, ws in ((16, WIDTHS_16), (32, WIDTHS_32)) for w in ws]
    trees = [{"chain": t, "nearest": resolver.nearest_surface(t)} for t in [[]] + verify.SURFACE_TREES]
    author = dict(AUTHOR_FONT, ranges={str(w): resolver.viewport_range(w, AUTHOR_FONT["font"])
                                       for w in AUTHOR_FONT["widths"]})
    doc = {
        "source": "tooling/tokens/independent (resolver.py, verify.py contexts)",
        "provenance_checks": provenance,
        "owners": exp["owners"],
        "types": types,
        "theme": {"/".join(k): v for k, v in exp["theme"].items()},
        "ranges": exp["ranges"],
        "surfaces": exp["surfaces"],
        "default_key": "/".join((resolver.DEFAULT_BRAND, resolver.MODES[0], resolver.DENSITIES[0])),
        "states": states,
        "widths": widths,
        "surface_width": {"width": verify.SURFACE_WIDTH[0], "font": verify.SURFACE_WIDTH[1]},
        "trees": trees,
        "markup": dict(MARKUP_STATE, key=key(dict(MARKUP_STATE, system="light"))),
        "author_font": author,
        "viewport_table": [{"range": n, "lo_em": lo, "hi_em": hi} for n, lo, hi in resolver.VIEWPORT_TABLE],
        "custom_media": exp["custom_media"],  # Phase 2D.3: the five ADR-0013 alias queries
        "gaps": exp["gaps"],
    }
    print(json.dumps(doc, separators=(",", ":"), sort_keys=True))
    return 0


if __name__ == "__main__":
    sys.exit(main())

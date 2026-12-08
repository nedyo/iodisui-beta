"""Phase 2D: verify the generated token artifacts against independent expectations.

Expectations come from resolver.py (the 17 canonical DTCG inputs and the restated legacy ADR contracts). The artifacts
are read only to be compared, and evaluated with cascade.py, a strict CSS reader written for this check. Nothing here
imports, runs or reads compiler code.

Checks:
  provenance   offline verify-provenance.py on the inputs (before any input is read)
  inventory    properties.json: exactly the expected public names and owners
  private      no Primitive, Brand or Figma-only (ADR-0013) name in any artifact
  blocks       every rule holds exactly one owner's complete set; selector specificities (ADR-0006, ADR-0013,
               ADR-0038); fallback = iodis light; the six ADR-0013 intervals; five surface rules with their var() targets
               and the ADR-0041 page `initial`
  states       for every brand {iodis, missing, unknown} x mode {light, dark, missing, invalid} x system {light, dark}
               x density {compact, default, missing, invalid} at the ADR-0013 test widths (16px root, and 1279/1280 at
               32px): exactly one colour, density and viewport rule matches, and every computed value equals the
               expectation, with the rules in source order and reversed
  surfaces     the ADR-0038 test trees in every state, forward and reversed
  media        media.css holds exactly the five ADR-0013 @custom-media definitions; tokens.css holds none
Source gaps (ADR-0031 Spinner) are reported and do not fail the check.

Usage:
  python -I packages/tokens/independent/verify.py [--tokens <dir>] [--artifacts <dir>] [--report <file.json>]
                                                 [--skip-provenance]
--skip-provenance is accepted only with a --tokens directory other than the canonical tokens/ (test scratch copies).
Exits 0 when every check passes, 1 otherwise.
"""
import json
import os
import re
import subprocess
import sys

sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import cascade  # noqa: E402
import resolver  # noqa: E402

TOOLING = os.path.dirname(HERE)
ROOT = os.path.dirname(os.path.dirname(TOOLING))
CANONICAL = os.path.join(ROOT, "tokens")
ARTIFACTS = os.path.join(ROOT, "packages", "tokens", "generated")

BRAND_VALUES = ("iodis", None, "acme")  # explicit, missing, unknown
MODE_VALUES = ("light", "dark", None, "sepia")  # explicit, missing, invalid
SYSTEMS = ("light", "dark")
DENSITY_VALUES = ("compact", "default", None, "cozy")  # explicit, other, missing, invalid
WIDTHS = [(w, 16) for w in (320, 639, 640, 767, 768, 1023, 1024, 1279, 1280, 1535, 1536, 1920)] + [(1279, 32), (1280, 32)]
SURFACE_WIDTH = (1280, 16)
STATUSES = [s for s in resolver.SURFACES if s != "page"]
# ADR-0038 build-test trees (outermost first); "unknown" is a data-surface value outside the five.
SURFACE_TREES = ([[s] for s in resolver.SURFACES] + [[s, "page"] for s in STATUSES]
                 + [[a, "page", b] for a in STATUSES for b in STATUSES if a != b] + [[s, "unknown"] for s in STATUSES]
                 + [["unknown"], ["page", "unknown"]])
SPEC = {"fallback": (0, 1, 0), "color": (0, 3, 0), "density": (0, 2, 0), "surface": (0, 1, 0)}


class Report:
    def __init__(self):
        self.groups = {}

    def check(self, group, ok, detail=""):
        g = self.groups.setdefault(group, {"checks": 0, "failures": 0, "examples": []})
        g["checks"] += 1
        if not ok:
            g["failures"] += 1
            if len(g["examples"]) < 8:
                g["examples"].append(detail)
        return ok

    def fail(self, group, detail):
        return self.check(group, False, detail)

    @property
    def ok(self):
        return all(g["failures"] == 0 for g in self.groups.values())


def canonical(value):
    """Narrow serialization equivalence: hex case, quote style and whitespace. Units and numbers must match exactly."""
    if value is None:
        return None
    value = re.sub(r"#[0-9A-Fa-f]{6}\b", lambda m: m.group(0).lower(), value)
    value = re.sub(r"'([^'\"]*)'", r'"\1"', value)
    return " ".join(value.split())


def root_element(state):
    attrs = {k: v for k, v in (("data-brand", state["brand"]), ("data-mode", state["mode"]),
                               ("data-density", state["density"])) if v is not None}
    return {"root": True, "attrs": attrs}


def states():
    for b in BRAND_VALUES:
        for m in MODE_VALUES:
            for s in SYSTEMS:
                for d in DENSITY_VALUES:
                    yield {"brand": b, "mode": m, "system": s, "density": d}


def label(state, env=None):
    text = "/".join(f"{k}={v if v is not None else '-'}" for k, v in state.items())
    return text + (f" @{env['width']}px/{env['font']}px" if env else "")


def run_provenance(tokens_dir, rep):
    cmd = [sys.executable, "-I", os.path.join(TOOLING, "verify-provenance.py")]
    if os.path.normcase(os.path.abspath(tokens_dir)) != os.path.normcase(CANONICAL):
        cmd += ["--tokens", tokens_dir]
    proc = subprocess.run(cmd, capture_output=True, text=True)
    passed = proc.stdout.count("\nPASS ") + proc.stdout.startswith("PASS ")
    rep.check("provenance", proc.returncode == 0, (proc.stdout + proc.stderr).strip().splitlines()[-1:] or "failed")
    return proc.returncode == 0, passed


def classify(rules, exp, rep):
    """Give every rule its owner from its properties; check completeness and specificity."""
    owners = exp["owners"]
    sets = {}
    for name, owner in owners.items():
        sets.setdefault(owner, set()).add(name)
    kinds = {}
    for r in rules:
        props = [p for p, _ in r["decls"]]
        custom = [p for p in props if p.startswith("--")]
        others = [p for p in props if not p.startswith("--")]
        unknown = [p for p in custom if p not in owners]
        rep.check("blocks", not unknown, f"rule {r['selector']!r}: unexpected properties {unknown[:5]}")
        found = {owners[p] for p in custom if p in owners}
        if not rep.check("blocks", len(found) == 1, f"rule {r['selector']!r} ({r['media']}): owners {sorted(found)}"):
            continue
        owner = found.pop()
        rep.check("blocks", set(custom) == sets[owner],
                  f"rule {r['selector']!r} ({r['media']}): missing {sorted(sets[owner] - set(custom))[:5]}")
        rep.check("blocks", others == (["color-scheme"] if owner == "color" else []),
                  f"rule {r['selector']!r}: non-custom properties {others}")
        spec = sorted({cascade.specificity(c) for c in r["compiled"]})
        if owner == "color" and r["media"] is None and r["selector"] == ":root":
            kind = "fallback"
        else:
            kind = owner
        kinds[r["index"]] = kind
        if kind in SPEC:
            rep.check("blocks", spec == [SPEC[kind]], f"{kind} rule {r['selector']!r}: specificity {spec}")
        if kind in ("base", "viewport"):
            rep.check("blocks", r["selector"] == ":root", f"{kind} rule selector {r['selector']!r}")
        if kind == "viewport":
            rep.check("blocks", r["media"] is not None and cascade.parse_media(r["media"])[0] != "scheme",
                      f"viewport rule media {r['media']!r}")
        elif kind != "color":
            rep.check("blocks", r["media"] is None, f"{kind} rule inside @media {r['media']}")
    counts = {k: list(kinds.values()).count(k) for k in ("base", "fallback", "density", "viewport", "surface")}
    want = {"base": 1, "fallback": 1, "density": 2, "viewport": len(resolver.VIEWPORT_TABLE),
            "surface": len(resolver.SURFACES)}
    rep.check("blocks", counts == want, f"rule counts {counts}, expected {want}")
    return kinds


def check_static_rules(rules, kinds, exp, rep):
    theme_default = exp["theme"][(resolver.DEFAULT_BRAND, "light", "default")]
    for r in rules:
        kind = kinds.get(r["index"])
        decls = dict(r["decls"])
        if kind == "fallback":  # ADR-0006: plain :root fallback, iodis light
            rep.check("blocks", decls.get("color-scheme") == "light", "fallback color-scheme")
            for name, value in decls.items():
                if name.startswith("--"):
                    want = theme_default.get(name)
                    rep.check("blocks", canonical(value) == want, f"fallback {name}: {value} != {want}")
        if kind == "viewport":  # ADR-0013: literal intervals, each once
            kind_q, g = cascade.parse_media(r["media"])
            bounds = {"lt": (None, g[0]), "ge": (g[0], None), "range": g}.get(kind_q)
            rng = [n for n, lo, hi in resolver.VIEWPORT_TABLE
                   if (resolver.fmt(lo) if lo is not None else None, resolver.fmt(hi) if hi is not None else None)
                   == tuple(None if b is None else resolver.fmt(float(b)) for b in bounds)]
            if rep.check("blocks", len(rng) == 1, f"viewport media {r['media']!r} is not an ADR-0013 interval"):
                for name, value in decls.items():
                    want = exp["ranges"][rng[0]].get(name)
                    rep.check("blocks", canonical(value) == want, f"viewport {rng[0]} {name}: {value} != {want}")
        if kind == "surface":  # ADR-0038 / ADR-0041
            hits = [s for s in resolver.SURFACES
                    if cascade.match_list(r["compiled"], {"root": False, "attrs": {"data-surface": s}}) is not None]
            on_root = cascade.match_list(r["compiled"], {"root": True, "attrs": {}}) is not None
            if not rep.check("blocks", len(hits) == 1 and on_root == (hits[0] == "page"),
                             f"surface rule {r['selector']!r} matches {hits}, root {on_root}"):
                continue
            for name, value in decls.items():
                want = exp["surfaces"][hits[0]].get(name, {}).get("declared")
                rep.check("surface-rules", value == want, f"{hits[0]} {name}: {value} != {want}")
    viewport_media = sorted(r["media"] for r in rules if kinds.get(r["index"]) == "viewport")
    rep.check("blocks", len(set(viewport_media)) == len(viewport_media), "duplicate viewport interval")


def expected_root(exp, state, env):
    b, m, d = resolver.effective(state)
    values = dict(exp["theme"][(b, m, d)])
    values.update(exp["ranges"][resolver.viewport_range(env["width"], env["font"])])
    values["color-scheme"] = m
    return values


def check_states(rules, kinds, exp, rep):
    reversed_rules = list(reversed(rules))
    exclusive = ("color", "density", "viewport")
    for state in states():
        root = root_element(state)
        for width, font in WIDTHS:
            env = {"width": width, "font": font, "system": state["system"]}
            hits = cascade.matching(rules, root, env)
            for kind in exclusive:
                n = sum(1 for r, _ in hits if kinds.get(r["index"]) == kind)
                rep.check("exclusivity", n == 1, f"{label(state, env)}: {n} {kind} rules match")
            forward = cascade.cascade(rules, root, env)
            backward = cascade.cascade(reversed_rules, root, env)
            rep.check("order", forward == backward, f"{label(state, env)}: reversed rules change computed values")
            want = expected_root(exp, state, env)
            for name, value in want.items():
                got = canonical(forward.get(name))
                rep.check("values", got == value, f"{label(state, env)} {name}: {got} != {value}")
            if (width, font) == SURFACE_WIDTH:
                check_surfaces(rules, reversed_rules, exp, state, env, forward, backward, want, rep)


def check_surfaces(rules, reversed_rules, exp, state, env, forward, backward, root_want, rep):
    roles = exp["surfaces"]["page"]
    for tree in [[]] + SURFACE_TREES:
        parents = [forward, backward]
        for depth, value in enumerate(tree):
            el = {"root": False, "attrs": {"data-surface": value}}
            parents = [cascade.cascade(rules, el, env, parents[0]),
                       cascade.cascade(reversed_rules, el, env, parents[1])]
        rep.check("order", parents[0] == parents[1], f"{label(state)} {tree}: reversed rules change surface values")
        nearest = resolver.nearest_surface(tree)
        for name in roles:
            entry = exp["surfaces"][nearest][name]
            want = None if entry["declared"] == "initial" else root_want[entry["target"]]
            got = canonical(parents[0].get(name))
            rep.check("surfaces", got == want, f"{label(state)} {tree} {name}: {got} != {want}")


def check_media(media_text, tokens_text, exp, rep):
    body = cascade.strip_comments(media_text)
    found = {}
    for stmt in [s.strip() for s in body.split(";") if s.strip()]:
        m = re.fullmatch(r"@custom-media (--[a-z0-9-]+) (\(.+\))", " ".join(stmt.split()))
        if rep.check("media", m is not None, f"not a @custom-media definition: {stmt[:60]!r}"):
            rep.check("media", m.group(1) not in found, f"{m.group(1)} defined twice")
            found[m.group(1)] = m.group(2)
    rep.check("media", found == exp["custom_media"], f"definitions {found} != {exp['custom_media']}")
    rep.check("media", "@custom-media" not in tokens_text and "--io-breakpoint-" not in tokens_text,
              "tokens.css must not define or use @custom-media aliases (ADR-0013)")


def check_private(texts, exp, rep):
    for fname, text in texts.items():
        names = set(re.findall(r"--io-[a-z0-9-]+", text))
        leaked = sorted(names & set(exp["private_names"]))
        rep.check("private", not leaked, f"{fname}: private or Figma-only names {leaked[:5]}")
        for prefix in ("--io-primitive-", "--io-brand-"):
            rep.check("private", prefix not in text, f"{fname}: contains {prefix}")
        for path in resolver.NOT_EXPORTED:
            rep.check("private", resolver.css_name(path) not in text, f"{fname}: contains {resolver.css_name(path)}")


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    args = sys.argv[1:]
    opts, flags = {}, set()
    while args:
        a = args.pop(0)
        if a in ("--tokens", "--artifacts", "--report") and args:
            opts[a] = args.pop(0)
        elif a == "--skip-provenance":
            flags.add(a)
        else:
            sys.exit(__doc__)
    tokens_dir = os.path.abspath(opts.get("--tokens", CANONICAL))
    artifacts = os.path.abspath(opts.get("--artifacts", ARTIFACTS))
    canonical_inputs = os.path.normcase(tokens_dir) == os.path.normcase(CANONICAL)
    if "--skip-provenance" in flags and canonical_inputs:
        sys.exit("FAIL\n--skip-provenance is refused for the canonical tokens/ directory")

    rep = Report()
    summary = {"tokens": tokens_dir, "artifacts": artifacts}
    if "--skip-provenance" not in flags:
        ok, passed = run_provenance(tokens_dir, rep)
        summary["provenance_checks"] = passed
        if not ok:
            return finish(rep, summary, opts)
    try:
        exp = resolver.expectations(tokens_dir)
    except resolver.ResolveError as e:
        rep.fail("resolver", str(e))
        return finish(rep, summary, opts)
    summary.update({"public_properties": len(exp["owners"]),
                    "owners": {o: list(exp["owners"].values()).count(o) for o in sorted(set(exp["owners"].values()))},
                    "source_gaps": exp["gaps"], "notes": exp["notes"]})

    texts = {}
    for fname in ("tokens.css", "media.css", "properties.json"):
        path = os.path.join(artifacts, fname)
        if rep.check("artifacts", os.path.isfile(path), f"{fname} is missing"):
            with open(path, encoding="utf-8", newline="") as f:
                texts[fname] = f.read()
    if len(texts) != 3:
        return finish(rep, summary, opts)

    try:
        inventory = json.loads(texts["properties.json"])
    except ValueError as e:
        inventory = None
        rep.fail("inventory", f"properties.json does not parse: {e}")
    if isinstance(inventory, dict):
        for name in sorted(set(inventory) | set(exp["owners"])):
            rep.check("inventory", inventory.get(name) == exp["owners"].get(name),
                      f"{name}: owner {inventory.get(name)} != {exp['owners'].get(name)}")
    check_private(texts, exp, rep)
    check_media(texts["media.css"], texts["tokens.css"], exp, rep)

    try:
        rules = cascade.parse_stylesheet(texts["tokens.css"])
    except cascade.CSSError as e:
        rep.fail("blocks", f"tokens.css: {e}")
        return finish(rep, summary, opts)
    declared = {p for r in rules for p, _ in r["decls"] if p.startswith("--")}
    rep.check("inventory", declared == set(exp["owners"]),
              f"tokens.css names: extra {sorted(declared - set(exp['owners']))[:5]}, "
              f"missing {sorted(set(exp['owners']) - declared)[:5]}")
    kinds = classify(rules, exp, rep)
    check_static_rules(rules, kinds, exp, rep)
    check_states(rules, kinds, exp, rep)
    summary["rules"] = len(rules)
    summary["states"] = sum(1 for _ in states())
    summary["contexts"] = summary["states"] * len(WIDTHS)
    summary["surface_trees"] = len(SURFACE_TREES) + 1
    return finish(rep, summary, opts)


def finish(rep, summary, opts):
    for group, g in rep.groups.items():
        print(f"{'PASS' if not g['failures'] else 'FAIL'} {group}: {g['checks'] - g['failures']}/{g['checks']}")
        for ex in g["examples"]:
            print(f"  - {ex}")
    for key in ("public_properties", "owners", "rules", "states", "contexts", "surface_trees"):
        if key in summary:
            print(f"{key}: {summary[key]}")
    for gap in summary.get("source_gaps", []):
        print(f"GAP {gap}")
    for note in summary.get("notes", []):
        print(f"NOTE {note}")
    total = sum(g["checks"] for g in rep.groups.values())
    failed = sum(g["failures"] for g in rep.groups.values())
    print(f"{'OK' if rep.ok else 'FAIL'}: {total - failed}/{total} independent checks passed")
    if "--report" in opts:
        doc = dict(summary, ok=rep.ok, groups=rep.groups, total=total, failed=failed)
        with open(opts["--report"], "w", encoding="utf-8", newline="\n") as f:
            f.write(json.dumps(doc, indent=2, default=str) + "\n")
    return 0 if rep.ok else 1


if __name__ == "__main__":
    sys.exit(main())

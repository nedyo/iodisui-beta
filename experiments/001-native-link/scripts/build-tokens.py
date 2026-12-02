"""Disposable pilot: emit the CSS custom properties that the native Link fixture needs, from legacy DTCG snapshots.

NOT a token compiler. It resolves a fixed list of token paths for one slice only: iodis brand, Default density,
Light and Dark, the `page` surface. Rules followed: ADR-0005 (`--io-` names, `<html>` attributes, `prefers-color-scheme`
when no `data-mode`), ADR-0006 (literal values per mode block), ADR-0009/0010 (rem for radius, px for strokes),
ADR-0012 (ms, cubic-bezier), ADR-0020 (rem typography, unitless weights, family + fallback), ADR-0038 (surface roles as
exactly one `var()` in `:root, [data-surface="page"]`), ADR-0041 (`--io-context-link-inline-weight: initial` on page).

Reuses, read-only, from the legacy repository: `css_name` (scripts/export-tokens.py) and `ratio`
(scripts/semantic-colors.py). Cross-checks every computed contrast ratio against tokens/contrast-report.md.

Source revision: the legacy checkout's HEAD must be LEGACY_REV (task 002, full 40-hex id). Every input (the seven token
files and the two helpers) is read from the pinned commit's Git objects, not from the working tree or the index, so
working-tree edits and index flags such as `assume-unchanged` and `skip-worktree` cannot change what is consumed. Each
object from the commit down to each blob is hashed by this script and must match the id its parent names. The evidence
JSON records the revision and those nine blob ids (the exact bytes consumed), not the checkout path, so the output bytes
do not depend on where the checkout lives. The builder only reads the legacy repository.

Usage:
  python -I experiments/001-native-link/scripts/build-tokens.py <legacy-repo-root> [--legacy-rev <sha>]
Writes fixture/tokens.css and evidence/tokens.resolved.json next to this script's parent. Exits 1 on any failure.
"""
import hashlib
import json
import os
import re
import subprocess
import sys
import types

sys.dont_write_bytecode = True  # the legacy repository is read-only: no __pycache__ writes when loading its helpers

HERE = os.path.dirname(os.path.abspath(__file__))
EXP = os.path.dirname(HERE)
MODES = ("light", "dark")
DENSITY = "default"
BRAND = "iodis"
LEGACY_REV = "8ec83455c018ecb914affea4132c95381e7f85e0"  # task 002: approved Link spec, ADR-0041 and token snapshots
TOKEN_FILES = ["primitives.json", f"brand.{BRAND}.json", f"density.{DENSITY}.json", "surface.page.json",
               "semantic.light.json", "semantic.dark.json", "contrast-report.md"]
HELPERS = ["scripts/export-tokens.py", "scripts/semantic-colors.py"]

# Semantic colours used by the fixture, emitted fully resolved per mode (ADR-0006).
COLOR = [
    "color.bg.default",          # PAGE host background (fixture page)
    "color.text.default",        # paragraph text around the link (fixture page)
    "color.text.link.default",   # target of context.link.default on page
    "color.text.link.hover",     # target of context.link.hover on page
    "color.focus.outer",         # target of context.focus.outer on page
    "color.focus.inner",         # inner focus band
]
# Density (Default) values, emitted once on :root.
BASE = [
    "font.family.text", "font.weight.regular", "font.weight.semibold", "font.letter-spacing.default",
    "font.body.md.size", "font.body.md.line-height",
    "radius.inline", "stroke.focus.inner", "stroke.focus.outer",
    "motion.duration.fast", "motion.easing.standard",
]
# Surface roles on page (ADR-0038).
SURFACE = ["context.link.default", "context.link.hover", "context.link.inline-weight", "context.focus.outer"]
# Pairs to check: (foreground, background, kind, min). Same pairs the Link spec names for PAGE (bg/default host).
PAIRS = [
    ("color.text.link.default", "color.bg.default", "text", 4.5),
    ("color.text.link.hover", "color.bg.default", "text", 4.5),
    ("color.focus.outer", "color.bg.default", "focus", 3.0),
    ("color.focus.outer", "color.focus.inner", "focus", 3.0),
]

errors = []


def load_module(source, path, name):
    """Execute helper source bytes taken from the pinned blob as module `name` (never the working-tree file).

    `__file__` keeps the value the file-based import gave it; the two functions used here (`css_name`, `ratio`) read no
    files. Both helpers guard main() with __name__ == "__main__".
    """
    mod = types.ModuleType(name)
    mod.__file__ = path
    exec(compile(source, path, "exec"), mod.__dict__)
    return mod


def flatten(tree, prefix=""):
    out = {}
    for k, v in tree.items():
        if k.startswith("$"):
            continue
        p = f"{prefix}.{k}" if prefix else k
        if isinstance(v, dict) and "$value" in v:
            out[p] = v
        elif isinstance(v, dict):
            out.update(flatten(v, p))
    return out


def resolve(tokens, path, seen=()):
    if path in seen:
        errors.append(f"alias cycle: {' -> '.join(seen + (path,))}")
        return None, list(seen)
    t = tokens.get(path)
    if t is None:
        errors.append(f"unresolved path {path}")
        return None, list(seen)
    v = t["$value"]
    if isinstance(v, str) and re.fullmatch(r"\{[^}]+\}", v):
        return resolve(tokens, v[1:-1], seen + (path,))
    return t, list(seen + (path,))


def rem(px):
    r = round(px / 16, 4)
    return f"{r:g}rem"


def css_value(path, t):
    typ, v = t["$type"], t["$value"]
    if typ == "color":
        if "alpha" in v:
            errors.append(f"{path}: alpha not expected in this slice")
        return v["hex"].upper()
    if typ == "fontFamily":
        fb = t.get("$extensions", {}).get("io.iodis.fallback")
        if not fb:
            errors.append(f"{path}: no io.iodis.fallback")
            fb = []
        return ", ".join([f'"{v}"'] + fb)
    if typ == "fontWeight":
        return str(v)
    if typ == "dimension":
        if v["unit"] != "px":
            errors.append(f"{path}: unit {v['unit']}")
        if path.startswith("stroke."):
            return f"{v['value']:g}px"  # ADR-0010 rules out rem strokes
        if path == "font.letter-spacing.default":
            return f"{v['value']:g}"  # ADR-0020: unitless 0
        return rem(v["value"])
    if typ == "duration":
        return f"{v['value']:g}{v['unit']}"
    if typ == "cubicBezier":
        return "cubic-bezier(" + ", ".join(f"{x:g}" for x in v) + ")"
    errors.append(f"{path}: no rule for type {typ}")
    return None


def git(legacy, *args):
    """Run git against the legacy object store; bytes out. Replace refs and grafts are disabled for every call."""
    r = subprocess.run(["git", "--no-replace-objects", "-C", legacy, *args], capture_output=True,
                       env={**os.environ, "GIT_NO_REPLACE_OBJECTS": "1"})
    if r.returncode:
        sys.exit(f"FAIL\ngit {' '.join(args)}: {r.stderr.decode('utf-8', 'replace').strip()}")
    return r.stdout


def git_object(legacy, oid, kind):
    """Raw bytes of object `oid`, accepted only if their own SHA-1 equals `oid` (the hash is computed here, not trusted)."""
    data = git(legacy, "cat-file", kind, oid)
    actual = hashlib.sha1(f"{kind} {len(data)}\0".encode() + data).hexdigest()
    if actual != oid:
        sys.exit(f"FAIL\n{kind} {oid}: content hashes to {actual}")
    return data


def tree_entries(data):
    """Parse a raw git tree: {name: (mode, oid)}."""
    out, i = {}, 0
    while i < len(data):
        sp = data.index(b" ", i)
        nul = data.index(b"\0", sp)
        out[data[sp + 1:nul].decode("utf-8")] = (data[i:sp].decode(), data[nul + 1:nul + 21].hex())
        i = nul + 21
    return out


def read_pinned(legacy, expected):
    """Read every input from the pinned commit's objects, never from the working tree or the index.

    Index flags (`assume-unchanged`, `skip-worktree`), working-tree edits, clean/smudge filters and replace refs cannot
    reach the bytes returned: each object on the path commit -> tree -> blob is hashed here and must match the id named
    by its parent, starting from the 40-hex pinned commit id. Returns (head, {path: blob id}, {path: bytes}).
    """
    if not re.fullmatch(r"[0-9a-f]{40}", expected):
        sys.exit(f"FAIL\npinned revision must be a full 40-hex SHA-1 commit id: {expected}")
    head = git(legacy, "rev-parse", "HEAD").decode().strip()
    if head != expected:
        sys.exit(f"FAIL\nlegacy HEAD {head} != pinned {expected}")
    commit = git_object(legacy, expected, "commit")
    m = re.match(rb"tree ([0-9a-f]{40})\n", commit)
    if not m:
        sys.exit(f"FAIL\ncommit {expected}: no tree line")
    root = m.group(1).decode()
    inputs = [f"tokens/{n}" for n in TOKEN_FILES] + HELPERS
    blobs, content, trees = {}, {}, {}
    for path in inputs:
        oid, parts = root, path.split("/")
        for depth, part in enumerate(parts):
            if oid not in trees:
                trees[oid] = tree_entries(git_object(legacy, oid, "tree"))
            entry = trees[oid].get(part)
            last = depth == len(parts) - 1
            if not entry or (last and entry[0] not in ("100644", "100755")) or (not last and entry[0] != "40000"):
                sys.exit(f"FAIL\nnot a regular tracked file at the pinned revision: {path}")
            oid = entry[1]
        blobs[path] = oid
        content[path] = git_object(legacy, oid, "blob")
    return head, dict(sorted(blobs.items())), content


def main():
    argv = sys.argv[1:]
    expected = LEGACY_REV
    if "--legacy-rev" in argv:
        i = argv.index("--legacy-rev")
        expected = argv[i + 1]
        del argv[i:i + 2]
    if len(argv) != 1:
        sys.exit(__doc__)
    legacy = os.path.abspath(argv[0])
    head, blobs, content = read_pinned(legacy, expected)
    export_tokens = load_module(content["scripts/export-tokens.py"],
                                os.path.join(legacy, "scripts", "export-tokens.py"), "export_tokens")
    semantic_colors = load_module(content["scripts/semantic-colors.py"],
                                  os.path.join(legacy, "scripts", "semantic-colors.py"), "semantic_colors")

    def text(name):
        return content[f"tokens/{name}"].decode("utf-8").replace("\r\n", "\n")  # as text-mode open() did

    def read(name):
        return flatten(json.loads(text(name)))

    common = {}
    for name in ("primitives.json", f"brand.{BRAND}.json", f"density.{DENSITY}.json"):
        common.update(read(name))
    surface = read("surface.page.json")

    def name_of(path):
        return export_tokens.css_name(path.replace(".", "/"))

    resolved = {"source": {"legacy_repository": "iodisUI (legacy)", "legacy_revision": head, "files": [],
                           "blobs": blobs}, "base": {}, "modes": {}, "surface": {}, "pairs": []}
    base_css = []
    for p in BASE:
        t, chain = resolve(common, p)
        if t:
            val = css_value(p, t)
            base_css.append(f"  {name_of(p)}: {val};")
            resolved["base"][p] = {"css": name_of(p), "value": val, "chain": chain}

    mode_css = {}
    hexes = {}
    for m in MODES:
        tokens = dict(common)
        tokens.update(read(f"semantic.{m}.json"))
        lines = [f"  color-scheme: {m};"]
        hexes[m] = {}
        for p in COLOR:
            t, chain = resolve(tokens, p)
            if t:
                val = css_value(p, t)
                hexes[m][p] = val
                lines.append(f"  {name_of(p)}: {val};")
                resolved["modes"].setdefault(m, {})[p] = {"css": name_of(p), "value": val, "chain": chain}
        mode_css[m] = lines
        # surface roles: check they alias what the slice emits, and record their resolved value per mode
        for r in SURFACE:
            st = surface.get(r)
            if not st:
                errors.append(f"surface role missing: {r}")
                continue
            target = st["$value"][1:-1]
            t, chain = resolve(tokens, target)
            resolved["surface"].setdefault(r, {"css": name_of(r), "alias": target, "resolved": {}})
            resolved["surface"][r]["resolved"][m] = css_value(target, t) if t else None
        for fg, bg, kind, mn in PAIRS:
            r = semantic_colors.ratio(hexes[m][fg], hexes[m][bg])
            resolved["pairs"].append({"mode": m, "fg": fg, "bg": bg, "fg_hex": hexes[m][fg], "bg_hex": hexes[m][bg],
                                      "ratio": round(r, 2), "min": mn, "pass": r >= mn})
            if r < mn:
                errors.append(f"{m}: {fg} on {bg} = {r:.2f} < {mn}")

    # Cross-check with the committed contrast report (same pair, same hex, same ratio to 2 decimals).
    report = text("contrast-report.md")
    for row in resolved["pairs"]:
        fg, bg = row["fg"].replace(".", "/"), row["bg"].replace(".", "/")
        pat = (rf"\| {BRAND} \| {row['mode']} \| {re.escape(fg)} \| {re.escape(bg)} \| {row['fg_hex']} \| "
               rf"{row['bg_hex']} \| {row['ratio']:.2f} \|")
        row["in_contrast_report"] = bool(re.search(pat, report))
        if not row["in_contrast_report"]:
            errors.append(f"pair not found identically in contrast-report.md: {row['mode']} {fg} on {bg}")

    surface_lines = []
    for r in SURFACE:
        target = surface[r]["$value"][1:-1]
        if r == "context.link.inline-weight":
            val = "initial"  # ADR-0041
        else:
            if target not in COLOR:
                errors.append(f"{r} aliases {target}, which this slice does not emit")
            val = f"var({name_of(target)})"
        resolved["surface"][r]["value"] = val
        surface_lines.append(f"  {name_of(r)}: {val};")

    if errors:
        print("FAIL\n" + "\n".join(errors))
        sys.exit(1)

    resolved["source"]["files"] = [f"tokens/{n}" for n in TOKEN_FILES]
    css = "\n".join([
        "/* GENERATED by experiments/001-native-link/scripts/build-tokens.py. Do not edit.",
        f" * Slice: brand {BRAND}, density {DENSITY}, surface page, modes light/dark. Source: legacy tokens/*.json. */",
        "",
        "/* Base (Density: Default) */",
        ":root {", *base_css, "}",
        "",
        "/* Mode: light (also the default when no data-mode and no dark preference) */",
        ':root, :root[data-mode="light"] {', *mode_css["light"], "}",
        "",
        "/* Mode: dark, by preference when no data-mode is set (ADR-0005) */",
        "@media (prefers-color-scheme: dark) {",
        "  :root:not([data-mode]) {", *["  " + l for l in mode_css["dark"]], "  }",
        "}",
        "",
        "/* Mode: dark, explicit */",
        ':root[data-mode="dark"] {', *mode_css["dark"], "}",
        "",
        "/* Surface: page (ADR-0038; inline-weight per ADR-0041) */",
        ':root, [data-surface="page"] {', *surface_lines, "}",
        "",
    ])
    out_css = os.path.join(EXP, "fixture", "tokens.css")
    out_json = os.path.join(EXP, "evidence", "tokens.resolved.json")
    os.makedirs(os.path.dirname(out_css), exist_ok=True)
    os.makedirs(os.path.dirname(out_json), exist_ok=True)
    with open(out_css, "w", encoding="utf-8", newline="\n") as f:
        f.write(css)
    with open(out_json, "w", encoding="utf-8", newline="\n") as f:
        json.dump(resolved, f, indent=2, ensure_ascii=False)
        f.write("\n")
    print(f"Legacy revision verified: {head} ({len(blobs)} inputs read from pinned blobs, hashes checked)")
    if head != LEGACY_REV:
        print(f"WARNING: --legacy-rev {head} is not the task 002 pin {LEGACY_REV}; these outputs are not pilot evidence")
    print(f"OK: {len(BASE)} base, {len(COLOR)}x{len(MODES)} colour, {len(SURFACE)} surface properties; "
          f"{len(resolved['pairs'])} pairs pass and match contrast-report.md")
    for row in resolved["pairs"]:
        print(f"  {row['mode']:5} {row['fg']} on {row['bg']}: {row['fg_hex']} / {row['bg_hex']} = {row['ratio']}:1 (min {row['min']})")


if __name__ == "__main__":
    main()

"""Read files from the pinned legacy commit's Git objects, never from the working tree or the index.

Adopted from experiments/001-native-link/scripts/build-tokens.py (Audit 005). Every object on the path
commit -> tree -> blob is hashed here and must match the id named by its parent, starting from the full pinned commit id.
Replace refs are disabled. Shared by extract-fixture.py and expected.py; not part of the candidate integration code.
"""
import hashlib
import os
import re
import subprocess
import sys

LEGACY_REV = "8ec83455c018ecb914affea4132c95381e7f85e0"  # Audits 006-008 pin


def _git(legacy, *args):
    r = subprocess.run(["git", "--no-replace-objects", "-C", legacy, *args], capture_output=True,
                       env={**os.environ, "GIT_NO_REPLACE_OBJECTS": "1"})
    if r.returncode:
        sys.exit(f"FAIL\ngit {' '.join(args)}: {r.stderr.decode('utf-8', 'replace').strip()}")
    return r.stdout


def _object(legacy, oid, kind):
    data = _git(legacy, "cat-file", kind, oid)
    actual = hashlib.sha1(f"{kind} {len(data)}\0".encode() + data).hexdigest()
    if actual != oid:
        sys.exit(f"FAIL\n{kind} {oid}: content hashes to {actual}")
    return data


def _tree(data):
    out, i = {}, 0
    while i < len(data):
        sp = data.index(b" ", i)
        nul = data.index(b"\0", sp)
        out[data[sp + 1:nul].decode("utf-8")] = (data[i:sp].decode(), data[nul + 1:nul + 21].hex())
        i = nul + 21
    return out


def read_pinned(legacy, paths, rev=LEGACY_REV):
    """Return ({path: blob id}, {path: bytes}) for `paths` at the full commit id `rev`."""
    if not re.fullmatch(r"[0-9a-f]{40}", rev):
        sys.exit(f"FAIL\npinned revision must be a full 40-hex commit id: {rev}")
    m = re.match(rb"tree ([0-9a-f]{40})\n", _object(legacy, rev, "commit"))
    if not m:
        sys.exit(f"FAIL\ncommit {rev}: no tree line")
    root, trees, blobs, content = m.group(1).decode(), {}, {}, {}
    for path in paths:
        oid, parts = root, path.split("/")
        for depth, part in enumerate(parts):
            if oid not in trees:
                trees[oid] = _tree(_object(legacy, oid, "tree"))
            entry = trees[oid].get(part)
            last = depth == len(parts) - 1
            if not entry or (last and entry[0] not in ("100644", "100755")) or (not last and entry[0] != "40000"):
                sys.exit(f"FAIL\nnot a regular tracked file at the pinned revision: {path}")
            oid = entry[1]
        blobs[path] = oid
        content[path] = _object(legacy, oid, "blob")
    return dict(sorted(blobs.items())), content


def flatten(tree, prefix=""):
    """{dotted path: token} for every DTCG token in a tree."""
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

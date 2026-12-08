"""Verify the provenance of the canonical DTCG inputs in tokens/.

Always checks, without the legacy repository:
  - tokens/provenance.json names the pinned revision and exactly the 17 expected inputs and 2 excluded files;
  - tokens/ holds exactly those 17 inputs, provenance.json and .gitattributes;
  - every input's size, SHA-256 and Git blob id equal the record, and it parses as UTF-8 JSON;
  - in a Git work tree, every input is tracked and its staged blob id equals the record (no line-ending conversion).
With --legacy, also re-reads the pinned revision's Git objects (provenance.py) and requires the record and every input
to match them byte for byte. The legacy repository is only read.
With --tokens, checks another copy of the directory (the compiler and its tests use this for scratch copies). The Git
index check then does not apply, because only the canonical tokens/ directory is tracked.

Usage:
  python -I packages/tokens/verify-provenance.py [--legacy <legacy-repo-root>] [--tokens <directory>]
Exits 0 when every check passes, 1 otherwise.
"""
import json
import os
import subprocess
import sys

sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from provenance import (EXCLUDED, INPUTS, LEGACY_REV, SCHEMA, SOURCE_DIR, ProvenanceError,  # noqa: E402
                        git_blob_id, read_legacy, render, sha256)

ROOT = os.path.dirname(os.path.dirname(HERE))
CANONICAL = os.path.join(ROOT, SOURCE_DIR)
TOKENS = CANONICAL
RECORD = os.path.join(TOKENS, "provenance.json")
ALLOWED = set(INPUTS) | {"provenance.json", ".gitattributes"}
results = []


def check(name, ok, detail=""):
    results.append(ok)
    print(f"{'PASS' if ok else 'FAIL'} {name}{': ' + detail if detail else ''}")
    return ok


def read(path):
    with open(path, "rb") as f:
        return f.read()


def check_record():
    try:
        record = json.loads(read(RECORD).decode("utf-8"))
    except (OSError, ValueError) as e:
        check("record", False, f"cannot read {SOURCE_DIR}/provenance.json: {e}")
        return None
    src = record.get("source", {})
    inputs = {i.get("path"): i for i in record.get("inputs", [])}
    want = {f"{SOURCE_DIR}/{n}" for n in INPUTS}
    problems = []
    if record.get("schema") != SCHEMA:
        problems.append(f"schema {record.get('schema')!r}")
    if src.get("revision") != LEGACY_REV:
        problems.append(f"revision {src.get('revision')!r} is not the pin {LEGACY_REV}")
    if len(record.get("inputs", [])) != len(INPUTS) or set(inputs) != want:
        problems.append(f"inputs differ from the 17 expected: {sorted(set(inputs) ^ want)}")
    for path, entry in inputs.items():
        name = path.rsplit("/", 1)[-1]
        if entry.get("source_path") != path or entry.get("group") != INPUTS.get(name):
            problems.append(f"{path}: source_path or group")
    if sorted(e.get("source_path") for e in record.get("excluded", [])) != sorted(f"{SOURCE_DIR}/{n}" for n in EXCLUDED):
        problems.append("excluded files differ")
    check("record", not problems, "; ".join(problems) or f"{len(inputs)} inputs at {LEGACY_REV}")
    return {p.rsplit("/", 1)[-1]: e for p, e in inputs.items()} if not problems else None


def check_directory():
    present = set(os.listdir(TOKENS)) if os.path.isdir(TOKENS) else set()
    extra, missing = sorted(present - ALLOWED), sorted(ALLOWED - present)
    detail = f"extra {extra}" * bool(extra) + " " * bool(extra and missing) + f"missing {missing}" * bool(missing)
    inputs = sum(1 for n in present if n in INPUTS)
    check("directory", not extra and not missing, detail or f"{inputs} inputs, provenance.json, .gitattributes")


def check_files(entries):
    for name in sorted(INPUTS):
        path = os.path.join(TOKENS, name)
        entry = entries[name]
        try:
            data = read(path)
        except OSError as e:
            check(f"{SOURCE_DIR}/{name}", False, str(e))
            continue
        problems = [k for k, v in (("bytes", len(data)), ("sha256", sha256(data)), ("git_blob", git_blob_id(data)))
                    if entry.get(k) != v]
        try:
            json.loads(data.decode("utf-8"))
        except ValueError:
            problems.append("not UTF-8 JSON")
        check(f"{SOURCE_DIR}/{name}", not problems,
              f"mismatch: {', '.join(problems)}" if problems else f"blob {entry['git_blob']}, sha256 {entry['sha256']}")


def check_index(entries):
    if os.path.normcase(os.path.abspath(TOKENS)) != os.path.normcase(CANONICAL):
        print("SKIP git index: not the canonical tokens/ directory")
        return
    r = subprocess.run(["git", "-C", ROOT, "rev-parse", "--show-toplevel"], capture_output=True, text=True)
    if r.returncode or os.path.normcase(os.path.abspath(r.stdout.strip())) != os.path.normcase(ROOT):
        print("SKIP git index: not a Git work tree")
        return
    r = subprocess.run(["git", "-C", ROOT, "ls-files", "-s", "-z", "--", SOURCE_DIR], capture_output=True)
    staged = {}
    for line in r.stdout.decode("utf-8").split("\0"):
        if line:
            meta, path = line.split("\t", 1)
            staged[path.rsplit("/", 1)[-1]] = meta.split()[1]
    wrong = sorted(n for n in INPUTS if staged.get(n) != entries[n]["git_blob"])
    check("git index", not r.returncode and not wrong,
          f"untracked or different blob: {wrong}" if wrong else f"{len(INPUTS)} staged blobs equal the record")


def check_legacy(legacy):
    try:
        record, content = read_legacy(os.path.abspath(legacy))
    except ProvenanceError as e:
        check("legacy", False, str(e))
        return
    check("legacy record", render(record) == read(RECORD),
          f"{SOURCE_DIR}/provenance.json equals the record regenerated from {LEGACY_REV}")
    differ = sorted(n for n, data in content.items()
                    if not os.path.isfile(os.path.join(TOKENS, n)) or read(os.path.join(TOKENS, n)) != data)
    check("legacy bytes", not differ and len(content) == len(INPUTS),
          f"differ: {differ}" if differ else f"{len(content)} inputs equal the pinned blobs byte for byte")


def main():
    global TOKENS, RECORD
    args = sys.argv[1:]
    opts = dict(zip(args[::2], args[1::2]))
    if len(args) % 2 or set(opts) - {"--legacy", "--tokens"} or len(opts) * 2 != len(args):
        sys.exit(__doc__)
    legacy = opts.get("--legacy")
    if "--tokens" in opts:
        TOKENS = os.path.abspath(opts["--tokens"])
        RECORD = os.path.join(TOKENS, "provenance.json")
    entries = check_record()
    check_directory()
    if entries:
        check_files(entries)
        check_index(entries)
    if legacy:
        check_legacy(legacy)
    passed = sum(results)
    print(f"{'OK' if all(results) else 'FAILED'} {passed}/{len(results)} checks passed")
    sys.exit(0 if all(results) else 1)


if __name__ == "__main__":
    main()

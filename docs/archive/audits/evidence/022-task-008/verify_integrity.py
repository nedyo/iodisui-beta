"""Task 008: prove that every stored Figma payload is exactly what Figma returned.

Each file in figma/<file>/ is the object a `use_figma` call returned: {sha256, bytes, data}. `sha256` and `bytes` were
computed inside Figma over JSON.stringify(data) (figma/extract.js). This script re-serializes `data` the same way
(compact separators, no ASCII escaping, insertion order kept) and requires the same SHA-256 and UTF-8 length. It also
reassembles the six Beta record parts and requires the whole-graph hash that Figma reported in every call.

Usage: python -I verify_integrity.py            (exit 1 on any mismatch)
Standard library only; reads this directory only; writes nothing.
"""
import hashlib
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent


def canonical(obj):
    return json.dumps(obj, separators=(",", ":"), ensure_ascii=False).encode("utf-8")


def load(path):
    return json.loads(path.read_text(encoding="utf-8"))


def main():
    problems, checked = [], 0
    payloads = {}
    for path in sorted((HERE / "figma").glob("*/*.json")):
        obj = load(path)
        text = canonical(obj["data"])
        ok = hashlib.sha256(text).hexdigest() == obj["sha256"] and len(text) == obj["bytes"]
        checked += 1
        if not ok:
            problems.append(f"{path.relative_to(HERE)}: stored data does not reproduce the Figma SHA-256")
        if obj["data"]["meta"]["selfTest"] is not True:
            problems.append(f"{path.relative_to(HERE)}: the in-Figma SHA-256 self-test failed")
        payloads[path.relative_to(HERE / "figma").as_posix()] = obj["data"]
        print(f"{'ok  ' if ok else 'FAIL'} {path.relative_to(HERE).as_posix()} sha256 {obj['sha256'][:16]} bytes {obj['bytes']}")

    for side in ("beta", "legacy"):
        metas = [d["meta"] for k, d in payloads.items() if k.startswith(side + "/")]
        if len({(m["allRecordsSha256"], m["recordCount"], m["fileKey"]) for m in metas}) > 1:
            problems.append(f"{side}: calls disagree on the whole-graph hash, count or file key (the file changed between calls)")
        parts = sorted((k for k in payloads if k.startswith(side + "/records-")))
        if parts:
            records = [r for k in parts for r in payloads[k]["records"]]
            whole = canonical(records)
            want = metas[0]["allRecordsSha256"]
            ok = hashlib.sha256(whole).hexdigest() == want and len(whole) == metas[0]["allRecordsBytes"]
            expected_parts = metas[0]["partCount"]
            print(f"{'ok  ' if ok and len(parts) == expected_parts else 'FAIL'} {side}: {len(parts)}/{expected_parts} parts,"
                  f" {len(records)} records reassemble to the whole-graph SHA-256 {want[:16]}")
            if not ok or len(parts) != expected_parts:
                problems.append(f"{side}: reassembled records do not reproduce the whole-graph hash")

    print(f"\n{checked} payloads checked; problems: {len(problems)}")
    for p in problems:
        print("  -", p)
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())

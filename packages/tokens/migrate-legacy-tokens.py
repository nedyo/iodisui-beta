"""Migrate the 17 canonical DTCG inputs from the pinned legacy revision into tokens/, byte for byte.

Reads the pinned commit's Git objects through provenance.py, never the legacy working tree or index, and only reads the
legacy repository. Writes the exact blob bytes to tokens/<name> and the provenance record to tokens/provenance.json.
Nothing is written if any check fails. Verify the result with verify-provenance.py.

Usage:
  python -I packages/tokens/migrate-legacy-tokens.py <legacy-repo-root>
"""
import os
import sys

sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from provenance import ProvenanceError, read_legacy, render  # noqa: E402

TOKENS = os.path.join(os.path.dirname(os.path.dirname(HERE)), "tokens")


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    try:
        record, content = read_legacy(os.path.abspath(sys.argv[1]))
    except ProvenanceError as e:
        sys.exit(f"FAIL\n{e}")
    os.makedirs(TOKENS, exist_ok=True)
    for name, data in content.items():
        with open(os.path.join(TOKENS, name), "wb") as f:
            f.write(data)
    with open(os.path.join(TOKENS, "provenance.json"), "wb") as f:
        f.write(render(record))
    print(f"Migrated {len(content)} inputs from {record['source']['revision']} into tokens/")


if __name__ == "__main__":
    main()

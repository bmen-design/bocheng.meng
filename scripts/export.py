#!/usr/bin/env python3
"""Export the project from the editable source folder using relative links."""
import argparse
from pathlib import Path
import sys


def main():
    root = Path(__file__).resolve().parents[1]
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, default=root / "source")
    parser.add_argument("--out", type=Path, default=root / "public")
    args = parser.parse_args()
    sys.path.insert(0, str(args.source.resolve() / "site-preview"))
    from static_site import export
    export(args.out)


if __name__ == "__main__":
    main()

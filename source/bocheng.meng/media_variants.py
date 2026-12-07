"""Locate the existing responsive sizes of a portfolio image."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def image_variants(src):
    original = ROOT / src.lstrip("/")
    prefix = original.stem + "-"
    files = original.parent.glob(f"{prefix}[0-9]*.webp")
    variants = [(int(f.stem[len(prefix):]), f) for f in files if f.stem[len(prefix):].isdecimal()]
    for width, path in sorted(variants):
        yield path.relative_to(ROOT).as_posix(), width

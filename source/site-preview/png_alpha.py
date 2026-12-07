"""Measure PNG alpha, and persist results by content hash for the preview and static build."""
import argparse
from functools import lru_cache
from hashlib import sha256
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
INDEX = HERE / "png-alpha.json"
MATTE = "#eceae6"


def measure(path):
    from PIL import Image
    # Original print spreads in the portfolio are up to 213 megapixels.
    Image.MAX_IMAGE_PIXELS = 230_000_000
    corners, edges, minimum = [255] * 4, [255] * 4, 255
    with Image.open(path) as image:
        for frame in range(getattr(image, "n_frames", 1)):
            image.seek(frame)
            if "A" in image.getbands():
                alpha = image.getchannel("A")
            elif "transparency" in image.info or getattr(image.palette, "mode", None) == "RGBA":
                alpha = image.convert("RGBA").getchannel("A")
            else:
                # A PNG without an alpha channel or tRNS is opaque by definition.
                continue
            w, h = alpha.size
            points = ((0, 0), (w - 1, 0), (w - 1, h - 1), (0, h - 1))
            strips = ((0, 0, w, 1), (w - 1, 0, w, h), (0, h - 1, w, h), (0, 0, 1, h))
            corners = [min(old, alpha.getpixel(point)) for old, point in zip(corners, points)]
            edges = [min(old, alpha.crop(box).getextrema()[0]) for old, box in zip(edges, strips)]
            minimum = min(minimum, alpha.getextrema()[0])
    return {"corners": corners, "edges": edges, "minimum": minimum}


def needs_matte(sample):
    # Include near-opaque edges as well as transparent cutouts inside opaque margins.
    return min(sample["edges"]) < 255 or sample["minimum"] < 250


@lru_cache(maxsize=1)
def read_index():
    return json.loads(INDEX.read_text(encoding="utf-8")) if INDEX.is_file() else {}


@lru_cache(maxsize=512)
def png_needs_matte(path, digest):
    if path.suffix.lower() != ".png":
        return False
    sample = read_index().get(digest)
    if sample is None:
        # A newly imported PNG can be previewed before refreshing the on-disk cache.
        sample = measure(path)
    return needs_matte(sample)


def digest_file(path):
    digest = sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def scan(refresh):
    workspace = HERE.parent
    library = workspace / "作品集素材总库"
    media = workspace / "bocheng.meng" / "media" / "cases"
    samples = {}
    known = read_index()
    files = 0
    edits = []
    editorial = HERE / "case-editorial"
    for draft in sorted(editorial.glob("*.json")):
        by_path = {}
        for directory in (library / draft.stem, media / draft.stem):
            for path in sorted(directory.rglob("*")):
                if path.suffix.lower() != ".png" or not path.is_file():
                    continue
                digest = digest_file(path)
                if digest not in samples:
                    samples[digest] = measure(path)
                if directory.parent == library:
                    by_path[path.relative_to(directory).as_posix()] = samples[digest]
                files += 1
        sections = json.loads(draft.read_text(encoding="utf-8"))
        changed = False
        for section in sections:
            for row in section["rows"]:
                for plate in row["plates"]:
                    sample = by_path.get(plate["file"])
                    if sample is not None and needs_matte(sample):
                        if (plate["frame"], plate.get("color")) != ("plate-frame-light", MATTE):
                            changed = True
                            plate.update(frame="plate-frame-light", color=MATTE)
        if changed:
            edits.append(draft)
            if refresh:
                draft.write_text(json.dumps(sections, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    if refresh:
        # One line per image keeps pixel-level changes reviewable in Git.
        entries = [f'  "{key}": {json.dumps(sample)}' for key, sample in sorted(samples.items())]
        INDEX.write_text("{\n" + ",\n".join(entries) + "\n}\n", encoding="utf-8")
    elif samples != known or edits:
        raise SystemExit("Pixel report or editorial frame assignments have changed. Run png_alpha.py --refresh.")
    print(f"{files} PNG paths, {len(samples)} distinct files, "
          f"{sum(needs_matte(sample) for sample in samples.values())} require a matte.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--refresh", action="store_true", help="update the hash index and transparent plate assignments")
    scan(parser.parse_args().refresh)

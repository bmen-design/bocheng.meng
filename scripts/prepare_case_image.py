"""Prepare portfolio delivery assets. Run manually; the site build uses the saved files."""
import argparse
from pathlib import Path
from PIL import Image

# The repository includes verified print masters larger than Pillow's default threshold.
Image.MAX_IMAGE_PIXELS = 230_000_000


def crop_plate(source, output, margins):
    if source.resolve() == output.resolve() or output.suffix.lower() != ".png":
        raise ValueError("Use a separate PNG destination for the cropped plate")
    with Image.open(source) as original:
        left, top, right, bottom = margins
        if min(margins) < 0 or left + right >= original.width or top + bottom >= original.height:
            raise ValueError("Trim must leave a positive image area")
        image = original.crop((left, top, original.width - right, original.height - bottom))
        image.save(output, format="PNG", compress_level=5)
        with Image.open(output) as saved:
            if image.mode != saved.mode or image.size != saved.size or image.tobytes() != saved.tobytes():
                raise ValueError(f"Pixel verification failed for {output}")


def responsive_plate(source, output, width):
    with Image.open(source) as original:
        if not 0 < width < original.width:
            raise ValueError("Responsive artwork must be smaller than its master")
        height = round(original.height * width / original.width)
        pixels = original.convert("RGBA" if "A" in original.getbands() else "RGB")
        pixels = pixels.resize((width, height), Image.Resampling.LANCZOS, reducing_gap=3)
        pixels.save(output, format="WEBP", lossless=True, method=3,
                    icc_profile=original.info.get("icc_profile", b""))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    task = parser.add_mutually_exclusive_group(required=True)
    task.add_argument("--crop", type=int, nargs=4, metavar=("LEFT", "TOP", "RIGHT", "BOTTOM"))
    task.add_argument("--width", type=int)
    args = parser.parse_args()
    if args.crop:
        crop_plate(args.source, args.output, args.crop)
    else:
        responsive_plate(args.source, args.output, args.width)

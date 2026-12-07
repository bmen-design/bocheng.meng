"""Render the selected original plates on the M+STYLE column grid."""
from urllib.parse import quote
from xml.etree import ElementTree as ET

from png_alpha import MATTE, png_needs_matte

# The CSS collapses three columns to one, and four columns to two, on phones.
IMAGE_SIZES = {
    "span-4": "100vw",
    "span-2": "(max-width: 679px) 100vw, 50vw",
    "span-3up": "(max-width: 679px) 100vw, (max-width: 840px) 50vw, 34vw",
    "span-4up": "(max-width: 399px) 100vw, (max-width: 840px) 50vw, 25vw",
}


def gallery_rows(section, project, media, directory):
    for row in section["rows"]:
        span = row["span"]
        gallery = ET.Element("div", {"class": f"case-gallery case-pair {span}"})
        for plate in row["plates"]:
            file = plate["file"]
            record = media[file]
            width, height = record["width"], record["height"]
            figure = ET.SubElement(gallery, "figure")
            transparent = png_needs_matte(directory / file, record["sha256"])
            treatment = "plate-frame-light" if transparent else plate["frame"]
            classes = ["case-plate", treatment]
            if transparent:
                classes.append("plate-transparent")
            if width < 900:
                classes.append("plate-capped")
            if height > 3 * width:
                classes.append("plate-scroll")
            style = f"--plate-width: {width}px"
            if treatment != "plate-bleed":
                style += "; --plate-background: " + (MATTE if transparent else plate["color"])
            frame = ET.SubElement(figure, "div", {"class": " ".join(classes), "style": style})
            attrs = {"src": "/library/" + project["slug"] + "/" + quote(file),
                     "width": str(width), "height": str(height)}
            if record.get("kind") == "video":
                attrs.update(controls="", playsinline="", preload="metadata")
                ET.SubElement(frame, "video", {**attrs, "aria-label": plate["caption"]})
            else:
                attrs["alt"] = plate["caption"]
                attrs["loading"] = "eager" if section["id"] == "overview" and row is section["rows"][0] else "lazy"
                candidates = project["srcsets"].get(file, "")
                if record.get("renditions"):
                    candidates = ", ".join(
                        f"/library/{project['slug']}/{quote(variant['file'])} {variant['width']}w"
                        for variant in record["renditions"])
                if candidates:
                    largest = max(int(item.split()[-1][:-1]) for item in candidates.split(","))
                    if largest < width:
                        candidates += f", {attrs['src']} {width}w"
                    attrs.update(srcset=candidates, sizes=IMAGE_SIZES[span])
                ET.SubElement(frame, "img", attrs)
            ET.SubElement(figure, "figcaption").text = plate["caption"]
        yield gallery

"""Bind the English case manuscripts to the M+STYLE grid and chapter map."""
from html import escape, unescape
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from urllib.parse import quote
from xml.etree import ElementTree as ET

from case_layout import apply_layout
from shell import SHELL_STYLES, render_topbar

HERE = Path(__file__).resolve().parent
HAN = re.compile(r"[\u3400-\u9fff]")
MEDIA_LINK = re.compile(r"\[!\[.*?\]\(([^)]+)\)\]\(([^)]+)\)")
LINK = re.compile(r"\[([^\]]+)\]\(([^)]+)\)")
CHAPTER_ROW = re.compile(r"^\| ([^|]+) \|[^\n]*?\]\(([^/]+)/case-study\.md#[^)]+\) \| `([a-z0-9-]+)` \|$", re.M)
# Disclosures publish their contents directly. The original document links in
# the manuscripts already provide a destination for each omitted PDF viewer.
OMITTED_HTML = re.compile(
    r"</?details\b[^>]*>|<(?:summary|object)\b[^>]*/>|<(summary|object)\b[^>]*>.*?</\1\s*>",
    re.IGNORECASE | re.DOTALL,
)
FILM_CAPTIONS = {
    "01-mars-travel-film": "The Red Pack concept film follows the plant and its suitcase on the journey to Mars.",
    "suitcase-turntable": "The 3D turntable shows how the suitcase shell, growing module and transparent panel fit together.",
    "04-posters-in-motion": "Two station displays show the sound-generated posters in motion.",
}


def english(value):
    """Manuscripts use both English/Chinese and Chinese/English pairs."""
    value = value.strip()
    if not HAN.search(value):
        return value
    for delimiter in re.finditer(r"\s*/\s+", value):
        before, after = value[:delimiter.start()], value[delimiter.end():]
        if before and not HAN.search(before):
            return before
        if after and not HAN.search(after):
            return after
    return ""


def inline(value):
    value = escape(value, quote=False)
    value = re.sub(r"\*\*(.+?)\*\*", r"\1", value)
    value = re.sub(r"\*(.+?)\*", r"<em>\1</em>", value)
    return re.sub(r"`([^`]+)`", r"<code>\1</code>", value)


class Manuscript(HTMLParser):
    """Project the authored Markdown and embedded HTML onto English components."""

    def __init__(self, project, library):
        super().__init__()
        self.slug = project["slug"]
        self.srcsets = project.get("srcsets", {})
        self.labels = json.loads((HERE / "image-labels.json").read_text()).get(self.slug, {})
        source = json.loads((library / project["provenance"]).read_text())
        self.media = {entry["file"]: entry for entry in source["media"]}
        self.output = []
        self.svg_depth = 0
        self.referenced_originals = set()

    def url(self, path):
        if not path.startswith(("images/", "sources/")) or ".." in path:
            raise ValueError(f"Unexpected case asset {path!r}")
        return "/library/" + self.slug + "/" + quote(path, safe="/#=")

    def image(self, path, attributes=None):
        item = self.media[path]
        alt = item.get("caption_en") or self.labels[path]
        responsive = ""
        if path in self.srcsets:
            responsive = f' srcset="{escape(self.srcsets[path])}" sizes="auto, 100vw"'
        width = (attributes or {}).get("width", "")
        dimensions = ""
        if width.isdecimal() and int(width) < item["width"]:
            dimensions = f' data-image-layout="native" style="--original-width:{int(width)}px"'
        return (f'<img class="case-image" src="{self.url(path)}"{responsive}{dimensions} alt="{escape(alt)}" '
                f'loading="lazy" decoding="async" width="{int(item["width"])}" height="{int(item["height"])}" />')

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "svg":
            self.svg_depth += 1
            return
        if self.svg_depth:
            # A legacy clipped viewport can reference the same original more
            # than once. Only the underlying raster belongs in the gallery.
            if tag == "image" and attrs.get("href"):
                path = attrs["href"]
                self.referenced_originals.add(self.url(path))
                self.output.append(self.image(path))
            return
        if tag == "img":
            self.output.append(self.image(attrs["src"], attrs))
            return
        if tag == "a":
            return
        if tag not in {"p", "div", "figure", "figcaption", "video"}:
            raise ValueError(f"Unexpected manuscript element {tag}")
        properties = {}
        for name, value in attrs.items():
            if name == "src":
                properties[name] = self.url(value)
            elif name in {"aria-label", "title"}:
                label = english(value)
                if label:
                    properties[name] = label
            elif name in {"width", "height", "align", "controls", "playsinline", "preload", "type"}:
                properties[name] = value or ""
        if tag == "div" and "display:grid" in attrs.get("style", ""):
            properties["class"] = "case-pair"
            properties["data-layout"] = "comparison"
            properties["data-layout-source"] = "html"
            properties["data-narrow-layout"] = "stack"
            if "align-items:center" in attrs["style"]:
                properties["class"] += " align-center"
        if tag == "video":
            properties["aria-label"] = FILM_CAPTIONS[Path(attrs["src"]).stem]
        attributes = "".join(f' {name}="{escape(value)}"' for name, value in properties.items())
        self.output.append(f"<{tag}{attributes}>")

    def handle_endtag(self, tag):
        if tag == "svg":
            self.svg_depth -= 1
        elif not self.svg_depth and tag not in {"img", "a"}:
            self.output.append(f"</{tag}>")

    def handle_data(self, data):
        if not self.svg_depth:
            self.output.append(escape(english(data), quote=False))

    def render_block(self, body):
        self.output = []
        self.referenced_originals.clear()
        lines = iter(OMITTED_HTML.sub("", body).splitlines())
        for raw in lines:
            line = raw.strip()
            if not line or line == "---" or line.startswith("#"):
                continue
            if line.startswith("<!--"):
                note = line.removeprefix("<!--")
                while "-->" not in note:
                    note += " " + next(lines)
                self.output.append("<gallery-note>" + escape(note.split("-->", 1)[0].strip()) + "</gallery-note>")
                continue
            if self.svg_depth:
                self.feed(line)
                continue
            if line.startswith("<pre"):
                # Keep the original English excerpt, line breaks and character entities.
                snippet = line.split(">", 1)[1]
                while "</pre>" not in snippet:
                    snippet += "\n" + next(lines)
                self.output.append("<pre>" + escape(unescape(snippet.split("</pre>")[0])) + "</pre>")
            elif line.startswith("<"):
                self.feed(line)
            elif line.startswith("|"):
                table = [line]
                for extra in lines:
                    if not extra.strip():
                        break
                    table.append(extra)
                if not table[0].startswith("| 维度"):
                    self.output.append(self.table(table))
            elif MEDIA_LINK.fullmatch(line):
                path, _ = MEDIA_LINK.fullmatch(line).groups()
                self.output.append(self.image(path))
            elif line.startswith("["):
                links = [f'<a href="{self.url(target)}">{inline(english(label))}</a>'
                         for label, target in LINK.findall(line)]
                self.output.append('<p class="case-source">' + ' · '.join(links) + '</p>')
            else:
                self.paragraph(line)
        root = ET.fromstring("<article>" + "\n".join(self.output) + "</article>")
        if self.referenced_originals:
            self.consolidate_originals(root)
        for figure in root.iter("figure"):
            caption = figure.find("figcaption")
            if caption is not None:
                figure.remove(caption)
                figure.append(caption)
        self.group_gallery(root)
        return root

    def consolidate_originals(self, root):
        """Keep one full original per former crop source in this chapter."""
        parents = {child: parent for parent in root.iter() for child in parent}
        first = {}
        for image in list(root.iter("img")):
            src = image.get("src")
            if src not in self.referenced_originals:
                continue
            parent = parents[image]
            if src not in first:
                first[src] = parent
                continue
            parent.remove(image)
            caption = parent.find("figcaption")
            previous = first[src].find("figcaption")
            if parent is not first[src] and caption is not None and previous is not None:
                previous.text = "".join(previous.itertext()).strip() + ". " + "".join(caption.itertext()).strip()
                parent.remove(caption)

        for parent in reversed(list(root.iter())):
            for child in list(parent):
                if child.tag in {"div", "figure", "p"} and not len(child) and not (child.text or "").strip():
                    parent.remove(child)

    def group_gallery(self, container):
        """Keep continuous illustrated passages together, including their shared caption."""
        original = list(container)
        container[:] = []
        group = None
        note = ""
        annotated = []
        for child in original:
            if child.tag == "gallery-note":
                note = child.text or ""
                group = None
                continue
            if child.get("class") == "case-caption" and group is not None:
                child.tag = "figcaption"
                del child.attrib["class"]
                group.append(child)
                group = None
                continue
            artwork = any(item.tag in {"img", "video"} for item in child.iter())
            if artwork:
                if group is None:
                    group = ET.SubElement(container, "figure", {"class": "case-gallery"})
                    annotated.append((group, note))
                    note = ""
                group.append(child)
            else:
                group = None
                container.append(child)
        for gallery, directive in annotated:
            apply_layout(gallery, directive, self.slug)

    @staticmethod
    def table(lines):
        rows = []
        for index, line in enumerate(lines):
            if index == 1:
                continue
            tag = "td" if index else "th"
            cells = [f"<{tag}>{inline(english(cell))}</{tag}>" for cell in line.strip("|").split("|")]
            rows.append("<tr>" + "".join(cells) + "</tr>")
        return "<table>" + "".join(rows) + "</table>"

    def paragraph(self, line):
        caption = line.startswith("*") and not line.startswith("**") and line.endswith("*")
        label = english(line[1:-1] if caption else line)
        if not label:
            return
        if label.startswith("- "):
            label = inline(label[2:])
            if self.output and self.output[-1].endswith("</li></ul>"):
                self.output[-1] = self.output[-1][:-5] + f"<li>{label}</li></ul>"
            else:
                self.output.append(f"<ul><li>{label}</li></ul>")
        else:
            markup = inline(label)
            # The Moon manuscript credits NASA in English with its URL on the paired line.
            for anchor, target in LINK.findall(line):
                if target.startswith("https://") and (name := english(anchor).removeprefix("NASA · ")) in label:
                    markup = markup.replace(escape(name), f'<a href="{escape(target)}">{escape(name)}</a>', 1)
            attr = ' class="case-caption"' if caption else ''
            self.output.append(f"<p{attr}>{markup}</p>")


def elements_html(elements):
    return "".join(ET.tostring(element, encoding="unicode", method="html") for element in elements)


def chapter_body(elements):
    """Place prose and figure sequences on the template's gallery grid."""
    grid = ET.Element("div", {"class": "case-body c-ilWcXl c-ilWcXl-cPxgeA-layout-2-up virtuoso-grid-list"})
    prose = None
    for element in elements:
        if element.tag == "figure":
            prose = None
            grid.append(element)
        else:
            if prose is None:
                prose = ET.SubElement(grid, "div", {"class": "c-gBwTof"})
            prose.append(element)
    return elements_html([grid]) if len(grid) else ""


def info_grid(facts, intro):
    timeline = "".join(
        f'<div class="c-kEVfTm"><dt class="c-lgwVNZ c-gCmjmW"><div class="c-PJLV">{key.title()}</div></dt>'
        f'<dd class="c-lgwVNZ c-gCmjmW"><div class="c-PJLV">{escape(facts[key])}</div></dd></div>'
        for key in ("started", "length"))
    fields = "".join(
        f'<div class="PJLV c-cUoLFD"><div class="c-lgwVNZ c-gpJXAo">{key.title()}</div>'
        f'<p class="project-detail-value">{escape(facts[key])}</p></div>'
        for key in ("client", "role", "tools"))
    return f"""
<div class="c-ilWcXl c-ilWcXl-ieJbTfQ-css">
  <div class="PJLV c-cUoLFD"><div class="c-lgwVNZ c-gpJXAo">Info</div>
    <div class="PJLV PJLV-ijVENBK-css">
      <div class="c-gBwTof c-lgwVNZ c-lgwVNZ-gyaQWK-size-xs">{intro}</div>
      <div class="PJLV PJLV-iiznLxA-css"><dl class="PJLV PJLV-icXqJcN-css project-facts">{timeline}</dl></div>
    </div>
  </div>{fields}
</div>"""


def render_case(project, library):
    slug = project["slug"]
    title = escape(project["title"])
    source = (library / project["case_study"]).read_text()
    chapters = [(label, anchor) for label, project_slug, anchor in
                CHAPTER_ROW.findall((library / "项目侧栏索引.md").read_text()) if project_slug == slug]
    preface, *bodies = re.split(r"^## [^\n]+$", source, flags=re.M)
    if len(chapters) != len(bodies) or not chapters or chapters[0][1] != "overview":
        raise ValueError(f"Chapter index and manuscript disagree for {slug}")
    _, _, lead = preface.split("\n", 2)
    reader = Manuscript(project, library)
    sections = []
    for (label, anchor), body in zip(chapters, bodies):
        content = reader.render_block(body)
        heading_id = anchor
        if anchor == "overview":
            heading_id = "case-title"
            heading = (f'<div class="c-dUFvmU"><header class="c-lgwVNZ c-lgwVNZ-Oovis-size-2xl c-lgwVNZ-idbzpDl-css">'
                       f'<h1 class="PJLV c-eogPdn c-eogPdn-jAkmBv-active-true" id="{heading_id}">{title}</h1></header></div>')
            intro = elements_html(element for element in content if element.tag != "figure")
            artwork = [*reader.render_block(lead), *(element for element in content if element.tag == "figure")]
            block = (heading + '<div class="c-cCfVEt c-cCfVEt-iEswfp-css"></div>'
                     + info_grid(project["header_facts"], intro)
                     + '<div class="c-cCfVEt c-cCfVEt-ikYthgw-css"></div>' + chapter_body(artwork))
        else:
            block = (f'<div class="PJLV c-cUoLFD"><h2 id="{anchor}" data-chapter-heading tabindex="-1" '
                     f'class="c-lgwVNZ c-gpJXAo">{escape(label)}</h2></div>' + chapter_body(content))
        sections.append(f'<section data-case-section class="PJLV c-dDmWjQ" data-chapter-id="{anchor}" '
                        f'data-chapter-title="{escape(label)}" aria-labelledby="{heading_id}">{block}</section>')
    return f"""<!doctype html>
<html lang="en" class="t-jffJHW"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} — Bocheng Meng</title><link rel="icon" href="/m-style/favicon.ico">
{SHELL_STYLES}
<link rel="stylesheet" href="/site/case.css"><link rel="stylesheet" href="/site/case-gallery.css">
<script type="module" src="/site/case-layers.js"></script>
<script type="module" src="/site/case-hero.js"></script>
</head><body><div id="__next">
{render_topbar(project["title"], project["navigation"])}
<main id="overview" data-case-study tabindex="-1">
  <iframe id="chapter-map" data-case-map data-case-backdrop inert aria-hidden="true" title="{title} — Chapter map"
    src="/case-study-nodes/maps/{slug}.html?backdrop=1"></iframe>
  <div class="case-hero" data-hero-stage><iframe data-project-hero tabindex="-1"
    src="/site/hero-frame.html?project={slug}" title="{title} project network"></iframe></div>
  {'<div data-reveal-window aria-hidden="true"></div>'.join(sections)}
</main>
</div></body></html>"""

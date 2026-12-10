"""Bind the English case manuscripts to the M+STYLE grid and chapter map."""
from html import escape
import json
from pathlib import Path
import re
from xml.etree import ElementTree as ET

from case_layout import gallery_rows
from shell import SHELL_STYLES, render_topbar

HERE = Path(__file__).resolve().parent
CHAPTER_ROW = re.compile(r"^\| ([^|]+) \|[^\n]*?\]\(([^/]+)/case-study\.md#[^)]+\) \| `([a-z0-9-]+)` \|$", re.M)


def elements_html(elements):
    return "".join(ET.tostring(element, encoding="unicode", method="html") for element in elements)


def chapter_body(elements):
    """Place prose and figure sequences on the template's gallery grid."""
    grid = ET.Element("div", {"class": "case-body c-ilWcXl c-ilWcXl-cPxgeA-layout-2-up virtuoso-grid-list"})
    prose = None
    for element in elements:
        if element.tag != "p":
            prose = None
            grid.append(element)
        else:
            if prose is None:
                prose = ET.SubElement(grid, "div", {"class": "c-gBwTof"})
            prose.append(element)
    return elements_html([grid]) if len(grid) else ""


def info_grid(facts, intro, *, compact_facts=False):
    detail_keys = ("client", "role", "tools")
    row_keys = ("started", "length") + (detail_keys if compact_facts else ())
    rows = []
    for key in row_keys:
        compact = " data-compact-fact" if key in detail_keys else ""
        rows.append(
            f'<div class="c-kEVfTm"{compact}><dt class="c-lgwVNZ c-gCmjmW"><div class="c-PJLV">{key.title()}</div></dt>'
            f'<dd class="c-lgwVNZ c-gCmjmW"><div class="c-PJLV">{escape(facts[key])}</div></dd></div>')
    expanded = " data-expanded-fact" if compact_facts else ""
    fields = "".join(
        f'<div class="PJLV c-cUoLFD"{expanded}><div class="c-lgwVNZ c-gpJXAo">{key.title()}</div>'
        f'<p class="project-detail-value">{escape(facts[key])}</p></div>'
        for key in detail_keys)
    return f"""
<div class="c-ilWcXl c-ilWcXl-ieJbTfQ-css">
  <div class="PJLV c-cUoLFD"><div class="c-lgwVNZ c-gpJXAo">Info</div>
    <div class="PJLV PJLV-ijVENBK-css">
      <div class="c-gBwTof c-lgwVNZ c-lgwVNZ-gyaQWK-size-xs">{intro}</div>
      <div class="PJLV PJLV-iiznLxA-css"><dl class="PJLV PJLV-icXqJcN-css project-facts">{"".join(rows)}</dl></div>
    </div>
  </div>{fields}
</div>"""


def layout_sample():
    return json.loads((HERE / "case-sample.json").read_text())


def placeholder_rows(section):
    for row in section["rows"]:
        paired_details = row.get("paired_details", False)
        classes = "case-gallery case-pair " + row["span"]
        gallery = ET.Element("div", {"class": classes + (" case-detail-gallery" if paired_details else "")})
        for index, caption in enumerate(row["captions"]):
            figure = ET.SubElement(gallery, "figure")
            ET.SubElement(figure, "div", {"class": "case-placeholder", "aria-hidden": "true"})
            figcaption = ET.SubElement(figure, "figcaption")
            if paired_details and index < 2:
                side = ET.SubElement(figcaption, "span", {"class": "case-caption-side"})
                side.text = "left: " if index % 2 == 0 else "right: "
                ET.SubElement(figcaption, "span", {"data-caption-text": ""}).text = caption
            else:
                figcaption.text = caption
        yield gallery


def render_case(project, library, *, layout_study=False):
    slug = project["slug"]
    if layout_study:
        sample = layout_sample()
        title_text, facts = sample["title"], sample["facts"]
        editorial = sample["sections"]
        chapters = [(section["label"], section["id"]) for section in editorial]
        map_src = "/site/layout-map.html"
        hero_src = "/editions-map/index.html"
    else:
        title_text, facts = project["title"], project["header_facts"]
        catalogue = json.loads((library / project["provenance"]).read_text())
        media = {record["file"]: record for record in catalogue["media"]}
        chapters = [(label, anchor) for label, project_slug, anchor in
                    CHAPTER_ROW.findall((library / "项目侧栏索引.md").read_text()) if project_slug == slug]
        editorial = json.loads((HERE / "case-editorial" / (slug + ".json")).read_text())
        map_src = f"/case-study-nodes/maps/{slug}.html?backdrop=1"
        hero_src = f"/site/hero-frame.html?project={slug}"
    title = escape(title_text)
    if not chapters or chapters[0][1] != "overview" or [s["id"] for s in editorial] != [a for _, a in chapters]:
        raise ValueError(f"Editorial chapters disagree with the sidebar index for {slug}")
    sections = []
    for (label, anchor), section in zip(chapters, editorial):
        paragraphs = []
        for text in section["paragraphs"]:
            paragraph = ET.Element("p")
            paragraph.text = text
            paragraphs.append(paragraph)
        artwork = list(placeholder_rows(section) if layout_study else
                       gallery_rows(section, project, media, library / slug))
        heading_id = anchor
        if anchor == "overview":
            heading_id = "case-title"
            heading = (f'<div class="c-dUFvmU"><header class="c-lgwVNZ c-lgwVNZ-Oovis-size-2xl c-lgwVNZ-idbzpDl-css">'
                       f'<h1 class="PJLV c-eogPdn c-eogPdn-jAkmBv-active-true" id="{heading_id}">{title}</h1></header></div>')
            intro = elements_html(paragraphs)
            block = (heading + '<div class="c-cCfVEt c-cCfVEt-iEswfp-css"></div>'
                     + info_grid(facts, intro, compact_facts=layout_study)
                     + '<div class="c-cCfVEt c-cCfVEt-ikYthgw-css"></div>' + chapter_body(artwork))
        else:
            heading = (f'<div class="PJLV c-cUoLFD"><h2 id="{anchor}" data-chapter-heading tabindex="-1" '
                       f'class="c-lgwVNZ c-gpJXAo">{escape(label)}</h2></div>')
            if layout_study:
                block = (f'<div class="study-chapter-copy">{heading}{chapter_body(paragraphs)}</div>'
                         + chapter_body(artwork))
            else:
                block = heading + chapter_body([*paragraphs, *artwork])
        sections.append(f'<section data-case-section class="PJLV c-dDmWjQ" data-chapter-id="{anchor}" '
                        f'data-chapter-title="{escape(label)}" aria-labelledby="{heading_id}">{block}</section>')
    hero_input = f'data-home-project="{slug}"' if layout_study else 'tabindex="-1"'
    hero_routes = '\n<script type="module" src="/site/home-route.js"></script>' if layout_study else ''
    study_assets = ('<link rel="stylesheet" href="/site/study-stack.css">'
                    '<script type="module" src="/site/study-stack.js"></script>') if layout_study else ''
    return f"""<!doctype html>
<html lang="en" class="t-jffJHW"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} — Bocheng Meng</title><link rel="icon" href="/m-style/favicon.ico">
{SHELL_STYLES}
<link rel="stylesheet" href="/site/case.css"><link rel="stylesheet" href="/site/case-gallery.css">{study_assets}
<script type="module" src="/site/case-layers.js"></script>
<script type="module" src="/site/case-hero.js"></script>{hero_routes}
</head><body><div id="__next">
{render_topbar(title_text, project["navigation"])}
<main id="overview" data-case-study{" data-layout-study" if layout_study else ""} tabindex="-1">
  <iframe id="chapter-map" data-case-map data-case-backdrop inert aria-hidden="true" title="{title} — Chapter map"
    src="{map_src}"></iframe>
  <div class="case-hero" data-hero-stage><iframe data-project-hero {hero_input}
    src="{hero_src}" title="{escape(project["title"])} project network"></iframe></div>
  {'<div data-reveal-window aria-hidden="true"></div>'.join(sections)}
</main>
</div></body></html>"""

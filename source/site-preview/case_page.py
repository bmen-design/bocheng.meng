"""Bind the English case manuscripts to the M+STYLE grid and chapter map."""
from html import escape
import json
from pathlib import Path
import re
from xml.etree import ElementTree as ET

from case_layout import file_names, gallery_rows
from shell import SHELL_STYLES, render_topbar

HERE = Path(__file__).resolve().parent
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


def info_grid(facts, intro):
    rows = []
    for key, value in facts:
        rows.append(
            f'<div class="c-kEVfTm"><dt class="c-lgwVNZ c-gCmjmW"><div class="c-PJLV">{escape(key)}</div></dt>'
            f'<dd class="c-lgwVNZ c-gCmjmW"><div class="c-PJLV">{escape(value)}</div></dd></div>')
    return f"""
<div class="c-ilWcXl c-ilWcXl-ieJbTfQ-css">
  <div class="PJLV c-cUoLFD"><div class="c-lgwVNZ c-gpJXAo">Info</div>
    <div class="PJLV PJLV-ijVENBK-css">
      <div class="c-gBwTof c-lgwVNZ c-lgwVNZ-gyaQWK-size-xs">{intro}</div>
      <div class="PJLV PJLV-iiznLxA-css"><dl class="PJLV PJLV-icXqJcN-css project-facts">{"".join(rows)}</dl></div>
    </div>
  </div>
</div>"""


def article(slug):
    raw = (HERE / 'articles' / f'{slug}.json').read_text()
    if re.search(r'[;—]', raw):
        raise ValueError(f'Check punctuation in {slug}')
    story = json.loads(raw)
    media = json.loads((HERE / 'art' / slug / 'index.json').read_text())
    sections = story['sections']
    anchors = [s['id'] for s in sections]
    if (len(anchors) < 2 or anchors[0] != 'overview' or len(set(anchors)) != len(anchors)
            or not all(re.fullmatch('[a-z][a-z0-9-]*', x) for x in anchors)):
        raise ValueError(f'Invalid chapter identifiers in {slug}')
    used = set()
    for section in sections:
        if not section['label'].strip() or not section['paragraphs'] or not section['rows']:
            raise ValueError(f'Incomplete section in {slug}')
        for row in section['rows']:
            for image in row:
                key = image['art']
                if not image['alt'].strip() or key in used:
                    raise ValueError(f'Check description or duplicate artwork in {slug}/{key}')
                used.add(key)
                for version in ('mobile', 'compact'):
                    if image.get(version):
                        used.add(image[version])
                if 'link' in image:
                    used.add(image['link'][1])
                if 'poster' in media[key]:
                    used.add(media[key]['poster'])
    return story, {key: media[key] for key in sorted(used)}


def artwork(slug):
    _, media = article(slug)
    for plate in media.values():
        for name in file_names(plate):
            if not re.fullmatch(r'[a-z0-9-]+\.(webp|svg|mp4)', name):
                raise ValueError(f'Invalid public asset name {name}')
            path = HERE / 'art' / slug / name
            if not path.is_file() or path.is_symlink():
                raise ValueError(f'Missing artwork {path}')
            yield f'{slug}/{name}'


def paragraph_html(text):
    p = ET.Element('p')
    parts = re.split(r'\[([^\]]+)\]\((https://[^\s)]+|/work/[a-z0-9-]+/)\)', text)
    p.text = parts[0]
    for title, href, tail in zip(parts[1::3], parts[2::3], parts[3::3]):
        external = {'rel': 'noopener', 'target': '_blank'} if href.startswith('https://') else {}
        link = ET.SubElement(p, 'a', {'href': href, **external})
        link.text = title
        link.tail = tail
    return p


def render_case(project):
    slug, title_text = project['slug'], project['title']
    title = escape(title_text)
    story, media = article(slug)
    facts = story['facts']
    map_src = f'/site/{slug}-map.html'
    sections = []
    for section in story['sections']:
        label, anchor = section['label'], section['id']
        paragraphs = [paragraph_html(text) for text in section['paragraphs']]
        artwork = list(gallery_rows(section, slug, media))
        heading_id = anchor
        if anchor == "overview":
            heading_id = "case-title"
            heading = (f'<div class="c-dUFvmU"><header class="c-lgwVNZ c-lgwVNZ-Oovis-size-2xl c-lgwVNZ-idbzpDl-css">'
                       f'<h1 class="PJLV c-eogPdn c-eogPdn-jAkmBv-active-true" id="{heading_id}">{title}</h1></header></div>')
            intro = elements_html(paragraphs)
            block = (heading + '<div class="c-cCfVEt c-cCfVEt-iEswfp-css"></div>'
                     + info_grid(facts, intro)
                     + '<div class="c-cCfVEt c-cCfVEt-ikYthgw-css"></div>' + chapter_body(artwork))
        else:
            heading = (f'<div class="PJLV c-cUoLFD"><h2 id="{anchor}" data-chapter-heading tabindex="-1" '
                       f'class="c-lgwVNZ c-gpJXAo">{escape(label)}</h2></div>')
            block = (f'<div class="study-chapter-copy">{heading}{chapter_body(paragraphs)}</div>'
                     + chapter_body(artwork))
        sections.append(f'<section data-case-section class="PJLV c-dDmWjQ" data-chapter-id="{anchor}" '
                        f'data-chapter-title="{escape(label)}" aria-labelledby="{heading_id}">{block}</section>')
    description = escape(''.join(paragraph_html(story['sections'][0]['paragraphs'][0]).itertext()))
    return f"""<!doctype html>
<html lang="en" class="t-jffJHW"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="{description}">
<title>{title} · Bocheng Meng</title><link rel="icon" href="/m-style/favicon.ico">
{SHELL_STYLES}
<link rel="stylesheet" href="/site/case.css"><link rel="stylesheet" href="/site/case-gallery.css"><link rel="stylesheet" href="/site/study-stack.css"><script type="module" src="/site/study-stack.js"></script>
<script type="module" src="/site/case-layers.js"></script>
<script type="module" src="/site/case-hero.js"></script>
<script type="module" src="/site/home-route.js"></script>
</head><body><div id="__next">
{render_topbar(title_text, project["navigation"])}
<main id="overview" data-case-study data-layout-study data-project="{slug}" tabindex="-1">
  <iframe id="chapter-map" data-case-map data-case-backdrop inert aria-hidden="true" title="{title} · Chapter map"
    src="{map_src}"></iframe>
  <div class="case-hero" data-hero-stage><iframe data-project-hero data-home-project="{slug}"
    src="/editions-map/index.html" title="{escape(project["title"])} project network"></iframe></div>
  {'<div data-reveal-window aria-hidden="true"></div>'.join(sections)}
</main>
</div></body></html>"""

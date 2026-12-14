"""Place the manuscripts on the portfolio's reading grid."""
from html import escape
from pathlib import Path
import re
from xml.etree import ElementTree as ET

from case_layout import inline, manuscript
from section_titles import TITLES
from shell import SHELL_STYLES, render_topbar

ROOT = Path(__file__).resolve().parents[1] / "Case Study 重做"
FOLDERS = {
    "bull-user-echo": "Bull User Echo",
    "john-cage": "John Cage 4′33″",
    "ldtx": "Beijing Dance LDTX",
    "novoprotein-identity": "Novoprotein · Visual Identity",
    "novoprotein-web": "Novoprotein · Homepage Design",
    "optech-museum": "Optech Museum",
    "the-moon-zine": "The Moon Zine",
    "the-red-pack": "The Red Pack",
    "urban-interactions": "Urban Interactions, UABB",
    "uxtester": "uxoffice® · uxtester",
}


def plain(node):
    return ''.join(node.itertext())


def html(nodes):
    return ''.join(ET.tostring(node, encoding='unicode', method='html') for node in nodes)


def article(slug):
    nodes, files = manuscript(ROOT / FOLDERS[slug], slug)
    heading, lead, *blocks = nodes
    if heading.tag != 'h1' or lead.tag != 'p' or any(node.tag == 'h1' for node in blocks):
        raise ValueError(f'Check title and introduction in {slug}')
    intro, sections = [], []
    body = intro
    for node in blocks:
        if node.tag in ('h2', 'h3', 'h4'):
            short = TITLES.get(slug, {}).get(plain(node))
            if short:
                node = inline(ET.Element(node.tag), short)
        if node.tag == 'h2':
            # Keep published fragment links stable when omitting a "01 · " prefix.
            anchor = re.sub('[^a-z0-9]+', '-', plain(node).lower()).strip('-')
            if not anchor or anchor == 'overview' or any(s['id'] == anchor for s in sections):
                anchor = f'chapter-{len(sections)+1}-{anchor}'
            if node.text:
                node.text = re.sub(r'^[0-9]{2}\s*·\s+', '', node.text)
            label = plain(node)
            body = []
            sections.append({'id': anchor, 'label': label, 'heading': node, 'body': body})
        else:
            body.append(node)
    if not sections or any(not s['body'] for s in sections):
        raise ValueError(f'Empty chapter in {slug}')
    return {'title': plain(heading), 'heading': heading, 'lead': lead, 'intro': intro,
            'sections': sections}, files


def artwork(slug):
    return article(slug)[1]


def render_case(project):
    slug = project['slug']
    story, _ = article(slug)
    title = escape(story['title'])
    description = escape(plain(story['lead']))
    h1 = story['heading']
    h1.attrib.update({'id': 'case-title', 'class': 'PJLV c-eogPdn c-eogPdn-jAkmBv-active-true'})
    sections = [f"""
<section data-case-intro class="PJLV c-dDmWjQ" data-chapter-id="overview" aria-labelledby="case-title">
  <div class="c-dUFvmU"><header class="c-lgwVNZ c-lgwVNZ-Oovis-size-2xl c-lgwVNZ-idbzpDl-css">{html([h1])}</header></div>
  <div class="study-info c-cUoLFD"><div class="c-lgwVNZ c-gpJXAo" data-info-label>Info</div>
    <div class="c-gBwTof">{html([story['lead']])}</div>
  </div>
  <div class="case-body c-gBwTof">{html(story['intro'])}</div>
</section>"""]
    for section in story['sections']:
        heading, anchor = section['heading'], section['id']
        heading.attrib.update({'id': anchor, 'data-chapter-heading': '', 'tabindex': '-1',
                               'class': 'c-lgwVNZ c-gpJXAo'})
        # Keep the heading's original inline formatting across breakpoint changes.
        run = ET.Element('span')
        run.text, heading.text = heading.text, None
        run.extend(list(heading))
        heading[:] = [run]
        sections.append(f"""
<section data-case-section class="PJLV c-dDmWjQ" data-chapter-id="{anchor}"
         data-chapter-title="{escape(section['label'])}" aria-labelledby="{anchor}">
  <div class="study-chapter-copy c-cUoLFD">{html([heading])}</div>
  <div class="case-body c-gBwTof">{html(section['body'])}</div>
</section>""")
    return f"""<!doctype html>
<html lang="en" class="t-jffJHW"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="{description}">
<title>{title} · Bocheng Meng</title><link rel="icon" href="/m-style/favicon.ico">
{SHELL_STYLES}
<link rel="stylesheet" href="/site/case.css"><link rel="stylesheet" href="/site/case-gallery.css"><link rel="stylesheet" href="/site/study-stack.css"><script type="module" src="/site/study-stack.js"></script>
<script type="module" src="/site/case-layers.js"></script>
<script type="module" src="/site/case-hero.js"></script>
<script type="module" src="/site/home-route.js"></script>
<script type="module" src="/site/case-zoom.js"></script>
</head><body><div id="__next">
{render_topbar(story['title'], project["navigation"])}
<main id="overview" data-case-study data-layout-study data-project="{slug}" tabindex="-1">
  <iframe id="chapter-map" data-case-map data-case-backdrop inert aria-hidden="true" title="{title} · Chapter map"
    src="/site/{slug}-map.html"></iframe>
  <div class="case-hero" data-hero-stage><iframe data-project-hero data-home-project="{slug}"
    src="/editions-map/index.html" title="{title} project network"></iframe></div>
{'<div data-reveal-window aria-hidden="true"></div>'.join(sections)}
</main>
</div></body></html>"""

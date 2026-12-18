"""Place the manuscripts on the portfolio's reading grid."""
from html import escape
import json
from pathlib import Path
import re
from xml.etree import ElementTree as ET

from case_layout import inline, manuscript
from art_direction import compose, place_reversed_signature
from section_titles import TITLES
from shell import SHELL_STYLES, render_topbar

ROOT = Path(__file__).resolve().parents[1] / "Case Study 重做"
STACK_INIT = Path(__file__).with_name('study-stack.js').read_text()
READER_INIT = Path(__file__).with_name('case-reading.js').read_text()
FACT_FIELDS = ('client', 'role', 'tools', 'started', 'length')
FACTS = json.loads(Path(__file__).with_name('header-facts.json').read_text(encoding='utf-8'))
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
        if node.tag == "hr":
            continue
        if node.tag in ('h2', 'h3', 'h4'):
            short = TITLES.get(slug, {}).get(plain(node))
            if short:
                node = inline(ET.Element(node.tag), short)
        if node.tag == 'h2':
            # Keep the original prefixes in published links. Only the map
            # displays numbers, in the current reading order.
            anchor = re.sub('[^a-z0-9]+', '-', plain(node).lower()).strip('-')
            if not anchor or anchor == 'overview' or any(s['id'] == anchor for s in sections):
                anchor = f'chapter-{len(sections)+1}-{anchor}'
            if node.text:
                node.text = re.sub(r'^(?:\d+\s*·|\d+\.|[IVX]+\.)\s+', '', node.text)
            label = plain(node)
            body = []
            sections.append({'id': anchor, 'label': label, 'heading': node, 'body': body})
        else:
            body.append(node)
    # The five Info rows replace the manuscript's opening summary in either format.
    if intro and intro[0].tag == 'table':
        intro.pop(0)
    context = f'{slug}/images/module-00-project-context.svg'
    if context in files:
        intro = [node for node in intro if node.find(f'.//img[@src="/art/{context}"]') is None]
        del files[context]
    if not sections or any(not s['body'] for s in sections):
        raise ValueError(f'Empty chapter in {slug}')
    intro = compose(intro, files, slug)
    for section in sections:
        section['body'] = compose(section['body'], files, slug)
    if slug == 'optech-museum':
        place_reversed_signature(intro, sections)
    return {'title': plain(heading), 'heading': heading, 'lead': lead, 'intro': intro,
            'sections': sections}, files


def artwork(slug):
    return article(slug)[1]


def project_facts(slug):
    facts = FACTS[slug]
    rows = []
    for key in FACT_FIELDS:
        value = facts[key]
        detail = escape(value) if value else '<span aria-label="Not recorded" title="Not recorded">–</span>'
        if key in ('tools', 'role') and value and ', ' in value:
            parts = value.split(', ')
            detail = ' '.join(f'<span class="study-phrase">{escape(part)}{"," if i + 1 < len(parts) else ""}</span>'
                              for i, part in enumerate(parts))
        rows.append(f'<div class="c-kEVfTm"><dt class="c-gCmjmW">{key.title()}</dt>'
                    f'<dd class="project-detail-value">{detail}</dd></div>')
    return '<dl class="study-facts">' + ''.join(rows) + '</dl>'


def render_case(project):
    slug = project['slug']
    story, _ = article(slug)
    title = escape(story['title'])
    description = escape(plain(story['lead']))
    # Resolve the same branch as the hero before its map has loaded.
    direction = project['navigation']['direction']['key']
    branch = {'digital-experiences': 'green', 'graphic-systems': 'blue'}[direction]
    h1 = story['heading']
    h1.attrib.update({'id': 'case-title', 'class': 'PJLV c-eogPdn c-eogPdn-jAkmBv-active-true'})
    # Keep a title's separator with the name when the left column narrows.
    prefix = re.match(r'^(.+?(?: ·|,)) ', h1.text or '')
    if prefix and not len(h1):
        name = ET.SubElement(h1, 'span', {'class': 'study-phrase'})
        name.text = prefix[1]
        name.tail = h1.text[len(name.text):]
        h1.text = None
    sections = [f"""
<section data-case-intro class="PJLV c-dDmWjQ" data-chapter-id="overview" aria-labelledby="case-title">
  <div class="c-dUFvmU"><header class="c-lgwVNZ c-lgwVNZ-Oovis-size-2xl c-lgwVNZ-idbzpDl-css">{html([h1])}</header></div>
  <div class="study-info c-cUoLFD"><div class="c-lgwVNZ c-gpJXAo" data-info-label>Info</div>
    <div class="c-gBwTof">{html([story['lead']])}</div>
    {project_facts(slug)}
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
<html lang="en" class="t-jffJHW" data-branch="{branch}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<script>
// Resolve the compact entrance before layout. Keep it on refresh and history traversal.
(() => {{
  const url = new URL(location.href);
  const key = {json.dumps(project['navigation']['skill']['key'])};
  const fromMap = (url.searchParams.get('via') ?? history.state?.via) === key;
  document.documentElement.toggleAttribute('data-from-map', fromMap);
  // A streamed article can arrive in multiple chunks. Never paint an
  // unfinished one-column rail. If loading is interrupted, fail open.
  document.documentElement.setAttribute('data-fitting', '');
  document.addEventListener('readystatechange', () => {{
    setTimeout(() => document.documentElement.removeAttribute('data-fitting'), 900);
  }}, {{once:true}});
  if (url.searchParams.has('via')) {{
    url.searchParams.delete('via');
    history.replaceState({{...history.state, via:fromMap ? key : null}}, '', url);
  }}
}})();
</script>
<meta name="description" content="{description}">
<title>{title} · Bocheng Meng</title><link rel="icon" href="/m-style/favicon.ico">
{SHELL_STYLES}
<link rel="stylesheet" href="/site/case.css"><link rel="stylesheet" href="/site/case-gallery.css"><link rel="stylesheet" href="/site/study-stack.css"><link rel="stylesheet" href="/site/study-diagrams.css">
<script type="module" src="/site/case-layers.js"></script>
<script type="module" src="/site/case-hero.js"></script>
</head><body class="case-page"><div id="__next">
{render_topbar(story['title'], project["navigation"], len(story["sections"]))}
<main id="overview" data-case-study data-layout-study data-project="{slug}" tabindex="-1">
  <iframe id="chapter-map" data-case-map data-case-backdrop inert aria-hidden="true" aria-label="{title} · Chapter map"
    src="/site/{slug}-map.html"></iframe>
  <div class="case-hero" data-hero-stage><iframe data-project-hero data-home-project="{slug}"
    src="/editions-map/index.html" aria-label="{title} project network"></iframe></div>
{'<div data-reveal-window aria-hidden="true"></div>'.join(sections)}
</main><script>(() => {{
{READER_INIT}
{STACK_INIT}
}})();</script>
</div></body></html>"""

"""Check the ten manuscripts, their display cuts, headings and linked media."""
from collections import Counter
from pathlib import Path
import re
from xml.etree import ElementTree as ET

from case_layout import block
from case_page import FOLDERS, ROOT, article, plain
from reading import reading_copy
from section_titles import TITLES


def check_sources():
    files = Counter()
    if set(TITLES) - set(FOLDERS):
        raise ValueError('Unknown project in section_titles.py')
    if {p.stem for p in (Path(__file__).parent / 'copy').glob('*.patch')} - set(FOLDERS):
        raise ValueError('Unregistered copy edits')
    for slug, name in FOLDERS.items():
        folder = ROOT / name
        source = folder / 'case-study.md'
        original = source.read_text(encoding='utf-8')
        display = reading_copy(source, slug)
        blocks = lambda text: [block(b) for b in re.split(r'\n\s*\n', text.strip())]
        base, current = blocks(original), blocks(display)
        # Keep the original structure, links, artwork descriptions and captions.
        def structure(nodes):
            return [(e.tag, e.get('href'), e.get('src'), e.get('alt'),
                     plain(e) if e.tag in {'h1','h2','h3','h4','a','figcaption','th'} else '')
                    for n in nodes for e in n.iter() if e.tag not in {'strong', 'em', 'code'}]
        if structure(base) != structure(current):
            raise ValueError(f'Unexpected content change for {slug}')
        labels = [plain(e) for e in base if e.tag in ('h2','h3','h4')]
        for full, short in TITLES.get(slug, {}).items():
            if labels.count(full) != 1 or not short.strip() or len(short.replace("`", "")) >= len(full):
                raise ValueError('Check the display title for ' + full)
        story, media = article(slug)
        if len(story['sections']) != sum(n.tag == 'h2' for n in base):
            raise ValueError(f'Check chapter count for {slug}')
        linked = {p for p in folder.rglob('*') if p.is_file() and not p.name.startswith('.')}
        if linked != {source, *media.values()}:
            raise ValueError(f'Unexpected files in {name}')
        files.update(p.suffix for p in linked)
        for path in media.values():
            if path.suffix == '.svg':
                svg = ET.parse(path).getroot()
                if not svg.get('viewBox') or any(n.tag.endswith(('script','foreignObject')) for n in svg.iter()):
                    raise ValueError(f'Invalid inline diagram content in {path.name}')
    totals = [files['.md'], files['.png'] + files['.jpg'], files['.svg'], files['.mp4']]
    if totals != [10, 146, 16, 3]:
        raise ValueError(f'Unexpected source counts: {totals}')
    print('Verified 10 source manuscripts, 146 raster images, 16 SVGs and 3 videos.')


def main():
    check_sources()
    return 0


if __name__ == '__main__':
    main()

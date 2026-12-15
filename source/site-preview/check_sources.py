"""Check the ten manuscripts, their display cuts, headings and linked media."""
from collections import Counter
from hashlib import sha256
from pathlib import Path
import re
from xml.etree import ElementTree as ET

from case_layout import block, manuscript
from case_page import FOLDERS, ROOT, article, plain
from reading import reading_copy
from section_titles import TITLES


# These are the only exceptions to the archived plate order. An empty tuple
# retires a plate, and None retains the source alongside a second original.
CONTEXT = 'module-00-project-context.svg'
PLATE_EDITS = {
    'the-red-pack': {'03-mars-migration-and-positioning.png': ('positioning.svg',)},
    'uxtester': {
        CONTEXT: (),
        '02-workspace-launcher.png': ('workspace-hover.png',),
        '03-scenario-task-editor.png': ('scenario-editor.png', 'task-outcome.svg'),
        '06-live-marking-focus-in-context.png': ('observation-log.png',),
        '15-iso-weighted-satisfaction.png': ('satisfaction-report.png', 'sample-score.svg'),
        '18-uxoffice-figma-system-canvas.png': ('workspace-overview.png',),
        '04-recruitment-and-matched-users.png': ('recruitment-criteria.png', None),
        '11-highlight-collection-and-export.png': ('highlight-clips.png',),
        '12-highlight-nondestructive-removal-spec.png': (),
        '16-report-export-and-preview.png': ('report-export-options.png', None),
    },
    'bull-user-echo': {
        CONTEXT: (),
        '02-kpi-focus-in-context.png': ('dashboard-metrics.png',),
        '03-dimension-and-wordcloud-states.png': ('sentiment-and-terms.png', None),
        '05-product-comparison-controls.png': ('comparison-controls.png',),
        '07-three-tier-progressive-drilldown.png': ('category-drilldown.png',),
        '08-review-comparison-and-safety-modal.png': ('review-topics.png', None),
        '09-alert-rule-builder.png': ('alert-setup-and-results.png', None),
        '10-alert-list-and-diagnostic.png': ('alert-setup-and-results.png',),
    },
    'optech-museum': {'08-optical-color-palette.png': ('palette.svg',)},
    'novoprotein-web': {CONTEXT: ()},
    'urban-interactions': {
        '14-soundwalk-app-user-flow.png': ('soundwalk.svg',),
        '04-p5js-circular-fft-sketch.png': (None, 'poster-set-dots-trim-1600.webp'),
        '05-p5js-linear-spectrum-sketch.png': (None, 'poster-set-lines-trim-1600.webp'),
    },
}
POSTERS = {
    'the-red-pack/mars-ppk-film.mp4': 'the-red-pack/images/01-martian-ppk-hero-still.jpg',
    'the-red-pack/modular-suitcase-motion.mp4': 'the-red-pack/images/suitcase-modules.jpg',
    'urban-interactions/bus-shelter-sound-posters.mp4': 'urban-interactions/images/07-bus-shelter-motion-still.png',
}
PLATES = Path(__file__).resolve().parent / 'plates'
PLATE_HASHES = {
    'the-red-pack/positioning.svg': '683a759de4ae05af298c3f755e624b1cd4b1135e8e50c7c4451dfae9a9190483',
    'optech-museum/palette.svg': 'b9bbfe06f171129da482dee6bcd2d41b659ca43385bc49537ff094727a170e78',
    'bull-user-echo/dashboard-metrics.png': '9c563b61ecdf3b7123d94fe64c8ec4ea8171b6a129f9219bfae8da2ba697d81d',
    'uxtester/workspace-overview.png': '654de970592b1a9b0390c1f86af48049b1b8fb73755371353005452137b13817',
    'uxtester/sample-score.svg': '3b8a68c60a05db64d3e8a33c17865e3bf2e4f5d8c98df99503246cdadde23e53',
    'uxtester/satisfaction-report.png': '4ae0c46acef556b4076f1153d7933c0b330ce0d741c65a766983bc02ae07c038',
    'uxtester/observation-log.png': '6397014414d26de406bef09212706b58f050e6a150a8596db04c2c42f4ec6e74',
    'uxtester/task-outcome.svg': '418ede30401af758aa19544ad05f6641443e66d38e0b913ff5f7d6b71b753daa',
    'urban-interactions/soundwalk.svg': 'f0bafe92a6915a946d0e4fa265df8f412d1094e358ba02500011ee6db40fffd2',
    'bull-user-echo/alert-setup-and-results.png': '7917bc961dcdaf60de01e7ccf79e16b5bf9c0f64bdf669d06852a07db60320e9',
    'bull-user-echo/category-drilldown.png': 'e4056f34fe51b865c63df0256962bc10ec1c4d7293da8a4750987eae50ed8317',
    'bull-user-echo/comparison-controls.png': 'c92fb9bacba527f664a03fbf58878abbea6cf63969d22fbfa1f56420d4cc740e',
    'bull-user-echo/review-topics.png': '36409704cfa7e6f6215bc21b52da28cdce33feb286f7e3f975fd682537d6ecbf',
    'bull-user-echo/sentiment-and-terms.png': '30c1bffed165674901b5c5538825dd08aaa10d4c7ee65b720fa5f877de999c39',
    # Frame at six seconds from modular-suitcase-motion.mp4.
    'the-red-pack/suitcase-modules.jpg': '43b38fb38c3a3accbcdd9650a4397456808083895a645f3b9bcddd77fe73da93',
    'urban-interactions/poster-set-dots-trim-1600.webp': 'b0cd8d85fddeebe726c4182a6e83756b6d09a5eec94b578850e6219626ec1a76',
    'urban-interactions/poster-set-lines-trim-1600.webp': '7028328b4927ed7b0f63b8d9a4409f6b011f8243f47a671340705637fdf54936',
    'uxtester/highlight-clips.png': '15ccd906054bec81d0290e3bc090499ab12953842e1c71608791c720eb7b3bd2',
    'uxtester/recruitment-criteria.png': '5701771f7c1bc79b7f4e23174e610bb1b27763b4f1824252ebf32c1bea474bf3',
    'uxtester/report-export-options.png': '405070c72d352dd593cc86fa69991651c807be853978462254a94fc6f418d82e',
    'uxtester/scenario-editor.png': 'fd1531e3d55a678b0176079262d398b0717ac14f2a8b64bf12514d0f061bdb73',
    'uxtester/workspace-hover.png': '7ec602b07f762cf25f4f97d85ebe10ee7e20d5ec26bbbb607604ff7c97843e66',
}


def plate_plan(slug, originals):
    """Return one tuple per published figure, including film posters in place."""
    edits = PLATE_EDITS.get(slug, {})
    if set(edits) - {f.name for f in originals.values()}:
        raise ValueError(f'Missing source for a plate edit in {slug}')
    plan = []
    for key, path in originals.items():
        if path.suffix == '.mp4':
            poster = POSTERS[key]
            # Reusing a preceding still folds it into the film. A newly
            # extracted frame leaves the preceding figure intact.
            if poster in originals and (not plan or plan.pop() != (poster,)):
                raise ValueError(f'Check poster for {key}')
            plan.append((poster, key))
        elif names := edits.get(path.name, (None,)):
            plan.append(tuple(key if name is None else f'{slug}/images/{name}' for name in names))
    if slug == 'optech-museum':
        inverse = (f'{slug}/images/03-primary-signature-cobalt.png',)
        cards = (f'{slug}/images/11-business-cards-on-bubble-wrap.jpg',)
        plan.remove(inverse)
        plan.insert(plan.index(cards), inverse)
    return plan


def check_sources():
    files = Counter()
    additions = set()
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
        _, originals = manuscript(folder, slug)
        expected = {}
        for group in plate_plan(slug, originals):
            for key in group:
                if key in originals:
                    expected[key] = originals[key]
                else:
                    extra = f'{slug}/{Path(key).name}'
                    additions.add(extra)
                    expected[key] = PLATES / extra
        if media != expected:
            raise ValueError(f'Unexpected published media in {name}')
        linked = {p for p in folder.rglob('*') if p.is_file() and not p.name.startswith('.')}
        if linked != {source, *originals.values()}:
            raise ValueError(f'Unexpected files in {name}')
        files.update(p.suffix for p in linked)
        for path in originals.values():
            if path.suffix == '.svg':
                svg = ET.parse(path).getroot()
                if not svg.get('viewBox') or any(n.tag.endswith(('script','foreignObject')) for n in svg.iter()):
                    raise ValueError(f'Invalid inline diagram content in {path.name}')
    totals = [files['.md'], files['.png'] + files['.jpg'], files['.svg'], files['.mp4']]
    if totals != [10, 146, 16, 3]:
        raise ValueError(f'Unexpected source counts: {totals}')
    if additions != set(PLATE_HASHES):
        raise ValueError('Check the list of supplemental plates')
    for name, digest in PLATE_HASHES.items():
        path = PLATES / name
        if path.is_symlink() or PLATES not in path.resolve().parents or sha256(path.read_bytes()).hexdigest() != digest:
            raise ValueError(f'Unverified supplemental artwork: {name}')
    print('Verified 10 source manuscripts, 146 raster images, 16 SVGs, 3 videos and '
          f'{len(additions)} supplemental plates.')


def main():
    check_sources()
    return 0


if __name__ == '__main__':
    main()

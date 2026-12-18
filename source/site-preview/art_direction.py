"""Compose the artwork at render time. The original boards remain untouched."""
from pathlib import Path
from xml.etree import ElementTree as ET

from case_layout import dimensions
from study_diagrams import enhance_diagram


# A pair consists of two complete plates in manuscript order. Only place
# them side by side when both can still be read at the available width.
PAIRS = {
    'john-cage': ('04', '06', '08', '11'),
    'the-moon-zine': ('02', '07', '09', '12', '17'),
    'ldtx': ('05', '09'),
    'optech-museum': ('04', '09', '12', '19'),
    'novoprotein-identity': ('16',),
    'urban-interactions': ('11',),
}

# A few exports include a light strip on just one or two sides. These
# coordinates stop inside the print, including when downsampled. The last
# two LDTX photographs share a 25:16 aperture and a single baseline.
PHOTO_TRIMS = {
    'ldtx': {
        '04': (6, 4, 2406, 1556),
        '06': (6, 4, 2406, 1556),
        '09': (6, 3, 2406, 1539),
        '10': (6, 12, 2406, 1548),
    },
    'urban-interactions': {'12': (8, 5, 3792, 2453)},
    'optech-museum': {n: (9, 6, 3664, 2371) for n in ('11', '13')},
    # The lab photograph occupies the desktop banner on a larger UI sheet.
    'novoprotein-web': {'03': (243, 182, 2157, 978)},
}

# Edges of the interface itself, in pixels in the supplied full-size originals.
# Keeping these coordinates here lets us change the surrounding mat in CSS
# independently of the artwork, including where the old board contained notes.
CONSOLES = {
    'uxtester': {
        '01': (381, 227, 2419, 1914),
        '05': (411, 177, 2389, 1743),
        '08': (401, 166, 2399, 1414),
        '09': (401, 166, 2399, 1414),
        '10': (401, 166, 2399, 1414),
        '13': (391, 187, 2409, 1653),
        '13b': (401, 166, 2399, 1414),
        '14': (401, 163, 2399, 1397),
    },
    'bull-user-echo': {
        '01': (371, 239, 2429, 1522),
        '06': (371, 227, 2429, 1513),
    }
}

# Sizes are ratios, never a forced height or a stretch. Captions identify a
# particular control or state when it would otherwise be hard to distinguish.
SCREENS = {
    'the-red-pack': {
        # The original 310px squares include a fractional black keyline.
        # Keep the resampling kernel clear of the rule on all four edges.
        '02': ('references', [
            ((313, 870, 615, 1172), 'Personal Preference Kit'),
            ((874, 870, 1176, 1172), 'NASA Moon Kit'),
            ((1496, 870, 1798, 1172), 'Starship concept'),
            ((141, 1696, 443, 1998), 'McMurdo Station'),
            ((859, 1696, 1161, 1998), 'Veggie on the ISS'),
            ((1497, 1696, 1799, 1998), 'The Martian'),
        ]),
        '04': ('mars', [
            ((102, 1215, 1008, 2090), ''),
            ((1058, 1215, 2248, 2090), ''),
            ((2304, 915, 3294, 1238), ''),
            ((2994, 1509, 4282, 2011), ''),
        ]),
        # The original 13 states share one printed flowchart. The cuts use
        # a common 318 × 494 window, in the reading order of the three rows.
        '06': ('panel', [
            *[((x, y, x+318, y+494), '') for y, row in (
                (231, (114, 548, 982, 1417, 1851, 2285)),
                (906, (983, 1418, 1852, 2285)),
                (1580, (1418, 1852, 2286)),
            ) for x in row],
            ((2689, 226, 4258, 1130), ''),
            ((2689, 1175, 4258, 2078), ''),
        ]),
    },
    'urban-interactions': {
        '02': ('keywords', [
            # Both sides use the same nine images. Reset the original words
            # as a vector layer so they clear the edges of the cells.
            ((1648, 1340, 2240, 2075), 'Street photographs and references'),
            ((1648, 1340, 2240, 2075), 'Keywords for the visual identity'),
        ]),
        '03': ('listening', [
            ((2737, 274, 4231, 553), 'Four city recordings'),
            ((1649, 638, 4255, 1036), 'The listeners’ drawings'),
            ((1630, 1100, 4277, 2096), 'Twenty-eight graphic studies'),
        ]),
        '06': ('edition', [
            ((188, 276, 1243, 1804), ''),
            *[((x, y, x+507, y+737), '')
              for y in (276, 1067) for x in (1349, 1960, 2567)],
        ]),
    },
    'uxtester': {
        '02': ('launcher', [
            ((699, 126, 1034, 395), 'Moderated usability test'),
            ((1051, 126, 1386, 395), 'Expert evaluation'),
        ]),
        # The unused tabs and the second scenario in the prototype contain
        # unrelated sample data. Pair the actual scenario with a translation.
        '03': ('script', [
            ((0, 0, 2400, 775), ''),
        ]),
        '04': ('recruit', [
            ((0, 0, 1100, 1279), 'Set recruitment criteria'),
            ((1311, 218, 2629, 1091), 'Review matching participants'),
        ]),
        '06': ('mark', [((0, 0, 1250, 896), '')]),
        '07': ('controls', [((1721, 141, 2675, 473), '')]),
        '11': ('clips', [
            ((159, 207, 1759, 1742), 'Clips grouped by task'),
            ((1904, 491, 2835, 1458), 'Selection for export'),
        ]),
        '15': ('console', [(None, '')]),
        '16': ('export', [
            ((0, 0, 1400, 875), 'Choose the sections to include'),
            ((1430, 313, 2626, 1064), 'Preview the report'),
        ]),
        # The source ends in another expert's header and half an export
        # button. Stop after the last complete task and the last issue.
        '17': ('expert', [
            ((473, 108, 2327, 716), ''),
            ((473, 839, 1587, 1474), ''),
        ]),
        '18': ('canvas', [(None, '')]),
        '19': ('icons', [
            ((662, 268, 1342, 547), ''),
            # Keep both rows centered on their icons, inside the dashed guide.
            ((209, 594, 769, 674), ''), ((785, 594, 1345, 674), ''),
        ]),
        '20': ('tokens', [((150, 180, 1430, 1511), ''), ((1570, 180, 2850, 1587), '')]),
        '21': ('spec', [((400, 180, 2600, 2052), '')]),
    },
    'bull-user-echo': {
        '02': ('metrics', [(None, '')]),
        '03': ('topics', [
            ((330, 219, 2670, 1681), ''),
            ((1753, 124, 2201, 426), 'Selected'),
            ((1753, 474, 2201, 776), 'Hover'),
            ((1753, 824, 2201, 1126), 'New selection'),
        ]),
        '04': ('catalog', [
            ((197, 210, 1355, 1250), ''),
            ((1445, 210, 2603, 1217), ''),
        ]),
        '05': ('compare', [
            ((0, 0, 2400, 1500), ''),
            ((202, 213, 1032, 463), 'Highlight differences or hide matching rows.'),
        ]),
        '07': ('drilldown', [
            ((197, 200, 1347, 919), ''),
            ((197, 1019, 1347, 1835), ''),
            ((1507, 271, 3002, 1764), ''),
        ]),
        '08': ('topics-modal', [
            ((150, 200, 1440, 1231), ''),
            ((1488, 296, 2619, 1006), ''),
        ]),
        '09': ('rule', [
            ((150, 190, 1430, 1049), ''),
            ((1715, 519, 2641, 891), ''),
        ]),
        '10': ('alert', [
            ((150, 1149, 1430, 1949), ''),
            ((1570, 190, 2850, 1843), ''),
        ]),
        '11': ('canvas', [((79,86,3121,2194), '')]),
        '12': ('kit', [
            ((150, 190, 1430, 873), ''),
            ((150, 973, 1430, 1832), ''),
            ((1570, 190, 2850, 1680), ''),
        ]),
        '13': ('spec', [((0, 0, 1770, 964), '')]),
    },
    'novoprotein-identity': {
        '15': ('family', [((x, y, x+714, y+400), '')
                          for y in (332,785) for x in (77,843,1610)]),
        '19': ('deck', [((x, y, x+1000, y+562), '')
                        for y in (45,640,1235,1830) for x in (46,1082,2117,3153)]),
    },
    'optech-museum': {
        '07': ('type', [((103, 490, 1638, 886), ''), ((1832, 490, 3367, 886), '')]),
        '16': ('devices', [((x,500,x+675,1870),'') for x in (220,1920,2770)]),
    },
    'novoprotein-web': {
        '01': ('masthead', [((126,195,2286,1545), ''), ((2406,345,2874,1395), '')]),
        '02': ('discovery', [((435,174,2095,3606), ''), ((2255,139,2565,3641), '')]),
        '04': ('inquiry', [((430,176,2070,4684), ''), ((2230,164,2570,4696), '')]),
        '05': ('spec', [((310,180,2690,1944), '')]),
        '06': ('spec', [((310,180,2690,1976), '')]),
        '07': ('spec', [((340,180,2660,2173), '')]),
    },
}

# Replace baked annotations with clean screens from the same projects.
# A close-up may still use the original selected state from the manuscript.
PRIMARY = {
    ('uxtester', '04'): ('recruitment-criteria.png', 'Participant screening criteria and quotas.'),
    ('uxtester', '16'): ('report-export-options.png', 'Choose report sections before exporting.'),
    ('bull-user-echo', '03'): ('sentiment-and-terms.png', 'Topics in customer reviews shown as a pie chart and word cloud.'),
    ('bull-user-echo', '08'): ('review-topics.png', 'Compare review topics across charger brands.'),
    ('bull-user-echo', '09'): ('alert-setup-and-results.png', 'Choose an alert period and a minimum number of reviews.'),
}
ALTERNATES = {
    ('the-red-pack', '03'): ('positioning.svg', 'In the positioning sketch, the suitcase sits near other personal items, at the portable end of the scale.'),
    ('optech-museum', '08'): ('palette.svg', 'White, warm gray, cobalt blue and black, with their hex and RGB values.'),
    ('uxtester', '06'): ('observation-log.png', 'The Mark control below three camera feeds and the row it creates at 00:43:06.'),
    ('uxtester', '15'): ('satisfaction-report.png', 'The v2 satisfaction report with individual ratings, weights and a field for explaining the score.'),
    ('uxtester', '18'): ('workspace-overview.png', 'Full uxtester workspace, including test preparation, live sessions, reporting and related components.'),
    ('bull-user-echo', '02'): ('dashboard-metrics.png', 'The dashboard separates mentions from reviews and compares the negative experience rate with the industry average.'),
    ('urban-interactions', '14'): ('soundwalk.svg', 'Start with a recording, the map or a saved graphic. Play the clip, frame its graphic and collect the souvenir with a QR code.'),
    ('uxtester', '02'): ('workspace-hover.png', 'The workspace offers a moderated test or an expert evaluation.'),
    ('uxtester', '11'): ('highlight-clips.png', 'The clip library groups highlights by task for export.'),
    ('bull-user-echo', '05'): ('comparison-controls.png', 'Two pinned controls let analysts highlight differences or hide identical rows.'),
    ('bull-user-echo', '10'): ('alert-setup-and-results.png', 'An alert opens the affected models and the reviews behind it.'),
    ('uxtester', '03'): ('scenario-editor.png', 'The moderator’s script for a first run with a new watch.'),
    ('bull-user-echo', '07'): ('category-drilldown.png', 'Selecting a topic opens the next chart below it, first by issue and then by charger.'),
}

# Describe the published view, which may show only part of the original board.
# The first pane carries the description for all the crops of one image.
DESCRIPTIONS = {
    'uxtester': {
        '01': 'Three camera views of a refrigerator test beside the script and observation log.',
        '04': 'A list of participants who match the screening criteria.',
        '08': 'The moderator can rate the participant’s engagement and communication after the test.',
        '09': 'The playback screen pairs recorded camera views with a list of timestamps.',
        '10': 'An issue list groups observations from several participants.',
        '13': 'The report summary groups issues by type and severity.',
        '13b': 'The issue list pairs tasks with problems and suggested changes.',
        '14': 'Each row compares individual task times with the mean and median.',
        '16': 'A preview of the report with the selected sections.',
        '17': 'Review progress and findings from several specialists in ISAR’s UXEE™.',
        '20': 'Colors, panel backgrounds, type sizes and spacing on a 4 px grid.',
        '21': 'Recording controls and the steps for saving and downloading audio.',
    },
    'bull-user-echo': {
        '03': 'Three views of the word cloud show a selected topic, a hover and a new selection.',
        '06': 'The chart compares how often buyers mention a brand’s design with its negative review rate.',
        '08': 'A word cloud of comments about the safety of Bull chargers.',
        '09': 'Recent review counts and negative rates appear just below the date selector.',
        '11': 'Figma boards for components, dashboards, product comparisons, analysis and alerts.',
        '12': 'Navigation, selection controls, product filters, the comparison tray, charts and alerts.',
        '13': 'Examples of dropdown states, short and long chart labels, and spacing between bars.',
    },
    'novoprotein-web': {
        '01': 'The category picker moves from beside the search field on desktop to above it on mobile.',
        '02': 'Research areas, four illustrated product cards and the catalog tabs at both screen sizes.',
        '03': 'Four service titles over a laboratory photograph. The selected service stands out in white.',
        '04': 'A dark panel of manufacturing figures followed by news, the inquiry form and the footer.',
        '05': 'Colors, type sizes and spacing for the desktop and mobile layouts.',
        '06': 'Search fields at both widths, button and tab states, and the inquiry form.',
        '07': 'Four illustrated product cards and the desktop and mobile versions of a news item.',
    },
    'novoprotein-identity': {
        '02': 'Nanfu’s Chinese and international homepages give different amounts of space to the battery and the headline.',
        '03': 'Novoprotein’s earlier color specifications and examples of the palette in use.',
        '04': 'Examples of orange, blue and teal in the identities of reagent suppliers.',
        '05': 'The scope of the refresh covers the core identity, illustrations and templates.',
        '06': 'Original and revised wordmarks on white and orange, with changes to the letter spacing.',
        '13': 'An editorial layout with measurements for columns and vertical spacing.',
        '14': 'Orange folds stand out against the cooler blue areas of a protein ribbon.',
        '15': 'Six scientific illustrations using ribbons, solid forms and translucent layers.',
        '16': 'A large orange title sits beside a photograph of sample tubes.',
        '17': 'A white chapter number and title on orange beside a laboratory photograph.',
        '18': 'An opening statement and two columns of notes sit beside two laboratory photographs.',
        '19': 'Sixteen selected slide layouts, including chapter openings on a photograph and on orange.',
    },
    'optech-museum': {
        '01': 'A mockup of the museum sign on a metal facade.',
        '06': 'The four corners of the mark and a set of 16 pictograms drawn on a square grid.',
        '09': 'The museum mark on pale gray stationery.',
        '10': 'Cropped blue corners on the backs of the stationery.',
        '12': 'Blue corners frame a square of unprinted fabric on the tote.',
        '13': 'A photograph framed by blue corners on the Hubble exhibition poster.',
        '14': 'The museum mark shown at the scale of a small circuit board.',
        '18': 'A blue stair symbol beside the word Entrance.',
    },
    'urban-interactions': {
        '04': 'Rows of dots form a circle that responds to sound.',
        '05': 'Horizontal lines of different lengths trace the shape of a sound.',
        '06': 'Seven posters share a bilingual title and grid, with a different sound graphic on each.',
        '09': 'A wall mockup shows the exhibition title and sound graphic at the scale of a passerby.',
        '11': 'Two black-and-white wristbands with sound graphics.',
        '13': 'A tote bag with the exhibition graphic hangs against a wire fence.',
        '17': 'The gallery, playback, souvenir selection and controls for fitting a sound graphic to a pillow.',
    },
    'ldtx': {
        '01': 'A grid of performance posters wraps around a concrete corner.',
        '04': 'Linked letters follow the circle on the rehearsal floor.',
        '06': 'A rehearsal space mockup shows the lettering at billboard scale.',
        '07': 'A single chain of letters on one poster and repeated rows on the other.',
        '09': 'Rows of tiny LDTX initials form waves across black tickets.',
        '10': 'A closer view of the lettering and seat details on the tickets.',
    },
    'john-cage': {
        '14': 'Two small blocks of type on the left face a dark square of scattered letters on the right.',
    },
    'the-moon-zine': {
        '04': 'Blue lines match call signs on the left with the crew and ground teams on the right.',
        '17': 'The radio log faces Michael Collins’s name and a photograph of the lunar module.',
    },
}

FILMS = {
    'mars-ppk-film.mp4': 'The Red Pack in flight',
    'bus-shelter-sound-posters.mp4': 'Two animated posters at a bus shelter',
    'modular-suitcase-motion.mp4': 'The suitcase and its three modules',
}

def key(node):
    if node.tag == 'figure':
        return node.find('.//img').get('src').rsplit('/', 1)[1].split('-')[0]
    return None


def plate_source(files, slug, name, alt):
    path = Path(__file__).parent / 'plates' / slug / name
    if not path.is_file() or path.is_symlink():
        raise ValueError(f'Missing plate {name}')
    url = f'{slug}/images/{name}'
    files[url] = path
    w, h = dimensions(path)
    return ET.Element('img', src='/art/' + url, alt=alt, loading='lazy', decoding='async',
                      width=str(w), height=str(h))


def pane(parent, image, rect=None, note='', repeated=False):
    """A proportional window onto one part of the board, never a new bitmap."""
    unit = ET.SubElement(parent, 'div', {'class': 'plate-unit'})
    view = ET.SubElement(unit, 'div', {'class': 'plate-window'})
    if repeated:
        image = ET.Element('img', dict(image.attrib, alt=''))
        image.set('aria-hidden', 'true')
    if rect:
        w, h = int(image.get('width')), int(image.get('height'))
        x1, y1, x2, y2 = rect
        if not (0 <= x1 < x2 <= w and 0 <= y1 < y2 <= h):
            raise ValueError(f"Check image bounds: {image.get('src')}")
        dx, dy = x2 - x1, y2 - y1
        view.set('style', f'aspect-ratio:{dx}/{dy}')
        image.set('style', f'width:{100*w/dx:.6f}%;left:{-100*x1/dx:.6f}%;top:{-100*y1/dy:.6f}%')
    view.append(image)
    if note:
        ET.SubElement(unit, 'span', {'class': 'plate-note'}).text = note
    return unit


def inset(unit):
    """Extend the stock around a detail, leaving its note on the outer mat."""
    view = unit[0]
    sheet = ET.Element('div', {'class': 'plate-sheet'})
    unit[0] = sheet
    sheet.append(view)


def stage(figure, layout):
    figure.set('data-plate', layout)
    canvas = ET.Element('div', {'class': 'plate-stage'})
    figure.insert(0, canvas)
    return canvas


# View boundaries in source order. Repeated views of a single source stay
# together in the same figure so the alt text and any credit are read once.
MOUNTS = {
    'references': (('travel', 3), ('plants', 3)),
    'mars': (('form', 2), ('identity', 2)),
    'panel': (('unlock', 3), ('weather', 3), ('growing', 2),
              ('humidity', 2), ('care', 3), ('material', 2)),
    'topics': (('overview', 1), ('states', 3)),
    'drilldown': (('filter', 2), ('result', 1)),
    'listening': (('recordings', 1), ('variations', 2)),
    'sketch': (('process', 2), ('prints', 2)),
    'edition': (('lead', 1), ('a', 3), ('b', 3)),
    'phones': (('first', 2), ('last', 2)),
    'family': (('first', 3), ('last', 3)),
    'deck': (('guide', 2), ('micrograph', 1), ('blue', 1), ('chapters', 3),
             ('dark', 1), ('orange', 1), ('text', 3), ('editorial', 2), ('photography', 2)),
}


def separate_mounts(figure, frame, layout):
    groups = MOUNTS.get(layout)
    if not groups:
        return
    units = list(frame)
    if len(units) != sum(n for _, n in groups):
        raise ValueError(f'Check the images in {layout}')
    figure.remove(frame)
    offset = 0
    for i, (name, count) in enumerate(groups):
        part = ET.Element('div', {'class': 'plate-stage', 'data-set': name})
        part.extend(units[offset:offset+count])
        figure.insert(i, part)
        offset += count


def narrow_diagram(parent, image, files):
    """Use the drawing's alternate layout when the labels won't fit in one row."""
    source = ET.parse(files[image.get('src')[5:]]).getroot()
    for elem in source.iter():
        elem.tag = elem.tag.rsplit('}', 1)[-1]
    drawing = source.find("defs/svg[@id='narrow']")
    del drawing.attrib['id']
    drawing.attrib.update({'class': 'narrow-diagram', 'role': 'img', 'aria-label': image.get('alt')})
    parent.append(drawing)


def present(figure, files, slug, number):
    image = figure.find('img')
    src = image.get('src')[5:]
    if src.endswith('.svg'):
        enhance_diagram(figure, files[src])
        return
    if (slug, number) in ALTERNATES:
        figure.remove(image)
        del files[src]
        image = plate_source(files, slug, *ALTERNATES[slug,number])
        figure.insert(0, image)
    description = DESCRIPTIONS.get(slug, {}).get(number)
    if description:
        image.set('alt', description)

    # The original captions also contain slide directions and production
    # notes. Keep the identifying detail and every credit/link.
    caption = figure.find('figcaption')
    if (slug, number) == ('novoprotein-identity', '06'):
        caption.clear()
        caption.text = 'Original wordmark above, revised spacing below.'
    if (slug, number) == ('john-cage', '02'):
        caption.clear()
        caption.text = 'Type studies pinned up in the studio before I sequenced the book.'
    if (slug, number) == ('uxtester', '17'):
        link = caption.find('.//a')
        link.text, link.tail = 'ISAR', '.'
        caption[:] = [link]
        caption.text = 'UXEE™ interface examples from '
    if slug == 'ldtx' and number in ('05', '07', '08'):
        figure.set('data-plate', {'05':'banner', '07':'posters', '08':'ticket'}[number])
    # Only the book mockups share a studio background. The pin-up is a scene.
    if slug == 'john-cage' and number != '02':
        figure.set('data-plate', 'cover' if number == '01' else 'paper')
    if slug == 'the-moon-zine':
        figure.set('data-plate', 'lunar-cover' if number == '01' else 'binder')
    if slug == 'optech-museum' and number in ('09', '10'):
        figure.set('data-plate', 'stationery' if number == '09' else 'cards')
        # Keep both printed pieces and their own shadows at the same scale.
        # Each layer exposes one side of the same source photograph.
        figure.remove(image)
        ET.SubElement(figure, 'div', {'class': 'paper-sheet'}).append(image)
        detail = ET.SubElement(figure, 'div', {'class': 'paper-detail'})
        ET.SubElement(detail, 'img', {**image.attrib, 'alt': '', 'aria-hidden': 'true'})
    if slug == 'optech-museum' and number == '06':
        figure.set('data-plate', 'ink')
    layout = SCREENS.get(slug, {}).get(number)
    if number in CONSOLES.get(slug, {}):
        layout = ('console', [(CONSOLES[slug][number], '')])
    if slug == 'urban-interactions':
        if number in ('04', '05'):
            dots = number == '04'
            figure.remove(image)
            frame = stage(figure, 'sketch')
            inset(pane(frame, image, (36, 196, 1236, 1404) if dots else (37, 201, 1267, 1439)))
            name = 'dots' if dots else 'lines'
            poster = plate_source(files, slug, f'poster-set-{name}-trim-1600.webp',
                                  'Three posters built from ' + ('dots.' if dots else 'horizontal lines.'))
            for i, x in enumerate((88, 604, 1120)):
                pane(frame, poster, (x, 251, x+368, 785), repeated=i > 0)
            separate_mounts(figure, frame, 'sketch')
        if number in ('16','17'):
            layout = ('phones', [((x,566,x+594,1763),'') for x in (345,1117,1890,2662)])
        if number == '16':
            image.set('alt', 'The app opens on the sound gallery. The menu leads to the recorder.')
    if slug == 'urban-interactions' and number == '14':
        figure.set('data-plate', 'soundwalk')
    if (slug, number) in {('urban-interactions', '14'), ('the-red-pack', '03'), ('optech-museum', '08')}:
        narrow_diagram(figure, image, files)
    if slug == 'the-red-pack' and number == '03':
        ET.SubElement(figure, 'figcaption').text = 'I pictured a personal kit to take on board, closer to a phone than to a greenhouse.'
    if layout:
        if layout[0] == 'icons':
            image.set('alt', 'The uxtester wordmark and eight blue icons for products and studies.')
        if layout[0] == 'panel':
            image.set('alt', 'Thirteen lid states, from unlocking and checking space weather to revealing '
                      'the tray, adjusting humidity and viewing the plant. Two close-ups show the glass.')
        if layout[0] == 'mars':
            image.set('alt', 'References for the shell, form studies and the construction of the Mars Community wordmark and icons.')
        if layout[0] == 'references':
            image.set('alt', 'Six references from my research into personal belongings, space travel and growing plants away from home.')
        if layout[0] == 'keywords':
            image.set('alt', 'Nine views of the city paired with urbanized, planned, sound, design, architectural, art, diverse, constructive and interactive.')
        if layout[0] == 'listening':
            image.set('alt', 'From the waveforms of four recordings to pencil sketches and a grid of black-and-white variations.')
        if layout[0] == 'controls':
            image.set('alt', 'Recording, pause, resume and end controls in the moderator toolbar.')
        if layout[0] == 'type':
            image.set('alt', 'Optician Sans for headings and IBM Plex Sans Text for body copy.')
        if layout[0] == 'devices':
            # Show the selected menu once between the exhibition and About.
            image.set('alt', 'Exhibitions, the menu with About selected and the museum introduction.')
        if slug == 'urban-interactions' and number == '16':
            # The gallery has its own enlarged view beside the description.
            layout = ('start', [layout[1][i] for i in (0, 2, 3)])
            image.set('alt', 'Launch, menu and recording screens of the sound walk app.')
        figure.remove(image)
        frame = stage(figure, layout[0])
        primary = PRIMARY.get((slug, number))
        for i, (rect, note) in enumerate(layout[1]):
            if i == 0 and primary:
                pane(frame, plate_source(files, slug, *primary), rect, note)
            else:
                pane(frame, image, rect, note, repeated=i > (1 if primary else 0))
        if layout[0] == 'icons':
            # Both four-icon strips form one panel paired with the wordmark.
            _, top, bottom = frame
            top.extend(bottom)
            frame.remove(bottom)
        if layout[0] == 'panel':
            # The board has a single flattened layer. Register the vector
            # repairs to the board itself, never to the responsive mount.
            for unit in list(frame)[:13]:
                view = unit[0]
                ET.SubElement(view, 'span', {
                    'class': 'panel-ink', 'aria-hidden': 'true',
                    'style': view[0].get('style'),
                })
        if layout[0] in {'keywords', 'listening', 'mark', 'controls', 'kit'}:
            for unit in frame:
                inset(unit)
        elif layout[0] == 'references':
            # The toiletries are the only cutouts on plain paper. Keep the
            # same square as the five photographs and extend their backing.
            inset(frame[0])
        elif layout[0] in {'rule', 'compare'}:
            inset(frame[-1])
        elif (slug, number) == ('bull-user-echo', '13'):
            inset(frame[0])
        elif layout[0] == 'script':
            inset(frame[0])
        separate_mounts(figure, frame, layout[0])
        if layout[0] == 'script':
            illustration = plate_source(files, slug, 'task-outcome.svg',
                'Explore the watch and app for three to five minutes. The observer records whether the participant succeeded on the first try, needed several attempts, needed help or could not finish.')
            pane(frame, illustration)
            narrow_diagram(frame[-1][0], illustration, files)
        if (slug, number) == ('uxtester', '15'):
            # The mockup rounds 6.2 to 6 before weighting. Recalculate only the
            # three derived cells, keeping the original responses and export.
            score = plate_source(files, slug, 'sample-score.svg',
                'The five sample responses average 6.2 for aesthetics. The weighted scores of 1.80, 1.47 and 0.93 add up to 4.20.')
            score.set('class', 'report-score')
            frame.find('.//div[@class="plate-window"]').append(score)
            ET.SubElement(figure, 'figcaption').text = 'The v2 report, with the score recalculated from the five sample responses.'
        if layout[0] == 'alert':
            ET.SubElement(figure, 'figcaption').text = 'The alert list and the customer reviews behind a flagged model.'


def film(figure, video, combine):
    caption = figure.find('figcaption')
    name = video.get('src').rsplit('/', 1)[1]
    label = FILMS[name]
    video.set('aria-label', label)
    link = caption.find('.//a')
    link.text = label + ' (MP4)'
    caption[:] = [link]
    caption.text = link.tail = None
    if combine:
        image = figure.find('img')
        video.set('poster', image.get('src'))
        figure.remove(image)
    else:
        figure.remove(caption)
        figure = ET.Element('figure', {'class': 'case-gallery'})
        figure.append(caption)
    stage(figure, 'full').append(video)
    return figure


def mount(figure, slug):
    """Frame standalone artwork after film posters have been matched.

    The caption remains a child of the figure. The inset only affects the
    artwork, so controls, links and the mobile SVG keep their own bounds.
    """
    layout = figure.get('data-plate')
    if figure.get('data-diagram') or layout not in (None, 'soundwalk'):
        return
    # An uncut board carries its own background. Only the research and
    # specification sheets need a mount around the complete PDF page.
    trim = None
    if not layout:
        number = key(figure)
        if figure[0].get('src').endswith('.svg'):
            layout = 'drawing'
        elif slug == 'optech-museum' and number in ('04', '05'):
            layout = 'blueprint'
        elif slug == 'novoprotein-identity' and '02' <= number <= '13':
            layout = 'document'
        elif (slug, number) == ('john-cage', '02'):
            layout = 'pinup'
        else:
            layout = 'full'
            trim = PHOTO_TRIMS.get(slug, {}).get(number)
    art = [child for child in figure if child.tag in ('img', 'video', 'svg')]
    frame = stage(figure, layout)
    for child in art:
        figure.remove(child)
        if trim:
            pane(frame, child, trim)
        else:
            frame.append(child)


def hardware(figure, parts):
    """Separate the renders and the eight square drawings on the original board."""
    if parts.tag != 'ol' or len(parts) != 3:
        raise ValueError('The hardware study needs three component descriptions')
    image = figure.find('img')
    figure.remove(image)
    image.set('alt', 'The suitcase shell and backplate, the removable tray and the transparent lid.')
    figure.set('data-plate', 'hardware')
    studies = [
        [(1020,266,1689,800), (1709,266,2148,523), (1709,543,2148,800)],
        [(1020,885,1689,1419), (1709,885,2148,1142), (1709,1162,2148,1419)],
        [(1020,1504,1651,2040), (1671,1504,2148,2040)],
    ]
    for row, (item, rectangles) in enumerate(zip(parts, studies)):
        # Keep the single antialiased row along the white slide gutter out
        # of all eight renders. The square illustrations below are full bleed.
        rectangles = [(x+2, y+2, right-2, bottom-2) for x, y, right, bottom in rectangles]
        pair = ET.SubElement(figure, 'div', {'class': 'hardware-study'})
        primary = ET.SubElement(pair, 'div', {'class': 'plate-stage', 'data-set': 'object'})
        pane(primary, image, rectangles[0], repeated=bool(row))
        item.tag = 'p'
        primary.append(item)
        views = ET.SubElement(pair, 'div', {'class': 'plate-stage', 'data-set': 'details'})
        for rect in rectangles[1:]:
            pane(views, image, rect, repeated=True)

    # The edges differ by up to two source pixels. Each consecutive pair
    # describes one part of the journey. Leave the old board gutters behind.
    sequence = ET.SubElement(figure, 'div', {
        'class': 'plate-journey', 'role': 'img',
        'aria-label': ('Storyboard. A traveler packs the case, takes it to the launch site and attaches '
                       'it to the cabin wall. During the journey they speak to the plant through the lid.'),
    })
    for y, left, right in [(224,2234,2741), (688,3289,3796), (1152,2233,2741), (1616,3287,3796)]:
        moment = ET.SubElement(sequence, 'div', {'class': 'plate-stage'})
        for x in (left, right):
            pane(moment, image, (x, y, x+464, y+464), repeated=True)


def place_reversed_signature(intro, sections):
    """Pair the reverse logo with the printed cards, keeping both source plates."""
    print_run = next(section['body'] for section in sections if section['id'] == 'print-hardware')
    signature = next(block for block in intro if key(block) == '03')
    cards = next(block for block in print_run if key(block) == '11')
    intro.remove(signature)
    pair = ET.Element('div', {'class': 'study-pair'})
    pair.extend((signature, cards))
    print_run[print_run.index(cards)] = pair


def compose(nodes, files, slug):
    result = []
    pending = None
    for node in nodes:
        if node.tag == 'video':
            together = not node.get('src').endswith('/modular-suitcase-motion.mp4')
            frame = film(result[-1], node, together)
            if not together:
                still = plate_source(files, slug, 'suitcase-modules.jpg', '')
                node.set('poster', still.get('src'))
                result.append(frame)
            continue
        number = key(node)
        # The reel and export modal already illustrate this action. Omit
        # the separate engineering deletion note from the published story.
        if slug == 'uxtester' and number == '12':
            del files[node.find('img').get('src')[5:]]
            continue
        if slug == 'urban-interactions' and number == '15':
            if [el.tag for el in result[-2:]] != ['p', 'ol']:
                raise ValueError('Missing gallery description')
            feature = ET.Element('div', {'class': 'soundwalk-feature'})
            ET.SubElement(feature, 'div', {
                'class': 'soundwalk-detail', 'role': 'img',
                'aria-label': 'A recording drawn as a stack of horizontal strokes in the Gallery.',
            })
            ET.SubElement(feature, 'div', {'class': 'soundwalk-copy'}).extend(result[-2:])
            result[-2:] = [feature]
        if slug == 'the-red-pack' and number == '05':
            hardware(node, result.pop())
        elif number:
            present(node, files, slug, number)
        if pending:
            if number != str(int(pending.rstrip('b')) + 1).zfill(2):
                raise ValueError(f'Check the image after {slug}/{pending}')
            pair = ET.Element('div', {'class': 'study-pair'})
            pair.extend((result.pop(), node))
            result.append(pair)
            pending = None
        else:
            if number in PAIRS.get(slug, ()):
                pending = number
            result.append(node)
    if pending:
        raise ValueError(f'Incomplete image pair in {slug}')
    for block in result:
        for figure in block.iter('figure'):
            mount(figure, slug)
    return result

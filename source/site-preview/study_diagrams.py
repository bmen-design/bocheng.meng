"""Keep the drawings from the source SVGs and typeset their labels at reading size."""
import re
from xml.etree import ElementTree as ET


# Each row follows one panel of the drawing, in reading order. Product examples
# describe the action or comparison without treating demo data as a finding.
PLATES = {
    'overview-and-suite': ('suite', (
        ('uxtester®', 'Run a moderated test and mark moments to review.'),
        ('UXEE™', 'Compare evaluations from several UX specialists.'),
        ('user database™', 'Find participants who meet the study criteria.'),
    )),
    'study-roles': ('roles', (
        ('Moderator', 'Guides the participant through each task.'),
        ('Note-taker', 'Watches the camera feeds and marks moments of hesitation.'),
        ('Remote observer', 'Follows the session from another room.'),
    )),
    'study-lifecycle-grid': ('stages', (
        ('Setup', 'Dates and roles'),
        ('Prepare', 'Scripts and quotas'),
        ('Live session', 'Notes and marks'),
        ('Playback', 'Review and clips'),
        ('Report', 'SUS and NPS scores'),
        ('Archive', 'Study records'),
    )),
    'live-session-decisions': ('session', (
        ('Mark a moment', 'One click logs the time and task. The note-taker can add details later.'),
        ('Pause the feed', 'A message tells remote observers the session is on hold.'),
        ('Remove a highlight', 'The clip leaves the reel. The original recording stays intact.'),
    )),
    'uxtester-vs-uxee': ('comparison', (
        ('uxtester®', 'Participants follow a script. Researchers record how they complete each task.'),
        ('UXEE™', 'Specialists review the interface against shared criteria and compare findings.'),
    )),
    'overview-and-scale': ('areas', (
        ('Overview', 'See what buyers mention.'),
        ('Catalog', 'Compare chargers side by side.'),
        ('Diagnostics', 'Trace a complaint to a model.'),
        ('Alerts', 'Set a threshold for complaints.'),
    )),
    'metric-logic': ('metrics', (
        ('Two mentions', 'Speed counts as positive and heat as negative.'),
        ('One review', 'The review counts as both positive and negative.'),
        ('Negative rate', 'Compare the share of negative reviews with the industry average.'),
    )),
    'tgi-quadrants': ('quadrants', (
        ('Higher TGI', 'Lower negative rate'),
        ('Higher TGI', 'Higher negative rate'),
        ('Lower TGI', 'Lower negative rate'),
        ('Lower TGI', 'Higher negative rate'),
    )),
    'drilldown-tiers': ('tiers', (
        ('Topic', 'Choose a topic, such as design.'),
        ('Issue', 'Narrow it down to materials.'),
        ('Model', 'Compare the chargers buyers mention.'),
    )),
    'alert-guardrails': ('alerts', (
        ('Review history', 'Select a period to see how many reviews a charger received and what share were negative.'),
        ('Minimum sample size', 'Set how many reviews a model needs before its negative rate can trigger an alert.'),
    )),
    'funnel-architecture': ('funnel', (
        ('Product Search', 'Categories and featured topics'),
        ('Research Solutions', 'Five areas of research'),
        ('Featured Workflows', 'Four reagent families'),
        ('Building Blocks', 'Tabbed catalog'),
        ('CDMO Services', 'Four lab services'),
        ('Scale & Quality', 'Manufacturing and quality'),
        ('Scientific Updates', 'Lab news and bulletins'),
        ('Quick Inquiry', 'Request a quote'),
    )),
    'buyer-roles': ('buyers', (
        ('Bench Scientist', 'Which cytokines or CRISPR reagents fit my experiment?'),
        ('CDMO Partner', 'Can your lab develop and produce the protein I need?'),
        ('Procurement & QA', 'Which manufacturing standards and certifications do you hold?'),
    )),
    'brand-to-web-decisions': ('decisions', (
        ('Finding a reagent', 'Filter the search by product category'),
        ('Using the brand color', 'Orange for active controls and key figures'),
        ('Comparing workflows', 'A distinct color for each product family'),
        ('Exploring lab services', 'One photograph with four areas to explore'),
        ('Reading on a phone', 'Stack the four product cards in one column'),
    )),
}


# Follow the meaning of each panel rather than sampling legacy exports.
ACCENTS = {
    'suite': ('green', 'blue', 'gray'),
    'comparison': ('green', 'blue'),
    'areas': ('gray', 'blue', 'green', 'red'),
    'metrics': ('blue', 'gray', 'red'),
    'tiers': ('blue', 'green', 'red'),
    'quadrants': ('green', 'amber', 'blue', 'red'),
    'alerts': ('gray', 'red'),
}


def artwork(svg):
    """A panel starts with a large rectangle. Keep each icon or chart with its background."""
    panels = []
    for elem in svg:
        if elem.tag == 'rect' and float(elem.get('width')) >= 200:
            panels.append((elem, []))
        elif elem.tag in ('rect', 'g') and panels:
            panels[-1][1].append(elem)
    return panels


def drawing(parent, panel, shapes):
    if not shapes:
        return
    if shapes[0].tag == 'g':
        group, = shapes
        group.attrib.pop('transform')
        view = '0 0 32 32'
    else:
        # The three bar charts share the same baseline in the original 1400px artboard.
        view = f"{int(panel.get('x')) + 111} 100 234 132"
    # Use the diagram's current ink for each source pictogram. Only the
    # selected bar carries the accent in a drilldown.
    for i, shape in enumerate(shapes):
        for child in shape.iter():
            for attr in ('fill', 'stroke'):
                if child.get(attr) not in (None, 'none'):
                    child.set(attr, 'currentColor' if not i else 'var(--colors-gray3)')
    icon = ET.SubElement(parent, 'svg', {'viewBox': view, 'aria-hidden': 'true', 'focusable': 'false'})
    icon.extend(shapes)


def enhance_diagram(figure, path):
    """Add a reflowable companion to an existing image, preserving its original URL."""
    match = re.fullmatch(r'module-\d+[a-z]?-(.*)\.svg', path.name)
    if not match or match[1] not in PLATES:
        return
    layout, labels = PLATES[match[1]]
    svg = ET.parse(path).getroot()
    for elem in svg.iter():
        elem.tag = elem.tag.rsplit('}', 1)[-1]
    if layout in ('funnel', 'buyers', 'decisions'):
        figure.set('data-brand', 'novo')
    panels = artwork(svg)
    if len(panels) != len(labels) * (2 if layout == 'decisions' else 1):
        raise ValueError(f'Check drawing order for {path.name}')
    figure.set('data-diagram', layout)
    grid = ET.SubElement(figure, 'div', {'class': 'diagram-grid'})
    if layout == 'quadrants':
        ET.SubElement(grid, 'div', {'class': 'diagram-y'}).text = 'Mention index (TGI)'
        ET.SubElement(grid, 'div', {'class': 'diagram-x'}).text = 'Negative review rate'
        figure.find('img').set('alt', 'A quadrant chart compares how often a brand comes up with its share of negative reviews.')
    for i, (heading, description) in enumerate(labels):
        panel, shapes = panels[2 * i if layout == 'decisions' else i]
        card = ET.SubElement(grid, 'div', {'class': 'diagram-item'})
        if layout in ACCENTS:
            card.set('data-ink', ACCENTS[layout][i])
        drawing(card, panel, shapes)
        ET.SubElement(card, 'span', {'class': 'diagram-heading'}).text = heading
        ET.SubElement(card, 'span', {'class': 'diagram-detail'}).text = description
    if layout == 'stages':
        note = ET.SubElement(figure, 'figcaption')
        note.text = 'Adapted from the ISAR uxtester® workflow.'

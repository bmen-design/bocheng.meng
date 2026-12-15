"""Render the subset of Markdown used by the portfolio's ten manuscripts.

Keep the source files portable. Build with the standard library, without a
network connection or a generated content index. Reject unexpected structures.
"""
from functools import lru_cache
from mmap import ACCESS_READ, mmap
import re
from struct import unpack
from xml.etree import ElementTree as ET

from reading import reading_copy


INLINE = re.compile(r'`([^`]+)`|\[([^\]]+)\]\(([^)]+)\)|(\*\*?)')
IMAGE = re.compile(r'!\[([^\]]*)\]\(([^)]+)\)(?:\n(.+))?')
MEDIA = re.compile(r'images/[\w-]+\.(?:png|jpg|svg)|[\w-]+\.mp4', re.ASCII)

# Describe what the reader can do instead of repeating mock session and product data.
DISPLAY_ALT = {
    'uxtester/images/module-03-live-session-decisions.svg':
        'Mark a moment during a session, pause the feed for observers, or remove a highlight without deleting the recording.',
    'uxtester/images/06-live-marking-focus-in-context.png':
        'The Mark button sits below the camera views. A new row in the log lets the note-taker classify the issue later.',
    'bull-user-echo/images/04-sku-catalog-and-dossier.png':
        'Selecting a charger in the catalog opens its specifications alongside customer reviews.',
    'bull-user-echo/images/module-05-alert-guardrails.svg':
        'Past review counts and complaint rates help the team set a minimum sample size for alerts.',
    'bull-user-echo/images/09-alert-rule-builder.png':
        'The alert form shows the review history for the selected period above the threshold settings.',
}


def inline(element, text):
    """Preserve nested emphasis, literal code and links. Escape text on output."""
    def write(value):
        parent = stack[-1]
        if len(parent):
            parent[-1].tail = (parent[-1].tail or '') + value
        else:
            parent.text = (parent.text or '') + value

    stack, at = [element], 0
    for token in INLINE.finditer(text):
        write(text[at:token.start()])
        code, label, href, stars = token.groups()
        if stars:
            tag = 'strong' if stars == '**' else 'em'
            if stack[-1].tag == tag:
                stack.pop()
            else:
                stack.append(ET.SubElement(stack[-1], tag))
        elif code is not None:
            ET.SubElement(stack[-1], 'code').text = code
        elif href:
            if not href.startswith('https://') and not MEDIA.fullmatch(href):
                raise ValueError('Invalid link ' + href)
            link = ET.SubElement(stack[-1], 'a', href=href, target='_blank', rel='noopener')
            inline(link, label)
        at = token.end()
    write(text[at:])
    if len(stack) != 1:
        raise ValueError('Unbalanced emphasis in ' + text)
    return element


def block(raw):
    if raw == '---':
        return ET.Element('hr')
    if raw.startswith('!['):
        alt, src, caption = IMAGE.fullmatch(raw).groups()
        figure = ET.Element('figure', {'class': 'case-gallery'})
        ET.SubElement(figure, 'img', alt=alt, src=src)
        if caption:
            inline(ET.SubElement(figure, 'figcaption'), caption)
        return figure
    if raw.startswith('|'):
        rows = [[cell.strip() for cell in row.strip('|').split('|')] for row in raw.splitlines()]
        if len(rows) < 3 or not all(len(row) == len(rows[0]) for row in rows) or not all(
                re.fullmatch(':---+', cell) for cell in rows[1]):
            raise ValueError('Unsupported table')
        table = ET.Element('table')
        head, body = ET.SubElement(table, 'thead'), ET.SubElement(table, 'tbody')
        for i, cells in enumerate(rows):
            if i == 1:
                continue
            tr = ET.SubElement(body if i else head, 'tr')
            for cell in cells:
                inline(ET.SubElement(tr, 'td' if i else 'th'), cell)
        return table
    if raw.startswith(('- ', '1. ')):
        ordered = raw.startswith('1. ')
        items = ET.Element('ol' if ordered else 'ul')
        for i, line in enumerate(raw.splitlines(), 1):
            marker = f'{i}. ' if ordered else '- '
            if not line.startswith(marker):
                raise ValueError('Expected a list item at ' + line)
            inline(ET.SubElement(items, 'li'), line[len(marker):])
        return items
    if '\n' in raw:
        raise ValueError('Unexpected multiline block ' + raw)
    if raw.startswith('> '):
        quote = ET.Element('blockquote')
        inline(ET.SubElement(quote, 'p'), raw[2:])
        return quote
    match = re.fullmatch('(#{1,4}) (.+)', raw)
    if match:
        return inline(ET.Element('h' + str(len(match[1]))), match[2])
    return inline(ET.Element('p'), raw)


@lru_cache(None)
def dimensions(path):
    """Reserve each original's aspect ratio before the browser loads it."""
    if path.suffix == '.svg':
        svg = ET.parse(path).getroot()
        return int(svg.get('width')), int(svg.get('height'))
    with path.open('rb') as file:
        if path.suffix == '.webp':
            # The two supplied poster groups are lossless VP8L boards.
            header = file.read(25)
            if header[8:16] == b'WEBPVP8L' and header[20] == 0x2f:
                packed = int.from_bytes(header[21:25], 'little')
                return (packed & 16383) + 1, ((packed >> 14) & 16383) + 1
            raise ValueError('Expected a lossless poster group: ' + path.name)
        if path.suffix == '.png':
            file.seek(16)
            return unpack('>II', file.read(8))
        if path.suffix == '.mp4':
            with mmap(file.fileno(), 0, access=ACCESS_READ) as movie:
                # tkhd ends with 16.16 width and height. Audio tracks have zero size.
                pos = movie.find(b'tkhd')
                while pos >= 4:
                    end = pos - 4 + unpack('>I', movie[pos-4:pos])[0]
                    w, h = unpack('>II', movie[end-8:end])
                    if w and h:
                        return w >> 16, h >> 16
                    pos = movie.find(b'tkhd', pos + 4)
        if file.read(2) == b'\xff\xd8':
            while file.read(1) == b'\xff':
                mark = file.read(1)
                while mark == b'\xff':
                    mark = file.read(1)
                length = unpack('>H', file.read(2))[0]
                if mark in (b'\xc0', b'\xc1', b'\xc2'):
                    h, w = unpack('>xHH', file.read(5))
                    return w, h
                file.seek(length - 2, 1)
    raise ValueError('No media dimensions for ' + path.name)


def manuscript(folder, slug):
    files, output = {}, []

    def media(element, attr):
        name = element.get(attr)
        if not MEDIA.fullmatch(name):
            raise ValueError('Unexpected artwork path ' + name)
        path = folder / name
        if not path.is_file() or path.is_symlink() or folder.resolve() not in path.resolve().parents:
            raise ValueError('Missing or invalid file ' + name)
        files[f'{slug}/{name}'] = path
        element.set(attr, f'/art/{slug}/{name}')
        width, height = dimensions(path)
        return {'width': str(width), 'height': str(height)}

    first = True
    for raw in re.split(r'\n\s*\n', reading_copy(folder / 'case-study.md', slug).strip()):
        node = block(raw)
        output.append(node)
        for image in node.iter('img'):
            description = DISPLAY_ALT.get(f"{slug}/{image.get('src')}")
            if description:
                image.set('alt', description)
            image.attrib.update(media(image, 'src'))
            image.set('decoding', 'async')
            image.set('loading', 'eager' if first else 'lazy')
            if first:
                image.set('fetchpriority', 'high')
            first = False
        for link in node.iter('a'):
            if link.get('href').endswith('.mp4'):
                # Leave the link exactly in its caption and play its source in place.
                attrs = media(link, 'href')
                attrs.update({'src': link.get('href'), 'controls': '', 'playsinline': '',
                              'preload': 'metadata', 'aria-label': ''.join(link.itertext())})
                output.append(ET.Element('video', attrs))
    return output, files

"""Responsive art direction for full-width plates and groups on the reading grid."""
from xml.etree import ElementTree as ET

SPANS = {1: 'span-4', 2: 'span-2', 3: 'span-3up'}


def file_names(plate):
    if 'video' in plate:
        return [plate['video']]
    if 'svg' in plate:
        return [plate['svg']]
    return [variant[0] for variant in plate['variants']]


def picture(figure, item, slug, media, columns, first):
    root = f'/art/{slug}/'
    key = item['art']
    plate = media[key]
    size = {k: str(plate[k]) for k in ('width', 'height')}
    alt = item['alt']
    attrs = {'class': 'case-plate plate-bleed', 'data-art': key}
    if 'video' in plate:
        container = ET.SubElement(figure, 'div', attrs)
        poster = file_names(media[plate['poster']])[-1]
        video = ET.SubElement(container, 'video', {
            **size, 'controls': '', 'playsinline': '', 'preload': 'none',
            'aria-label': alt, 'poster': root + poster, 'src': root + plate['video']
        })
        ET.SubElement(video, 'a', {'href': root + plate['video']}).text = alt
        return
    url = root + file_names(plate)[-1]
    art = ET.SubElement(figure, 'a', {
        **attrs, 'href': url, 'target': '_blank', 'rel': 'noopener',
        'aria-label': alt + ' Open full size in a new tab.'
    })
    img = {**size, 'alt': alt, 'decoding': 'async', 'loading': 'eager' if first else 'lazy'}
    if first:
        img['fetchpriority'] = 'high'
    if 'variants' in plate:
        variants = plate['variants']
        img['srcset'] = ', '.join(f'{root}{f} {w}w' for f, w, h in variants)
        desktop = f'{round(75 / columns)}vw'
        tablet = '50vw' if columns == 2 else '100vw'
        sizes = f'(max-width: 679px) 100vw, (max-width: 840px) {tablet}, {desktop}'
        img['sizes'] = sizes if first else 'auto, ' + sizes
        img['src'] = root + variants[min(1, len(variants)-1)][0]
    else:
        img['src'] = url
    # The caption rail narrows the available art space just above 840px.
    # Give a detailed figure an intermediate size before using its phone version.
    layouts = [
        ('compact', '(min-width: 540px) and (max-width: 719px), (min-width: 841px) and (max-width: 999px)'),
        ('mobile', '(max-width: 679px)'),
    ]
    if any(item.get(name) for name, _ in layouts):
        art = ET.SubElement(art, 'picture')
        for name, condition in layouts:
            if not item.get(name):
                continue
            version = media[item[name]]
            source = {k: str(version[k]) for k in ('width', 'height')}
            source['media'] = condition
            if version.get('svg'):
                source['srcset'] = root + version['svg']
            else:
                source['srcset'] = ', '.join(f'{root}{f} {w}w' for f, w, h in version['variants'])
                source['sizes'] = '100vw'
            ET.SubElement(art, 'source', source)
    ET.SubElement(art, 'img', img)


def gallery_rows(section, slug, media):
    for i, row in enumerate(section['rows']):
        layout = section.get('layout', {}).get(str(i), '')
        if layout not in ('', 'case-detail-gallery', 'wide-first', 'wide-last', 'proportional'):
            raise ValueError(f'Unknown image group {layout}')
        classes = f'case-gallery case-pair {SPANS[len(row)]} {layout}'.rstrip()
        gallery = ET.Element('div', {'class': classes})
        if layout == 'proportional':
            ratios = [media[x['art']]['width'] / media[x['art']]['height'] for x in row]
            # Fractional tracks that add up to less than 1 leave space unused.
            scale = 1 / min(ratios)
            gallery.set('style', ' '.join(f'--ratio-{i}:{ratio * scale:.6f}fr;' for i, ratio in enumerate(ratios)))
        for j, item in enumerate(row):
            figure = ET.SubElement(gallery, 'figure')
            first = section['id'] == 'overview' and i == 0
            picture(figure, item, slug, media, len(row), first)
            if item.get('caption'):
                caption = ET.SubElement(figure, 'figcaption')
                caption.text = item['caption']
                if 'link' in item:
                    label, detail = item['link']
                    caption.text += ' '
                    url = f'/art/{slug}/' + file_names(media[detail])[-1]
                    ET.SubElement(caption, 'a', {'href': url, 'target': '_blank', 'rel': 'noopener'}).text = label
        yield gallery

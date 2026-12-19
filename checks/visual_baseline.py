"""Check portfolio navigation, typography, artwork and chapter maps in Chrome."""
import argparse
import sys
from pathlib import Path
from urllib.parse import urljoin

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "source/site-preview"))
from case_page import FOLDERS, article
from shell import CV_URL

PROJECTS = {slug: article(slug)[0] for slug in FOLDERS}


def track_entrance(page):
    """Watch actual paints, including the frames before the network is ready."""
    page.add_init_script("""(() => {
        if (self !== top) return;
        const frames = window.entranceFrames = [];
        const sample = () => {
            if (window.entranceDone) return;
            const hero = document.querySelector('main:not(.departing) [data-hero-stage]');
            const trail = document.querySelector('.shell-trail');
            const title = document.querySelector('#case-title');
            if (hero && title && trail && getComputedStyle(title).visibility === 'visible') {
                const info = document.querySelector('.study-info');
                const plate = document.querySelector('[data-case-intro] .case-body > :first-child');
                const top = el => el.getBoundingClientRect().top + scrollY;
                frames.push([hero.clientHeight, top(title), top(info), top(plate),
                             trail.scrollWidth - trail.clientWidth - trail.scrollLeft,
                             trail.children.length === 4 && trail.querySelectorAll('sup').length === 3
                                 && !trail.querySelector('.owner-name sup'), scrollY]);
            }
            requestAnimationFrame(sample);
        };
        requestAnimationFrame(sample);
    })()""")


def check_entrance(page, slug, via_map):
    page.wait_for_function("window.entranceFrames.length >= 2")
    frames = page.evaluate("() => { window.entranceDone = true; return window.entranceFrames; }")
    for label, values in zip(("hero", "title", "Info", "first plate"), zip(*frames)):
        assert max(values) - min(values) <= 1, (slug, label, min(values), max(values))
    assert all(abs(row[4]) <= 1 and row[5] for row in frames), (slug, "path not ready")
    assert page.evaluate("""() => !document.querySelector('.page-glass') &&
        document.querySelector('.home-network').lens?.force === 0"""), "reduce motion should skip refraction"
    if via_map:
        height = min(480, max(280, page.viewport_size["height"] * .44))
        assert abs(frames[0][0] - height) <= 1, (slug, "first frame used the direct entrance")


def check_toolbar(page):
    assert page.locator(".owner-name sup, .shell-action sup").count() == 0, "unexpected toolbar count"
    assert page.locator(".shell-trail .owner-name").inner_text() == "Bocheng Meng"
    assert page.locator(".shell-trail [title]:visible").evaluate_all("""links => links.every(link =>
        link.firstChild.textContent === link.title && link.childElementCount === 1 &&
        Number(link.querySelector('sup[aria-hidden="true"]')?.textContent) > 0)
    """), "toolbar path labels and counts"
    cv = page.get_by_role("link", name="CV", exact=True)
    assert cv.get_attribute("href") == CV_URL and cv.get_attribute("target") == "_blank"
    assert cv.evaluate("""el => {
        const r = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
    }"""), "CV link covered"
    assert page.locator(".owner-toolbar .c-bUIkFP:visible").evaluate_all("""buttons =>
        buttons.length >= 2 && buttons.every(el =>
            getComputedStyle(el).borderRadius === el.getBoundingClientRect().height / 8 + 'px')
    """), "toolbar corner radius"


def check_layout(page, slug, project_id):
    """Check actual type, rail alignment and the mobile path after web fonts settle."""
    issues = page.evaluate("""async projectId => {
        await document.fonts.ready;
        const settle = () => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
        await settle();
        const issues = [];
        const all = selector => [...document.querySelectorAll(selector)];
        const rect = node => node.getBoundingClientRect();
        const near = (value, target) => Math.abs(parseFloat(value) - target) < 0.25;
        const gap = (first, next) => rect(next).top - rect(first).bottom;
        const check = (ok, label) => { if (!ok) issues.push(label); };
        const small = innerWidth <= 520, rail = innerWidth > 840;
        const hero = document.querySelector('iframe[data-project-hero]');
        check(hero.clientHeight >= innerHeight - 1 && getComputedStyle(hero).position === 'fixed',
              'home network is not pinned behind the article');
        const routes = [...hero.contentDocument.querySelectorAll('a.map-label-button[target="_parent"]')];
        for (const selector of ['.owner-name', '[data-home-direction]', '[data-home-skill]']) {
            const crumb = document.querySelector('.shell-trail ' + selector);
            const link = routes.find(a => a.href === crumb?.href);
            check(!!link, 'missing project map link to ' + selector);
            if (link && selector !== '.owner-name')
                check(crumb.querySelector('sup')?.textContent === link.querySelector('.map-count')?.textContent,
                    'toolbar and map counts differ for ' + selector);
            if (link && link.tabIndex === 0)
                check(getComputedStyle(link).pointerEvents === 'auto', 'inactive project map link ' + selector);
        }
        const title = hero.contentDocument.querySelector('[data-node-id="' + projectId + '"]');
        check(title && rect(title).width > 0, 'missing opening label');
        check(!title?.matches('a[href]'), 'current project links to itself');
        if (title) {
            const box = rect(title);
            check(box.left >= -0.5 && box.right <= hero.clientWidth + 0.5 &&
                  box.top >= -0.5 && box.bottom <= hero.clientHeight + 0.5, 'opening label clipped');
            for (const other of hero.contentDocument.querySelectorAll('.map-label:not([hidden])')) {
                if (other.contains(title) || +getComputedStyle(other).opacity < .2) continue;
                const r = rect(other);
                const x = Math.min(box.right, r.right) - Math.max(box.left, r.left);
                const y = Math.min(box.bottom, r.bottom) - Math.max(box.top, r.top);
                // Both buttons have a four pixel transparent inset on each side.
                check(x <= 8 || y <= 8, 'opening label covered by ' + other.textContent);
            }
        }
        const shortRail = rail && innerWidth <= 1100 && innerHeight < 370;
        const narrowRail = rail && innerWidth <= 960;
        const titleSize = small || shortRail ? [19.2, 27.84] : narrowRail ? [24, 30] : [28, 35];
        const type = [
            ['h1', ...titleSize, 300, 'capitalize'],
            ['.study-info p, .study-chapter-copy p, .study-facts dd, figcaption, .plate-note', 12.5, 16.875, 400],
            ['.case-body > :is(p, ol, ul, blockquote)', 16, 23.2, 400],
            ['.case-body h3', 19.2, 27.84, 700],
            ['.case-body h4', 16, 23.2, 700],
            ['[data-info-label], [data-chapter-heading]', 11, 11, 300],
            ['.study-facts dt', 11, 16.875, 300],
        ];
        for (const [selector, size, leading, weight, transform = 'none'] of type) {
            const face = weight === 300 ? 'sohne-mono' : 'areal';
            for (const el of all(selector)) {
                const s = getComputedStyle(el);
                check(s.fontFamily.toLowerCase().startsWith(face) && near(s.fontSize, size)
                    && near(s.lineHeight, leading) && +s.fontWeight === weight
                    && s.textTransform === transform, 'type ' + selector);
                check(el.scrollWidth <= el.clientWidth + 1, 'overflow ' + selector);
            }
        }
        for (const family of ['areal', 'sohne-mono'])
            check([...document.fonts].some(f => f.family === family && f.status === 'loaded'), family);
        for (const el of all('#case-title, #case-title .study-phrase')) {
            const s = getComputedStyle(el);
            check(near(s.letterSpacing, -.05 * titleSize[0]) && near(s.wordSpacing, -.18 * titleSize[0]),
                'project title spacing');
        }
        for (const el of all('.case-body :is(h3, h4), .case-body :is(h3, h4) code'))
            check(getComputedStyle(el).color === 'rgb(127, 121, 119)', 'subheading color ' + el.textContent);
        const plate = 'figure, .study-pair, .soundwalk-feature';
        const factRule = getComputedStyle(document.querySelector('.study-facts > div')).borderBottom;
        const facts = rect(document.querySelector('.study-facts'));
        for (const value of all('.study-facts dd')) {
            check(near(rect(value).left, facts.left + facts.width / 2)
                && getComputedStyle(value).textAlign === 'start', 'Info value alignment');
        }
        const summary = document.querySelector('.study-info p');
        const infoLabel = document.querySelector('[data-info-label]');
        check(near(gap(infoLabel, summary), 12) && near(facts.top - rect(summary).bottom, 24),
            'Info summary spacing');
        if (rail) {
            const info = document.querySelector('.study-info');
            const index = document.querySelector('.study-index');
            check(index && near(gap(info, index), 20) && getComputedStyle(index.parentElement).position === 'sticky',
                'pinned Info spacing');
        }
        // Measure the spaces themselves. Rule heights, type metrics and grid
        // positions can be fractional even when the spacing is a multiple of four.
        const onGrid = (value, step = 4) => near(value, Math.round(parseFloat(value) / step) * step);
        for (const stage of all('[data-plate="icons"] .plate-stage')) {
            const [mark, icons] = [...stage.children].map(rect);
            check(stage.childElementCount === 2 && near(mark.width, icons.width)
                && near(mark.height, icons.height), 'wordmark and icon panel sizes');
            check(near(icons.left - mark.right, 16) || near(icons.top - mark.bottom, 16),
                'wordmark and icon panel spacing');
        }
        for (const el of all('.owner-toolbar, .shell-trail, .owner-toolbar .c-bUIkFP, ' +
                '.case-body > *, .plate-stage, .plate-sheet, .plate-unit, .soundwalk-feature, ' +
                '.diagram-grid, .diagram-item, .diagram-x, .diagram-y, figcaption, .plate-note, li')) {
            const css = getComputedStyle(el);
            for (const prop of ['marginTop', 'marginBottom', 'paddingTop', 'paddingRight',
                                'paddingBottom', 'paddingLeft', 'rowGap', 'columnGap']) {
                const value = css[prop];
                if (value === 'normal') continue;
                const fine = el.matches('[data-plate="script"] .plate-sheet') && prop === 'paddingBottom';
                check(onGrid(value, fine ? 2 : 4), 'spacing ' + el.localName + ' ' + prop + ' ' + value);
            }
        }
        check(factRule === '1px solid rgb(234, 230, 229)', 'Client rule');
        for (const row of all('.study-facts > div'))
            check(getComputedStyle(row).borderBottom === factRule, 'Info row rule');
        for (const side of all('.study-info, .study-chapter-copy')) {
            const label = side.querySelector('.c-gpJXAo');
            const chapter = label.hasAttribute('data-chapter-heading');
            const copy = chapter && rail ? document.getElementById(label.querySelector('a').hash.slice(1))
                : chapter ? side.nextElementSibling : document.querySelector('[data-case-intro] .case-body');
            const style = getComputedStyle(label);
            check(style.borderBottom === factRule, 'rule ' + label.textContent);
            const intro = side.querySelector('p');
            const rule = chapter && rail ? all('[data-chapter-heading]').at(-1) : label;
            check(near(gap(rule, intro), 12), 'intro below rule ' + label.textContent);
            if (chapter) {
                check(side.childElementCount === 2 && side.firstElementChild === label, 'chapter row ' + label.id);
                check(rect(intro).height >= 2 * 16.875 - 1, 'short chapter intro ' + label.id);
                if (rail) {
                    const link = label.querySelector('a');
                    check(link && getComputedStyle(link).textDecorationLine === 'none', 'link ' + label.id);
                }
            }
            if (rail && chapter) {
                // Notes now share one slot under the index. Each article still
                // starts one heading and one rule gap below the section start.
                const padding = parseFloat(getComputedStyle(copy).paddingTop);
                const start = parseFloat(getComputedStyle(copy).getPropertyValue('--case-section-start'));
                check(near(padding, start + rect(label).height + 12), 'article inset ' + label.id);
            } else if (rail) {
                check(near(rect(intro).top, rect(copy.firstElementChild).top), 'copy alignment ' + label.textContent);
            } else {
                check(near(gap(side, copy.firstElementChild), 44), 'mobile intro gap ' + label.textContent);
            }
            if (rail) {
                const texts = [...copy.children].filter(el => el.matches('p, h3, h4, ul, ol, blockquote'));
                for (const el of texts) check(near(rect(el).left, rect(texts[0]).left), 'text edge ' + label.id);
            }
            for (const el of [...copy.children].slice(1)) {
                const prev = el.previousElementSibling;
                if (el.matches(plate) && prev.matches(plate))
                    check(near(gap(prev, el), 16), 'plate spacing ' + label.id);
                if (el.matches('p,h4') && prev.matches('h3,h4'))
                    check(near(gap(prev, el), 12), 'heading spacing ' + label.id);
            }
        }
        const toolbar = document.querySelector('.shell-trail');
        const overflow = toolbar.scrollWidth - toolbar.clientWidth;
        const current = toolbar.querySelector('.shell-project-title');
        const style = getComputedStyle(toolbar);
        check(style.overflowX === 'auto' && style.scrollSnapType === 'none' && style.columnGap === '4px',
            'continuous breadcrumb scrolling');
        check(rect(current).left >= rect(toolbar).left - 1 && rect(current).right <= rect(toolbar).right + 1,
            'current project clipped');
        for (const el of all('.owner-toolbar .c-bUIkFP')) {
            const s = getComputedStyle(el);
            check(s.fontFamily.startsWith('sohne-mono') && s.fontWeight === '300' && s.whiteSpace === 'nowrap'
                && s.backdropFilter === 'blur(6px)' && s.textTransform === 'none'
                && el.scrollWidth <= el.clientWidth + 1, 'toolbar ' + el.textContent);
        }
        if (overflow > 2) {
            toolbar.scrollLeft = overflow / 2;
            await settle();
            const s = getComputedStyle(toolbar);
            check(Math.abs(toolbar.scrollLeft - overflow / 2) <= 1 && parseFloat(s.getPropertyValue('--fade-left')) > 0
                && parseFloat(s.getPropertyValue('--fade-right')) > 0, 'path fades');
            check([...toolbar.children].every(el => getComputedStyle(el).maskImage.includes('linear-gradient')),
                'individual button masks');
            toolbar.scrollLeft = overflow;
        }
        return issues;
    }""", project_id)
    assert not issues, (slug, issues)


def check_short_rail(page):
    """Keep the last chapter intro and the start of its article visible in landscape."""
    start = page.viewport_size
    try:
        for width, height in ((844, 390), (896, 320)):
            page.set_viewport_size({"width": width, "height": height})
            result = page.evaluate("""async () => {
                const settle = () => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
                await settle();
                const rail = [...document.querySelectorAll('.study-chapter-copy')].at(-1);
                const first = [...document.querySelectorAll('[data-case-section] .case-body')].at(-1).firstElementChild;
                first.scrollIntoView({behavior: 'instant', block: 'start'});
                await settle();
                const label = rail.querySelector('[data-chapter-heading]').getBoundingClientRect();
                const intro = rail.querySelector('p').getBoundingClientRect();
                const current = rail.querySelector('a[aria-current="location"]');
                const index = rail.closest('.study-index');
                const marker = getComputedStyle(index, '::after');
                const firstTop = first.getBoundingClientRect().top;
                const title = document.querySelector('h1').getBoundingClientRect();
                const toolbar = document.querySelector('.owner-account img').getBoundingClientRect();
                return [title.top >= toolbar.bottom, label.top >= title.bottom, firstTop < innerHeight,
                    intro.bottom <= innerHeight + 1, Math.abs(intro.top - firstTop) <= 1,
                    Math.abs(firstTop - label.bottom - 12) <= 1,
                    !!current && marker.opacity === '1' && Math.abs(parseFloat(marker.left) - label.width/2) < 1,
                    Math.abs(index.getBoundingClientRect().top + parseFloat(index.style.getPropertyValue('--mark-y'))
                        - (label.top + label.height / 2)) < 1];
            }""")
            assert all(result), ("short rail", width, height, result)
    finally:
        page.set_viewport_size(start)


def check_chapter_surface(page, slug):
    """Keep the drawing surface full bleed and the chapter aligned to the text grid."""
    fits = page.locator("#chapter-map").evaluate("""frame => {
        const doc = frame.contentDocument;
        const slot = document.querySelector('[data-reveal-window]').getBoundingClientRect();
        const stage = doc.querySelector('nav.map').getBoundingClientRect();
        const outer = frame.getBoundingClientRect();
        const ratio = frame.contentWindow.devicePixelRatio;
        const covers = canvas => {
            const box = canvas.getBoundingClientRect();
            return outer.left + box.left <= 1 && outer.top + box.top <= 1 &&
                outer.left + box.right >= document.documentElement.clientWidth - 1 &&
                outer.top + box.bottom >= document.documentElement.clientHeight - 1 &&
                Math.abs(canvas.width - box.width * ratio) <= 1 &&
                Math.abs(canvas.height - box.height * ratio) <= 1;
        };
        const canvases = [...doc.querySelectorAll('nav.map canvas')];
        return canvases.length > 0 && canvases.every(covers) &&
            Math.abs(outer.left + stage.left - slot.left) <= 1 &&
            Math.abs(stage.width - slot.width) <= 1 && Math.abs(stage.height - slot.height) <= 1 &&
            Math.abs(stage.top + stage.height / 2 - outer.height / 2) <= 1 &&
            getComputedStyle(doc.querySelector('nav.map')).overflow === 'visible';
    }""")
    assert fits, f"{slug}: chapter map clipped or moved off its grid"


def check(browser, base, width):
    page = browser.new_page(viewport={"width": width, "height": 850}, reduced_motion="reduce",
                            has_touch=width <= 840, is_mobile=width <= 840)
    track_entrance(page)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("response", lambda r: errors.append(f"{r.status} {r.url}") if r.status >= 400 and r.url.startswith(base) else None)
    page.goto(base + "?direction=digital-experiences&skill=ux-design")
    page.wait_for_function("!!document.querySelector('.home-network')?.portfolioMapNavigation?.skill")
    skill = page.locator("[data-home-skill]")
    assert skill.get_attribute("title") == "Product interfaces"
    assert page.locator("[data-home-direction] sup").inner_text() == "3"
    assert skill.locator("sup").inner_text() == "2"
    check_toolbar(page)
    home = page.locator(".home-network")
    projects = home.evaluate("""async frame => {
        const nodes = frame.portfolioMapNavigation.nodes;
        const thumbs = new Set(nodes.map(node => node.thumb).filter(Boolean));
        if (thumbs.size !== 16) throw Error("Missing thumbnails");
        await Promise.all([...thumbs].map(src => {
            const image = new Image();
            image.src = new URL(src, frame.contentDocument.baseURI);
            return image.decode();
        }));
        return Object.fromEntries(nodes.filter(n => n.kind === 'project' && n.thumb).map(n => [n.slug, n.id]));
    }""")
    assert len(projects) == 10 and projects.keys() == PROJECTS.keys(), projects
    assert page.request.get(urljoin(base, "work/bull-user-echo/")).status == 200
    home.content_frame.locator("body").evaluate(
        "() => parent.postMessage({type: 'portfolio:open-project', slug: 'bull-user-echo'}, location.origin)")
    for slug in sorted(PROJECTS):
        url = urljoin(base, f"work/{slug}/")
        if slug == "bull-user-echo":
            page.wait_for_url(url + "*")
            page.wait_for_selector("html[data-from-map]", state="attached")
        else:
            page.goto(url)
        page.wait_for_selector("[data-project-framed]", state="attached")
        page.evaluate("document.fonts.ready")
        check_entrance(page, slug, slug == "bull-user-echo")
        case = PROJECTS[slug]
        sections = case["sections"]
        heading = page.locator("#case-title")
        assert heading.text_content() == case["title"], slug
        assert heading.inner_text() == " ".join(w[:1].upper() + w[1:] for w in case["title"].split(" ")), slug
        assert heading.evaluate("el => getComputedStyle(el).color") == "rgb(74, 66, 64)", slug
        assert page.locator("[data-case-section]").count() == len(sections)
        title = page.locator(".shell-project-title")
        assert title.evaluate("el => el.firstChild.textContent") == case["title"]
        assert title.locator("sup").inner_text() == str(len(sections))
        check_toolbar(page)
        check_layout(page, slug, projects[slug])
        labels = page.locator(".c-cUoLFD > .c-gpJXAo")
        prefixes = labels.evaluate_all("els => els.map(el => getComputedStyle(el, '::before').content)")
        assert labels.all_text_contents() == ["Info", *(s["label"] for s in sections)], slug
        assert all(prefix.startswith('"/"') for prefix in prefixes), prefixes
        assert page.evaluate("document.body.scrollWidth <= innerWidth && "
                             "document.querySelector('.shell-path').getBoundingClientRect().right <= "
                             "document.querySelector('.shell-action').getBoundingClientRect().left + 1"), slug
        roots = [*case["intro"], *(block for section in sections for block in section["body"])]
        expected = [urljoin(base, e.get("src").lstrip("/")) for block in roots
                    for e in block.iter() if e.tag in ("img", "video")]
        actual = page.locator("main img, main video").evaluate_all("els => els.map(el => el.src)")
        assert actual == expected, (slug, actual, expected)
        page.locator("main figure").evaluate_all("""async figures => {
            const artwork = [];
            for (const figure of figures) {
                const seen = new Set();
                for (const img of figure.querySelectorAll('img')) {
                    const repeat = seen.has(img.src);
                    if (repeat ? img.alt !== '' || img.getAttribute('aria-hidden') !== 'true'
                               : !img.alt.trim() || img.hasAttribute('aria-hidden')) throw Error(img.src);
                    seen.add(img.src);
                    img.loading = 'eager';
                    artwork.push(img);
                }
            }
            await Promise.all(artwork.map(async img => {
                await img.decode();
                if (!img.naturalWidth) throw Error(img.src);
            }));
        }""")
        page.locator("[data-reveal-window]").first.evaluate("el => el.scrollIntoView({block:'center'})")
        page.wait_for_function("!!document.querySelector('[data-case-backdrop]')?.caseMapRuntime?.orbitBy")
        frame = page.frame_locator("#chapter-map")
        frame.locator("a.map-label-button").last.wait_for(state="attached")
        check_chapter_surface(page, slug)
        links = frame.locator("a.map-label-button")
        assert links.evaluate_all("els => els.map(el => el.hash.slice(1))") == [s["id"] for s in sections], slug
        assert links.all_text_contents() == [
            f"{i}. {s['label']}" for i, s in enumerate(sections, 1)
        ], slug
        if width == 1440 and slug in {"bull-user-echo", "novoprotein-web"}:
            check_short_rail(page)
        assert not errors, (slug, errors)
    page.goto(urljoin(base, "work/the-red-pack/layout/#design"))
    page.wait_for_url(urljoin(base, "work/the-red-pack/#3-transparent-smart-panel"))
    page.wait_for_function("scrollY > 0")
    assert not errors, errors
    page.close()
    print(f"Chrome {width}px passed the map, {len(projects)} articles, typography, image and chapter checks.", flush=True)


def check_navigation_motion(browser, base, width):
    """A new chapter URL and a return to that URL have different landing points."""
    page = browser.new_page(viewport={"width": width, "height": 850},
                            is_mobile=width <= 840, has_touch=width <= 840,
                            reduced_motion="no-preference")
    track_entrance(page)
    # Include the long desktop article, where reflow well above the viewport
    # can otherwise displace an apparently stable chapter after its font loads.
    chapter = PROJECTS["novoprotein-web"]["sections"][0 if width <= 840 else -1]["id"]
    page.goto(urljoin(base, f"work/novoprotein-web/?via=web-design#{chapter}"))
    page.wait_for_function("""() => {
        const map = document.querySelector('#chapter-map');
        return scrollY > 0 && !document.querySelector('html[data-fitting]') &&
            map?.caseMapRuntime && map.lens?.force === 1 && map.phase?.travel > .99 &&
            ['lens','soft'].includes(map.contentDocument.documentElement.dataset.optics);
    }""")
    page.evaluate("window.sharedMap = document.querySelector('.home-network').contentDocument")
    start = page.evaluate("scrollY")
    page.evaluate("scrollBy(0, 368)")
    page.wait_for_function("offset => scrollY > offset + 360", arg=start)
    position = page.evaluate("scrollY")
    page.locator(".owner-account").click()
    page.wait_for_url(base)
    page.wait_for_function("!document.querySelector('main[data-case-study]')")
    assert page.evaluate("window.sharedMap === document.querySelector('.home-network').contentDocument")
    page.evaluate("window.entranceFrames.length = 0")
    for action, navigate in (("return", page.go_back), ("reload", page.reload)):
        navigate()
        page.wait_for_function("document.querySelector('html[data-from-map]:not([data-fitting])')")
        if action == "return":
            assert page.evaluate("window.sharedMap === document.querySelector('.home-network').contentDocument")
        page.wait_for_function("window.entranceFrames.length >= 2")
        restored = page.evaluate("entranceFrames.map(row => row.at(-1))")
        assert all(abs(y - position) <= 1 for y in restored), (width, f"chapter reset on {action}", position, restored)
    # A chapter is sharp at its centre. Its captions leave early, while
    # the glass canvas and its branches stay present even behind deep copy.
    # The first two openings can share a screen on desktop. Use the final,
    # long chapter to see the full defocus without the next opening arriving.
    page.locator("[data-reveal-window]").last.evaluate("el => el.scrollIntoView({block:'center'})")
    page.wait_for_function("""() => {
        const map = document.querySelector('#chapter-map');
        return map.lens?.veil < .01 && map.phase?.visibility > .98 && !map.inert;
    }""")
    page.locator("[data-reveal-window]").last.evaluate("el => scrollBy(0, el.getBoundingClientRect().height)")
    page.wait_for_function("""() => {
        const map = document.querySelector('#chapter-map');
        return map.lens?.veil > .9 && map.lens.stems > .5 && map.phase?.visibility < .01 &&
            map.inert && +getComputedStyle(map).opacity > .99;
    }""")
    page.close()
    print(f"Chrome {width}px passed animated navigation and chapter history.", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", required=True)
    args = parser.parse_args()
    base = args.base_url.rstrip("/") + "/"
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel="chrome", args=["--enable-unsafe-swiftshader"])
        try:
            for width in (1440, 1920, 820, 390, 320):
                check(browser, base, width)
            for width in (390, 1440):
                check_navigation_motion(browser, base, width)
        finally:
            browser.close()


if __name__ == "__main__":
    main()

"""Check portfolio navigation, typography, artwork and chapter maps in Chrome."""
import argparse
import sys
from pathlib import Path
from urllib.parse import urljoin

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "source/site-preview"))
from case_page import FOLDERS, article

PROJECTS = {slug: article(slug)[0] for slug in FOLDERS}


def check(browser, base, width, font_size, line_height):
    page = browser.new_page(viewport={"width": width, "height": 850}, reduced_motion="reduce",
                            has_touch=width <= 840, is_mobile=width <= 840)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("response", lambda r: errors.append(f"{r.status} {r.url}") if r.status >= 400 and r.url.startswith(base) else None)
    page.goto(base + "?direction=digital-experiences&skill=ux-design")
    page.wait_for_function("!!document.querySelector('.home-network')?.portfolioMapNavigation?.skill")
    skill = page.locator("[data-home-skill]")
    assert skill.get_attribute("title") == "Product interfaces"
    assert skill.locator("sup").inner_text() == "2"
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
        return Object.fromEntries(nodes.filter(n => n.kind === 'project' && n.thumb).map(n => [n.slug, n.title]));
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
        case = PROJECTS[slug]
        sections = case["sections"]
        assert page.locator("h1").inner_text() == case["title"], slug
        assert page.locator("[data-case-section]").count() == len(sections)
        assert page.locator(".shell-project-title sup").inner_text() == str(len(sections))
        assert page.locator(".shell-action button").is_disabled()
        metrics = page.locator(".study-info p").first.evaluate(
            "(p) => { const s = getComputedStyle(p); return [s.fontSize, s.lineHeight, s.fontWeight] }")
        assert metrics == [font_size, line_height, "300"], (slug, metrics)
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
        page.locator("main img").evaluate_all('''async images => {
            for (const img of images) {
                img.loading = 'eager';
                await img.decode();
                if (!img.alt || !img.naturalWidth) throw Error(img.src);
            }
        }''')
        page.locator("[data-reveal-window]").first.evaluate("el => el.scrollIntoView({block:'center'})")
        page.wait_for_function("!!document.querySelector('[data-case-backdrop]')?.caseMapRuntime?.orbitBy")
        frame = page.frame_locator("#chapter-map")
        frame.locator("a.map-label-button").last.wait_for(state="attached")
        assert sorted(frame.locator("a.map-label-button").evaluate_all("els => els.map(el => el.hash.slice(1))")) == sorted(
            s["id"] for s in sections), slug
        assert not errors, (slug, errors)
    page.goto(urljoin(base, "work/the-red-pack/layout/#design"))
    page.wait_for_url(urljoin(base, "work/the-red-pack/#3-transparent-smart-panel"))
    page.wait_for_function("scrollY > 0")
    assert not errors, errors
    page.close()
    print(f"Chrome {width}px passed the map, {len(projects)} articles, typography, image and chapter checks.", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", required=True)
    args = parser.parse_args()
    base = args.base_url.rstrip("/") + "/"
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel="chrome", args=["--enable-unsafe-swiftshader"])
        try:
            check(browser, base, 1440, "16px", "24px")
            check(browser, base, 820, "14px", "20px")
            check(browser, base, 320, "14px", "20px")
        finally:
            browser.close()


if __name__ == "__main__":
    main()

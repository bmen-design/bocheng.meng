"""Exercise the deployed HTML, typography and both embedded canvases in Chrome."""
import argparse
from urllib.parse import urljoin
from playwright.sync_api import sync_playwright


def check(browser, base, width, font_size, line_height):
    page = browser.new_page(viewport={"width": width, "height": 850}, reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("response", lambda r: errors.append(f"{r.status} {r.url}") if r.status >= 400 and r.url.startswith(base) else None)
    page.goto(base + "?direction=digital-experiences&skill=ux-design", wait_until="domcontentloaded")
    page.wait_for_function("!!document.querySelector('.home-network')?.portfolioMapNavigation?.skill")
    assert page.locator("[data-home-skill]").inner_text().lower() == "ux design"
    home_map = page.locator(".home-network")
    project_slugs = home_map.evaluate("""async frame => {
        const nodes = frame.portfolioMapNavigation.nodes;
        for (const src of new Set(nodes.map(node => node.thumb).filter(Boolean))) {
            const image = new Image();
            image.src = new URL(src, frame.contentDocument.baseURI);
            await image.decode();
        }
        return nodes.filter(node => node.kind === 'project' && node.thumb).map(node => node.slug);
    }""")
    assert set(project_slugs) == {
        "novoprotein-web", "novoprotein-identity", "uxtester", "bull-user-echo",
        "the-red-pack", "urban-interactions", "optech-museum", "the-moon-zine", "ldtx", "john-cage",
    }, project_slugs
    assert page.request.get(urljoin(base, "work/bull-user-echo/")).status == 404
    home_map.content_frame.locator("body").evaluate(
        "() => parent.postMessage({type: 'portfolio:open-project', slug: 'the-red-pack'}, location.origin)")
    page.wait_for_url(urljoin(base, "work/the-red-pack/layout/"))
    page.wait_for_function("!!document.querySelector('[data-home-project=\"the-red-pack\"]')?.projectHero")
    page.evaluate("document.fonts.ready")
    assert page.locator("h1").inner_text() == "Project title"
    assert page.locator("[data-case-section]").count() == 5
    metrics = page.locator(".PJLV-ijVENBK-css p").first.evaluate(
        "(p) => { const s = getComputedStyle(p); return [s.fontSize, s.lineHeight, s.fontWeight] }")
    assert metrics == [font_size, line_height, "300"], metrics
    labels = page.locator(".c-cUoLFD > .c-gpJXAo, .project-facts dt > .c-PJLV")
    prefixes = labels.evaluate_all("els => els.map(el => getComputedStyle(el, '::before').content)")
    assert labels.all_text_contents() == [
        "Info", "Client", "Role", "Tools", "Started", "Length", "Context", "Process", "Design", "Reflection",
    ]
    assert all(prefix.startswith('"/"') for prefix in prefixes), prefixes
    assert page.evaluate("document.querySelector('.shell-path').getBoundingClientRect().right <= "
                         "document.querySelector('.shell-action').getBoundingClientRect().left")
    page.locator("[data-reveal-window]").first.evaluate("el => el.scrollIntoView({block:'center'})")
    page.wait_for_function("!!document.querySelector('[data-case-backdrop]')?.caseMapRuntime?.orbitBy")
    assert not errors, errors
    page.close()
    print(f"Chrome {width}px: home navigation, both case canvases and Info typography passed.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", required=True)
    args = parser.parse_args()
    base = args.base_url.rstrip("/") + "/"
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel="chrome", args=["--enable-unsafe-swiftshader"])
        try:
            check(browser, base, 1440, "16px", "24px")
            check(browser, base, 320, "14px", "20px")
        finally:
            browser.close()


if __name__ == "__main__":
    main()

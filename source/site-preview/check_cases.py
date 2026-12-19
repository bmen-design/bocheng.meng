#!/usr/bin/env python3
"""Audit the homepage, the published cases, all artwork and retired routes.

Run python3 site-preview/check_cases.py [--base http://127.0.0.1:4198].
Only the Python standard library is required. The checks never write to the site.
"""
import argparse
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from hashlib import sha256
import json
from pathlib import Path
import re
import sys
from urllib.error import HTTPError, URLError
from urllib.parse import parse_qs, unquote, urldefrag, urljoin, urlsplit
from urllib.request import Request, urlopen
from xml.etree.ElementTree import TreeBuilder

from case_layout import dimensions, manuscript
from case_page import CHAPTER_INTROS, FACTS, FACT_FIELDS, FOLDERS, ROOT as MANUSCRIPTS, article, artwork
from check_sources import POSTERS, check_sources, plate_plan
from shell import CV_URL
from static_site import asset_revision

ROOT = Path(__file__).resolve().parents[1]
PROJECT_SLUGS = ("uxtester", "bull-user-echo", "novoprotein-web", "novoprotein-identity",
             "urban-interactions", "the-red-pack", "optech-museum", "the-moon-zine",
             "ldtx", "john-cage")
CJK = re.compile(r"[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\uf900-\ufaff]")
VOID = set("area base br col embed hr img input link meta param source track wbr".split())

# HTMLParser lowercases SVG attributes. Diagram text uses the shared stylesheet.
SVG_ATTRIBUTES = {
    "svg": {"viewbox", "aria-hidden", "focusable"},
    "g": {"fill"},
    "path": {"d", "transform"},
    "circle": {"cx", "cy", "r"},
    "rect": {"x", "y", "width", "height", "transform", "fill"},
    "polygon": {"points"},
}


class HTML(HTMLParser):
    """Build a small inspectable DOM, including embedded map JSON."""
    def __init__(self, source):
        super().__init__(convert_charrefs=True)
        self.tree = TreeBuilder()
        self.tree.start("document", {})
        self.feed(source)
        self.close()
        self.tree.end("document")
        self.root = self.tree.close()

    def handle_starttag(self, tag, attrs):
        self.tree.start(tag, {k: v or "" for k, v in attrs})
        if tag in VOID:
            self.tree.end(tag)

    def handle_endtag(self, tag):
        if tag not in VOID:
            self.tree.end(tag)

    def handle_data(self, data):
        self.tree.data(data)


def compact(value):
    return " ".join(value.split())


def content(node):
    return compact("".join(node.itertext()))


def selected(root, attr):
    return [n for n in root.iter() if attr in n.attrib]


class Audit:
    def __init__(self, base):
        self.base = base.rstrip("/") + "/"
        self.assets = set()
        self.originals = {}
        self.chapters = self.figures = 0
        self.pages = {}
        self.failures = []
        source = HTML((ROOT / "m-style-grid/dist/index.html").read_text()).root
        self.reference_styles = ["/m-style" + href for link in source.iter("link")
                                 if (href := link.get("href", "")).split("?")[0] in
                                 {"/grid.css", "/account-nav.css"}]
        self.reference_base = source.find(".//style[@id='stitches']").text
        self.revision = asset_revision()

    def check(self, condition, message):
        if not condition:
            self.failures.append(message)

    def url(self, path):
        return urljoin(self.base, path.lstrip("/"))

    def reference(self, path, ref):
        if ref.startswith(("#", "data:", "mailto:")):
            return ref
        absolute = urljoin(self.url(path), ref)
        if urlsplit(absolute).netloc != urlsplit(self.base).netloc:
            self.check(ref.startswith("https://"), f"{path}: unexpected link {ref}")
            return ref
        self.check(absolute.startswith(self.base), f"{path}: link outside this site {ref}")
        return "/" + absolute[len(self.base):]

    def get(self, path):
        with urlopen(self.url(path), timeout=20) as response:
            return response.read().decode("utf-8")

    def document(self, path):
        source = self.get(path)
        self.check("project-cubes" not in source.lower(), f"{path}: excluded slug appears in source")
        root = HTML(source).root
        self.check(root.find("html").get("lang") == "en", f"{path}: document language")
        for el in root.iter():
            for key in ("src", "href", "poster", "data"):
                if el.get(key):
                    el.set(key, self.reference(path, el.get(key)))
            if el.get("srcset"):
                values = []
                for entry in el.get("srcset").split(","):
                    ref, *rest = entry.split()
                    values.append(" ".join([self.reference(path, ref), *rest]))
                el.set("srcset", ", ".join(values))
        if path == "/" or path.startswith("/work/"):
            trail = root.find(".//div[@class='shell-trail']")
            # Each button needs its own fade and backdrop, with clear gaps.
            expected_crumbs = ["a", "a", "a"] + (["span"] if path != "/" else [])
            self.check(trail is not None and [n.tag for n in trail] == expected_crumbs,
                       f"{path}: keep the individual controls on one scrolling trail")
            actions = root.findall(".//div[@class='shell-action']/*")
            self.check(len(actions) == 1 and actions[0].tag == "a" and content(actions[0]) == "CV"
                       and actions[0].get("href") == CV_URL and CV_URL.startswith("https://drive.google.com/file/d/")
                       and actions[0].get("target") == "_blank"
                       and {"noopener", "noreferrer"} <= set(actions[0].get("rel", "").split()),
                       f"{path}: CV must open the shared Drive file in a new tab")
            self.check(root.find(".//button") is None,
                       f"{path}: unexpected button outside the canvases")
            styles = [link.get("href") for link in root.iter("link") if link.get("rel") == "stylesheet"]
            expected = self.reference_styles + ["/editions-map/areal.css", "/site/shell.css"]
            # The preview is unversioned. Exports must use this build's cache key.
            expected.extend("/site/" + name + ".css" for name in
                            ("case", "case-gallery", "study-stack", "study-diagrams", "depth"))
            suffix = "?v=" + self.revision if styles != expected else ""
            exported = [ref + suffix if ref.startswith("/site/") else ref for ref in expected]
            self.check(len(self.reference_styles) == 2 and styles == exported,
                       f"{path}: changed grid or missing shared Areal typography")
            self.check([n.get("src") for n in root.iter("script") if n.get("src")] ==
                       ["/site/home-route.js" + suffix], f"{path}: missing shared route")
            for iframe in root.iter("iframe"):
                src = iframe.get("src", "")
                self.check(src == src.partition("?")[0] + suffix, f"{path}: mismatched map revision")
                iframe.set("src", src.partition("?")[0])
            self.check(root.find(".//html[@class='t-jffJHW']") is not None and
                       root.find(".//meta[@name='theme-color'][@content='#F5F1F0']") is not None and
                       root.find(".//link[@as='font'][@href='/editions-map/assets/areal.woff2']") is not None and
                       root.find(".//link[@as='font'][@href='/m-style/assets/fonts/SohneMono-Buch.woff2']") is not None,
                       f"{path}: expected Dawn palette and Areal and Söhne Mono preloads")
            self.check(root.findtext(".//style[@id='stitches']") == self.reference_base,
                       f"{path}: M+STYLE theme and component base differ from the source")
        for node in root.iter():
            if node.tag not in {"script", "style"}:
                labels = [node.text or "", node.tail or ""]
                labels.extend(v for k, v in node.attrib.items()
                              if k in {"alt", "title", "placeholder", "aria-label"})
                for label in labels:
                    self.check(not CJK.search(label), f"{path}: non-English copy {label[:90]}")
        return root

    def add_assets(self, root, path):
        self.check(root.find(".//base") is None, f"{path}: unexpected base URL")
        for node in root.iter():
            if node.tag == "base":
                continue
            attrs = [node.get(k) for k in ("src", "href", "data", "poster")]
            attrs += [entry.strip().split()[0] for entry in node.get("srcset", "").split(",") if entry.strip()]
            for ref in filter(None, attrs):
                url = urldefrag(self.url(ref)).url
                if urlsplit(url).netloc == urlsplit(self.base).netloc and ref[0] != "#":
                    self.assets.add(url)

    def check_assets(self):
        # CSS masks do not appear in the document's image inventory.
        # Check their URLs against the export allowlist and compare the bytes.
        from preview import SITE_ASSETS
        css = self.get("/site/case-gallery.css")
        layers = set(re.findall(r'url\("\./(masks/[a-z0-9-]+\.(?:png|svg))"\)', css))
        self.check(layers == {path for path in SITE_ASSETS if path.startswith("masks/")},
                   "mask references do not match the static export")
        masks = {self.url("/site/" + name): ROOT / "site-preview" / name for name in layers}
        self.assets.update(masks)

        def check_url(url):
            try:
                original = self.originals.get(url) or masks.get(url)
                method = "GET" if original else "HEAD"
                with urlopen(Request(url, method=method), timeout=30) as res:
                    if res.status != 200 or int(res.headers.get("Content-Length", 0)) <= 0:
                        return f"{url}: empty or unsuccessful resource"
                    if original:
                        mime = {".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml",
                                ".webp": "image/webp", ".mp4": "video/mp4"}
                        if res.headers.get_content_type() != mime[original.suffix]:
                            return f"{url}: incorrect content type"
                        if sha256(res.read()).digest() != sha256(original.read_bytes()).digest():
                            return f"{url}: media bytes differ from the source"
                    path = unquote(urlsplit(url).path)
                    if "/editions-map/assets/portfolio/" in path:
                        if res.headers.get_content_type() != "image/webp":
                            return f"{url}: missing portfolio thumbnail"
            except (URLError, OSError) as exc:
                return f"{url}: {exc}"
        with ThreadPoolExecutor(max_workers=6) as pool:
            self.failures.extend(msg for msg in pool.map(check_url, sorted(self.assets)) if msg)

    def excluded(self, path):
        try:
            with urlopen(self.url(path), timeout=10) as res:
                self.failures.append(f"{path}: retired URL returned {res.status}")
        except HTTPError as exc:
            with exc:
                self.check(exc.code == 404, f"{path}: expected 404, received {exc.code}")
                self.check(exc.read() == (ROOT / "site-preview/404.html").read_bytes(),
                           f"{path}: missing blank error document")

    def navigation(self, page, slug):
        main = page.find(".//main")
        self.check(all(next(page.iter(tag), None) is None for tag in ("dialog", "footer", "details", "summary")),
                   f"{slug}: unrequested page controls")
        forbidden = {n.tag for n in main.iter()} & {"object", "embed", "image", "script", "foreignobject"}
        self.check(not forbidden, f"{slug}: unexpected document embed {sorted(forbidden)}")
        diagrams = main.findall(".//figure[@data-diagram]")
        drawings = [s for fig in diagrams for s in fig.findall("./div[@class='diagram-grid']/div[@class='diagram-item']/svg")]
        # These layouts come from the narrow view of a hash-checked
        # supplemental SVG. The body check below compares every element.
        compact = {"uxtester": "script", "urban-interactions": "soundwalk",
                   "optech-museum": "drawing", "the-red-pack": "drawing"}.get(slug)
        alternatives = main.findall(f".//figure[@data-plate='{compact}']//svg[@class='narrow-diagram']") if compact else []
        self.check(len(alternatives) == int(bool(compact)) and
                   set(main.iter("svg")) == set(drawings + alternatives),
                   f"{slug}: missing or unexpected inline illustration")
        for svg in alternatives:
            self.check(svg.get("role") == "img" and svg.get("aria-label") and
                       all(n.tag in {"svg", "defs", "g", "path", "circle", "rect", "use", "text", "tspan"}
                           and n.get("href", "#").startswith("#") for n in svg.iter()),
                       f"{slug}: invalid narrow illustration")
        for svg in drawings:
            self.check(svg.get("aria-hidden") == "true" and svg.get("focusable") == "false" and
                       re.fullmatch(r"-?\d+ -?\d+ [1-9]\d* [1-9]\d*", svg.get("viewbox", "")),
                       f"{slug}: incomplete diagram viewport")
            for el in svg.iter():
                self.check(el.tag in SVG_ATTRIBUTES and set(el.attrib) <= SVG_ATTRIBUTES[el.tag] and
                           el.get("fill") in (None, "currentColor", "var(--colors-gray3)"),
                           f"{slug}: unexpected SVG shape or attribute in {el.tag}")
        self.check(not list(main.iter("style")), f"{slug}: unexpected inline CSS in case content")
        novo = main.findall(".//figure[@data-brand='novo']")
        self.check(len(novo) == (3 if slug == "novoprotein-web" else 0),
                   f"{slug}: unexpected Novoprotein diagrams")
        path = next((n for n in page.iter() if "shell-path" in n.get("class", "").split()), None)
        self.check(path is not None, f"{slug}: missing project breadcrumbs")
        if path is not None:
            links = [a.get("href") for a in path.iter("a")]
            params = [parse_qs(urlsplit(u).query) for u in links]
            direction, skill = self.entrances.get(slug, (None, None))
            self.check("/" in links and {"direction":[direction]} in params and
                       {"direction":[direction], "skill":[skill]} in params, f"{slug}: wrong primary breadcrumb links")

    def case(self, slug):
        story, files = article(slug)
        path = f"/work/{slug}/"
        page = self.document(path)
        self.add_assets(page, path)
        self.navigation(page, slug)
        self.check(page.find(".//body[@class='case-page']/div[@id='__next']") is not None,
                   f"{slug}: missing case page grid and toolbar styles")
        main = page.find(".//main[@data-case-study]")
        self.check(main is not None and main.get("data-project") == slug, f"{slug}: case not found")
        sections = selected(main, "data-case-section")
        self.chapters += len(sections)
        title = story["title"]
        self.check(content(page.find(".//h1")) == title, f"{slug}: project title")
        self.check(len(selected(main, "data-reveal-window")) == len(sections),
                   f"{slug}: incorrect number of chapter openings")
        self.check(not re.search(r"case-placeholder|lorem ipsum|project title|\b(tbd|todo)\b",
                                 content(main), re.I), f"{slug}: placeholder")
        intro = selected(main, "data-case-intro")
        self.check(len(intro) == 1 and list(main.iter('section')) == intro + sections,
                   f"{slug}: missing or misplaced introduction")
        self.check([content(n) for n in selected(main, "data-info-label")] == ["Info"], f"{slug}: Info")
        self.check([n.tag for n in main] ==
                   ['iframe', 'div', 'section'] + ['div', 'section'] * len(sections), f"{slug}: chapter order")

        def signature(node):
            attributes = tuple(sorted((key.lower(), value) for key, value in node.attrib.items()))
            return (node.tag, attributes, node.text or "",
                    [(signature(child), child.tail or "") for child in node])

        def check_body(section, blocks, label):
            body = section.find("./div[@class='case-body c-gBwTof']")
            self.check(body is not None and [signature(e) for e in body] == [signature(e) for e in blocks],
                       f"{label}: manuscript order, markup or media attributes differ")

        lead = intro[0].find("./div[@class='study-info c-cUoLFD']/div[@class='c-gBwTof']/p")
        self.check(lead is not None and signature(lead) == signature(story["lead"]), f"{slug}: introduction")
        labels = intro[0].findall(".//dl[@class='study-facts']/div/dt")
        values = intro[0].findall(".//dl[@class='study-facts']/div/dd")
        self.check([content(n) for n in labels] == ["Client", "Role", "Tools", "Started", "Length"] and
                   [content(n) for n in values] == [FACTS[slug][key] or "–" for key in FACT_FIELDS],
                   f"{slug}: project facts")
        check_body(intro[0], story["intro"], slug)
        opening = intro[0].find("./div[@class='case-body c-gBwTof']")
        self.check(opening is not None and len(opening) > 0 and opening[0].tag == 'figure'
                   and opening.find('table') is None,
                   f"{slug}: expected opening artwork without a project summary")
        # One shared map survives route changes. Its spacer stays in the article.
        hero = page.find(".//div[@id='__next']/iframe[@data-project-hero]")
        self.check(hero is not None and hero.get("src") == "/editions-map/index.html" and
                   hero.get("data-current-project") == slug and "inert" not in hero.attrib and
                   hero.get("class") == "home-network" and hero.get("tabindex") != "-1" and
                   json.loads(hero.get("data-project-pages", "{}")) == self.pages and
                   len(page.findall(".//iframe")) == 2 and len(selected(main, "data-hero-stage")) == 1,
                   f"{slug}: incorrect shared home network")
        map_path = main.find(".//iframe[@data-case-backdrop]").get("src")
        self.check(map_path == f"/site/{slug}-map.html", f"{slug}: unexpected map URL")
        mp = self.document(map_path)
        self.add_assets(mp, map_path)
        config = json.loads(mp.findtext(".//script[@id='case-content']"))
        marks = config["chapters"]
        chapters = [(s.get("data-chapter-id"), s.get("data-chapter-title")) for s in sections]
        self.check(config["slug"] == slug and config["title"] == title
                   and config["hubId"] == self.hubs[self.entrances[slug][0]]
                   and len({c["id"] for c in marks}) == len(chapters)
                   and [(c["section"], c["en"]) for c in marks] == chapters
                   and chapters == [(s["id"], s["label"]) for s in story["sections"]],
                   f"{slug}: chapter labels or project map differ from the article")
        self.check(set(CHAPTER_INTROS[slug]) == {s["id"] for s in story["sections"]},
                   f"{slug}: chapter introductions do not match the article")
        for section, spec in zip(sections, story["sections"]):
            key = f"{slug}/{spec['id']}"
            rail_path = "./div[@class='study-chapter-copy c-cUoLFD']"
            heading = section.find(rail_path + "/h2")
            self.check(heading is not None and heading.get("id") == spec["id"]
                       and content(heading) == spec["label"]
                       and not re.match(r"^(?:\d+|[IVX]+)\s*[.·]\s", content(heading)),
                       f"{key}: chapter heading or anchor")
            summaries = section.findall(rail_path + "/div[@class='c-gBwTof']/p")
            self.check(len(summaries) == 1 and content(summaries[0])
                       and content(summaries[0]) == CHAPTER_INTROS[slug][spec["id"]],
                       f"{key}: missing or incorrect chapter introduction")
            check_body(section, spec["body"], key)
        self.check_plates(main, slug, files)
        for name, source in files.items():
            url = self.url('/art/' + name)
            self.check(url in self.assets, f"{slug}: unserved source {name}")
            self.originals[url] = source

    def check_mounts(self, figure, slug):
        """Check each visible group, including panes cut from a single board."""
        name = figure.get("data-plate")
        stages = figure.findall(".//div[@class='plate-stage']")
        groups = [stage.findall("./div[@class='plate-unit']") for stage in stages]
        expected = {
            "references": [3, 3], "mars": [2, 2], "panel": [3, 3, 2, 2, 3, 2],
            "topics": [1, 3], "drilldown": [2, 1], "listening": [1, 2],
            "sketch": [2, 2], "edition": [1, 3, 3], "phones": [2, 2],
            "family": [3, 3], "deck": [2, 1, 1, 3, 1, 1, 3, 2, 2],
            "icons": [2], "kit": [3],
        }
        if name in expected:
            self.check(list(map(len, groups)) == expected[name],
                       f"{slug}: unexpected page grouping for {name}")
        if name == "references":
            windows = figure.findall(".//div[@class='plate-window']")
            self.check(len(windows) == 6 and all(w.get("style") == "aspect-ratio:302/302" for w in windows),
                       f"{slug}: check all six photo edges")
            self.check(figure.find(".//div[@data-set='travel']/div/div[@class='plate-sheet']") is not None,
                       f"{slug}: preserve the inset around the personal kit")
        if name == "panel":
            self.check(len(figure.findall(".//span[@class='panel-ink']")) == 13,
                       f"{slug}: missing screen detail repairs")
        if name == "icons":
            crops = [[view.get("style") for view in unit.findall("./div[@class='plate-window']")]
                     for group in groups for unit in group]
            self.check(crops == [["aspect-ratio:680/279"], ["aspect-ratio:560/80"] * 2],
                       f"{slug}: expected the wordmark and two rows of four study icons")
        # The kit contains samples of several sizes.
        if name == "kit":
            return
        for group in groups:
            self.check(len(group) <= 3, f"{slug}: split crowded {name} group")
            if len(group) != 3:
                continue
            ratios = []
            for unit in group:
                view = unit.find(".//div[@class='plate-window']")
                if view is None:
                    continue
                rect = re.fullmatch(r"aspect-ratio:(\d+)/(\d+)", view.get("style", ""))
                image = view.find("img")
                if rect:
                    ratios.append(int(rect[1]) / int(rect[2]))
                elif image is not None:
                    ratios.append(int(image.get("width")) / int(image.get("height")))
            self.check(len(ratios) == 3 and max(ratios) <= min(ratios) * 1.01,
                       f"{slug}: split different page formats in {name}")

    def check_plates(self, main, slug, files):
        _, originals = manuscript(MANUSCRIPTS / FOLDERS[slug], slug)
        plan = plate_plan(slug, originals)
        self.check(set(files) == {name for group in plan for name in group}, f"{slug}: artwork manifest")
        figures = list(main.iter("figure"))
        if slug in {"john-cage", "the-moon-zine"}:
            expected = (["cover", "pinup"] + ["paper"] * 12 if slug == "john-cage"
                        else ["lunar-cover"] + ["binder"] * 17)
            self.check([figure.get("data-plate") for figure in figures] == expected,
                       f"{slug}: preserve the book masks and the full studio photograph")
        example = {"optech-museum": "02", "ldtx": "03", "john-cage": "02"}.get(slug)
        if example:
            found = False
            for section in main.findall(".//div[@class='case-body c-gBwTof']"):
                for i, node in enumerate(section):
                    image = node.find("./div[@class='plate-stage']/img")
                    if image is not None and image.get("src").rsplit("/", 1)[1].startswith(example + "-"):
                        found = i > 0 and section[i-1].tag == "p" and node.get("data-plate") in {"full", "pinup"}
            self.check(found, f"{slug}: missing example or accompanying text")
        if slug == "novoprotein-identity":
            pages = main.findall(".//figure[@data-plate='document']/div[@class='plate-stage']/img")
            self.check([page.get("src") for page in pages] == ["/art/" + group[0] for group in plan[1:13]]
                       and all("style" not in page.attrib for page in pages),
                       "novoprotein: keep the complete research and identity guide pages in order")
            singles = [stage.get("data-set") for stage in main.findall(".//figure[@data-plate='deck']/div")
                       if len(stage) == 1]
            self.check(singles == ["micrograph", "blue", "dark", "orange"],
                       "novoprotein: keep each cover and chapter opener separate")
        if slug == "novoprotein-web":
            photos = main.findall(".//figure[@data-plate='full']//img")
            self.check(any(n.get("src", "").rsplit("/", 1)[-1].startswith("03-") for n in photos),
                       "novoprotein: show the laboratory banner without a mat")
        if slug == "optech-museum":
            pairs = main.findall(".//section[@data-chapter-id='print-hardware']//div[@class='study-pair']")
            numbers = [[img.get("src").rsplit("/", 1)[-1][:2] for img in pair.iter("img")
                        if img.get("aria-hidden") != "true"] for pair in pairs]
            self.check(numbers == [["09", "10"], ["03", "11"], ["12", "13"]],
                       "optech: expected stationery, signature with cards, tote with poster")
            for layer in ("paper-sheet", "paper-detail"):
                self.check(len(main.findall(f".//div[@class='{layer}']/img")) == 2,
                           f"optech: both stationery views require a {layer}")
        if slug == "urban-interactions":
            self.check(main.find(".//figure[@data-plate='full']/div/video") is not None
                       and len(main.findall(".//figure[@data-plate='full']")) == 9,
                       "UABB: the film, site photographs and black boards use their full width")
            detail = main.find(".//div[@class='soundwalk-feature']/div[@class='soundwalk-detail']")
            self.check(detail is not None and detail.get("aria-label") and
                       len(main.findall(".//figure[@data-plate='start']//img")) == 3,
                       "soundwalk: expected the gallery detail and three companion screens")
        if slug == "the-red-pack":
            frame = main.find(".//figure[@data-plate='hardware']")
            studies = frame.findall("./div[@class='hardware-study']") if frame is not None else []
            sequence = frame.find("./div[@class='plate-journey']") if frame is not None else None
            self.check([len(n.findall(".//img")) for n in studies] == [3, 3, 2]
                       and all(n.find("./div/p") is not None for n in studies),
                       "red pack: expected shell, tray and lid studies with their descriptions")
            panels = sequence.findall(".//div[@class='plate-window']") if sequence is not None else []
            self.check(len(panels) == 8 and sequence.get("aria-label") and
                       all(n.get("style") == "aspect-ratio:464/464" and n.find("img") is not None for n in panels),
                       "red pack: expected eight separate storyboard drawings")
        self.figures += len(figures)
        media, groups = [], []
        for figure in figures:
            self.check_mounts(figure, slug)
            nodes = [n for n in figure.iter() if n.tag in {"img", "video"}]
            self.check(nodes and (all(n.tag == "img" for n in nodes) or len(nodes) == 1),
                       f"{slug}: expected a single film or a group of images")
            media.extend(nodes)
            sources = []
            for node in nodes:
                src = node.get("src", "")
                key = src.removeprefix("/art/")
                self.check(src.startswith("/art/") and key in files and "srcset" not in node.attrib and
                           (node.get("width"), node.get("height")) == tuple(map(str, dimensions(files[key]))),
                           f"{slug}: incorrect artwork URL or dimensions for {src}")
                if node.tag == "video":
                    self.check(figure.get("data-plate") == "full" and
                               figure.find("./div[@class='plate-stage']/video") is node,
                               f"{slug}: show the film without a mat")
                    poster = POSTERS.get(key)
                    self.check(poster in files and node.get("poster") == "/art/" + poster,
                               f"{slug}: incorrect film poster for {src}")
                    if poster:
                        sources.append(poster)
                    link = figure.find("./figcaption/a")
                    self.check(node.get("aria-label", "").strip() and "playsinline" in node.attrib and
                               "controls" in node.attrib and link is not None and link.get("href") == src,
                               f"{slug}: missing film label, controls or direct link")
                else:
                    self.check("poster" not in node.attrib and
                               (("data-diagram" in figure.attrib) == (key.endswith(".svg") and "/images/module-" in key)),
                               f"{slug}: incorrect image or diagram structure for {src}")
                    if key in sources:
                        self.check(node.get("alt") == "" and node.get("aria-hidden") == "true",
                                   f"{slug}: repeated pane needs empty alt and aria-hidden for {src}")
                    else:
                        self.check(node.get("alt", "").strip() and "aria-hidden" not in node.attrib,
                                   f"{slug}: missing primary image description for {src}")
                if key not in sources:
                    sources.append(key)
            groups.append(tuple(sources))
        self.check(media == [n for n in main.iter() if n.tag in {"img", "video"}],
                   f"{slug}: artwork outside its figure")
        self.check(groups == plan, f"{slug}: source group or artwork order differs from the approved plan")

    def home(self):
        home = self.document("/")
        frame = home.find(".//iframe[@class='home-network']")
        self.check(frame is not None and frame.get("src") == "/editions-map/index.html", "home canvas missing")
        if frame is not None:
            self.pages = json.loads(frame.get("data-project-pages", "{}"))
            self.check(self.pages == {slug: f"work/{slug}/" for slug in PROJECT_SLUGS},
                       "homepage must include exactly one working entrance per article")
        self.check(all(selected(home, "data-home-" + item) for item in ("root", "direction", "skill")),
                   "home hierarchy controls missing")
        self.add_assets(home, "/")
        self.add_assets(self.document("/editions-map/index.html"), "/editions-map/index.html")
        data = self.get("/editions-map/data/portfolio.js")
        self.check("project-cubes" not in data.lower(), "excluded slug in home canvas catalogue")
        self.home_catalogue(data)
        for filename in ("graph.json", "config.json", "portfolio.js"):
            path = "/editions-map/data/" + filename
            self.assets.add(self.url(path))
            self.check("project-cubes" not in self.get(path).lower(), f"{path}: excluded project data")

    def home_catalogue(self, data):
        """Compare the served catalogue with the tables used for project breadcrumbs."""
        mapping = (ROOT / "Portfolio_2026_Node_Mapping.md").read_text()
        rows = [[cell.strip() for cell in line.strip("|").split("|")]
                for line in mapping.splitlines() if line.startswith("|")]
        branches = [row for row in rows if len(row) == 4 and row[-1].isdigit()]
        entries = [row for row in rows if len(row) == 5 and row[0].endswith("`")]
        owners = {tag: direction for direction, tag, _, _ in branches}
        expected_counts = {tag: int(n) for _, tag, _, n in branches}
        self.check(len(branches) == len(owners) == 6 and Counter(owners.values()) ==
                   {"digital experiences": 3, "graphic systems": 3}, "expected three tags per direction")

        self.entrances = {}
        expected_projects = {}
        expected_links = set()
        for name, tag, key, related, _ in entries:
            title, slug = name.split(" · `")
            slug = slug.rstrip("`")
            expected_projects[slug] = (key.strip("`"), title, tag)
            self.entrances[slug] = tuple(x.lower().replace(" ", "-") for x in (owners.get(tag, ""), tag))
            if related != "—":
                expected_links.add((title, related))
        self.check(len(entries) == len(PROJECT_SLUGS) and set(expected_projects) == set(PROJECT_SLUGS),
                   "expected one mapping entry per project slug")

        nodes = re.findall(r"\{\s*id:\s*(\w+),\s*kind:\s*'(direction|tag)',\s*"
                           r"title:\s*'([^']+)',\s*parentId:\s*(\w+)", data)
        directions = {key: title for key, kind, title, _ in nodes if kind == "direction"}
        tags = {key: title for key, kind, title, _ in nodes if kind == "tag"}
        ids = dict(re.findall(r"const\s+(\w+)\s*=\s*'([^']+)'", data))
        self.hubs = {label.replace(" ", "-"): ids.get(key) for key, label in directions.items()}
        self.titles = {slug: title for slug, (_, title, _) in expected_projects.items()}
        self.check(len(nodes) == len(directions) + len(tags) == 8 and
                   len({ids[key] for key in directions.keys() | tags.keys() if key in ids}) == 8,
                   "home directions and tags must have unique IDs")
        self.check(len(directions) == 2 and {title: directions.get(parent) for _, kind, title, parent in nodes
                                           if kind == "tag"} == owners, "wrong home tag ownership")

        def records(name, pattern):
            # Check the full array so malformed extra records cannot silently disappear.
            match = re.search(rf"\bconst\s+{name}\s*=\s*\[(.*?)\]\s*;", data, re.S)
            body = re.sub(r"//[^\n]*", "", match[1]) if match else ""
            self.check(match and not re.sub(pattern, "", body).strip(" ,\n\t\r"), f"invalid home {name} array")
            return re.findall(pattern, body)

        projects = records("projects", r"project\(\s*'([^']+)',\s*'([^']+)',\s*(\w+)(?:,\s*'([^']+)')?\s*\)")
        by_key = {key: title for key, title, _, _ in projects}
        published = {alias or key: (key, title, tags.get(owner)) for key, title, owner, alias in projects}
        self.check(len(projects) == len(by_key) == len(PROJECT_SLUGS) and set(published) == set(PROJECT_SLUGS),
                   "home canvas project keys and slugs must be unique")
        for slug, entry in expected_projects.items():
            self.check(published.get(slug) == entry, f"{slug}: wrong project key, title or owner")
        counts = Counter(tags.get(owner) for _, _, owner, _ in projects)
        self.check(dict(counts) == expected_counts, f"home branch counts {dict(counts)} differ from {expected_counts}")

        relations = records("relations", r"\[\s*'project:([^']+)',\s*(?:'project:([^']+)'|(\w+))\s*\]")
        labels = {**directions, **tags}
        links = {(by_key.get(key), by_key.get(target) if target else labels.get(node))
                 for key, target, node in relations}
        self.check(len(relations) == len(links) == 5 and links == expected_links,
                   f"wrong home relations, missing {expected_links - links}, unexpected {links - expected_links}")
        thumbnails = set(by_key) | set(re.findall(r"thumb:\s*thumbnail\('([^']+)'\)", data))
        self.assets.update(self.url(f"/editions-map/assets/portfolio/{key}.webp") for key in thumbnails)

    def preflight(self):
        from preview import catalogue, render_home
        projects = catalogue()
        self.check(set(projects) == set(PROJECT_SLUGS), "incomplete article index")
        for slug in projects:
            page = HTML(render_home(slug)).root
            self.navigation(page, slug)
            self.check(content(page.find(".//h1")) == article(slug)[0]["title"], f"{slug}: incorrect title")
            list(artwork(slug))
        check_sources()

    def retired_pages(self):
        blank = self.document("/404.html").find(".//body")
        self.check(blank is not None and not len(blank) and not content(blank),
                   "The shared error page must have an empty body")
        for slug in PROJECT_SLUGS:
            for path in (f"/work/{slug}", f"/work/{slug}/", f"/work/{slug}/index.html",
                         f"/case-study-nodes/maps/{slug}.html", f"/case-study-nodes/maps/{slug}.backdrop.html"):
                if self.pages.get(slug) != f"work/{slug}/" or not path.startswith("/work/"):
                    self.excluded(path)
        legacy = self.get("/work/the-red-pack/layout/")
        self.check("location.replace" in legacy and 'href="../"' in legacy, "missing layout redirect")
        for path in ("/site/hero-frame.html", "/site/layout-map.html", "/site/preview.py", "/site/case-zoom.js",
                     "/art/ldtx/index.json", "/site/articles/ldtx.json", "/site/copy/ldtx.patch", "/work/project-cubes", "/work/not-a-published-project"):
            self.excluded(path)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base", default="http://127.0.0.1:4198", help="running portfolio origin")
    parser.add_argument("--preflight", action="store_true", help="also check local sources and offline layouts")
    args = parser.parse_args()
    audit = Audit(args.base)
    audit.home()
    for slug in PROJECT_SLUGS:
        audit.case(slug)
    audit.retired_pages()
    audit.check(len(audit.originals) == 170, "missing or additional case media")
    audit.check_assets()
    if args.preflight:
        audit.preflight()
    for message in audit.failures:
        print("FAIL", message, file=sys.stderr)
    print(f"Home, {len(audit.pages)} cases, {audit.chapters} chapters, {audit.figures} plates, "
          f"{len(audit.originals)} media hashes, {len(audit.assets)} HTTP resources, {len(audit.failures)} failures")
    return bool(audit.failures)


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (URLError, OSError, ValueError) as error:
        sys.exit(f"Audit could not complete: {error}")

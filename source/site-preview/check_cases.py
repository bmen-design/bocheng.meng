#!/usr/bin/env python3
"""Audit the homepage, its project entrances, the layout sample and retired routes.

Run python3 site-preview/check_cases.py [--base http://127.0.0.1:4198].
Only the Python standard library is required. The checks never write to the site.
"""
import argparse
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import sys
from urllib.error import HTTPError, URLError
from urllib.parse import parse_qs, unquote, urldefrag, urljoin, urlsplit
from urllib.request import Request, urlopen
from xml.etree.ElementTree import TreeBuilder

ROOT = Path(__file__).resolve().parents[1]
PUBLISHED = ("uxtester", "bull-user-echo", "novoprotein-web", "novoprotein-identity",
             "urban-interactions", "the-red-pack", "optech-museum", "the-moon-zine",
             "ldtx", "john-cage")
CJK = re.compile(r"[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\uf900-\ufaff]")
VOID = set("area base br col embed hr img input link meta param source track wbr".split())
MEDIA = {"img": "src", "image": "href", "video": "src", "object": "data"}


class HTML(HTMLParser):
    """Build a small inspectable DOM, including SVG crops and embedded map JSON."""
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
        self.failures = []
        source = HTML((ROOT / "m-style-grid/dist/index.html").read_text()).root
        self.reference_styles = ["/m-style" + href for link in source.iter("link")
                                 if (href := link.get("href", "")).split("?")[0] in
                                 {"/grid.css", "/fonts.css", "/channel-typography.css", "/account-nav.css"}]
        self.reference_base = source.find(".//style[@id='stitches']").text

    def check(self, condition, message):
        if not condition:
            self.failures.append(message)

    def get(self, path):
        with urlopen(urljoin(self.base, path), timeout=20) as response:
            return response.read().decode("utf-8")

    def document(self, path):
        source = self.get(path)
        self.check("project-cubes" not in source.lower(), f"{path}: excluded slug appears in source")
        root = HTML(source).root
        self.check(root.find("html").get("lang") == "en", f"{path}: document language")
        if path == "/" or path.startswith("/work/"):
            styles = [link.get("href") for link in root.iter("link") if link.get("rel") == "stylesheet"]
            self.check(len(self.reference_styles) == 4 and styles[:4] == self.reference_styles,
                       f"{path}: M+STYLE stylesheet order or version differs from the source")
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
        base = root.find(".//base[@href]")
        page_url = urljoin(self.base, path)
        if base is not None:
            page_url = urljoin(page_url, base.get("href"))
        for node in root.iter():
            if node.tag == "base":
                continue
            attrs = [node.get(k) for k in ("src", "href", "data", "poster")]
            attrs += [entry.strip().split()[0] for entry in node.get("srcset", "").split(",") if entry.strip()]
            for ref in filter(None, attrs):
                url = urldefrag(urljoin(page_url, ref)).url
                if urlsplit(url).netloc == urlsplit(self.base).netloc and ref[0] != "#":
                    self.assets.add(url)

    def check_assets(self):
        def check_url(url):
            try:
                with urlopen(Request(url, method="HEAD"), timeout=20) as res:
                    if res.status != 200 or int(res.headers.get("Content-Length", 0)) <= 0:
                        return f"{url}: empty or unsuccessful resource"
                    path = unquote(urlsplit(url).path)
                    if path.startswith("/editions-map/assets/portfolio/"):
                        if res.headers.get_content_type() != "image/webp":
                            return f"{url}: missing portfolio thumbnail"
            except (URLError, OSError) as exc:
                return f"{url}: {exc}"
        with ThreadPoolExecutor(max_workers=6) as pool:
            self.failures.extend(msg for msg in pool.map(check_url, sorted(self.assets)) if msg)

    def excluded(self, path):
        try:
            with urlopen(urljoin(self.base, path), timeout=10) as res:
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
        forbidden = {n.tag for n in main.iter()} & {"object", "embed", "svg", "image"}
        self.check(not forbidden, f"{slug}: unexpected document embed or cropped graphic {sorted(forbidden)}")
        self.check(all(not list(p.iter("strong")) and not list(p.iter("b")) for p in main.iter("p")),
                   f"{slug}: bold markup within a paragraph")
        controls = list(page.iter("button"))
        self.check(len(controls) == 1 and content(controls[0]).upper() == "ABOUT" and "disabled" in controls[0].attrib,
                   f"{slug}: the only button outside the canvases must be the reserved About control")
        path = next((n for n in page.iter() if "shell-path" in n.get("class", "").split()), None)
        self.check(path is not None, f"{slug}: missing project breadcrumbs")
        if path is not None:
            links = [a.get("href") for a in path.iter("a")]
            params = [parse_qs(urlsplit(u).query) for u in links]
            direction, skill = self.entrances[slug]
            self.check("/" in links and {"direction":[direction]} in params and
                       {"direction":[direction], "skill":[skill]} in params, f"{slug}: wrong primary breadcrumb links")

    def layout_sample(self):
        path = "/work/the-red-pack/layout/"
        page = self.document(path)
        self.add_assets(page, path)
        self.navigation(page, "the-red-pack")
        study = page.find(".//main[@data-layout-study]")
        self.check(study is not None, "layout sample missing")
        if study is None:
            return
        home_frame = self.document("/").find(".//iframe[@class='home-network']")
        hero = study.find(".//iframe[@data-project-hero]")
        self.check(home_frame is not None and hero is not None and
                   hero.get("src") == home_frame.get("src") and hero.get("data-home-project") == "the-red-pack",
                   "sample hero must open The Red Pack in the homepage map")
        self.check(hero is not None and "inert" not in hero.attrib and hero.get("tabindex") != "-1",
                   "the sample homepage map must accept pointer and keyboard input")
        figures = study.findall(".//figure")
        self.check(figures and all(f.find("div[@class='case-placeholder']") is not None
                                   and (f.findtext("figcaption") or f.findtext("figcaption/span[@data-caption-text]"))
                                   for f in figures),
                   "sample figures must be empty plates with captions")
        self.check(not any(node.tag in MEDIA for node in study.iter()), "artwork in the layout sample")
        backdrop = study.find("iframe[@data-case-backdrop]")
        map_path = backdrop.get("src")
        map_page = self.document(map_path)
        self.add_assets(map_page, map_path)
        config = map_page.find(".//script[@id='case-content']")
        chapters = [(s.get("data-chapter-id"), s.get("data-chapter-title")) for s in selected(study, "data-case-section")]
        labels = [(n["section"], n["en"]) for n in json.loads(config.text)["chapters"]]
        self.check(chapters == labels, "sample chapter headings disagree with its map")

    def home(self):
        home = self.document("/")
        self.check(any(f.get("src") == "/editions-map/index.html" and "home-network" in f.get("class", "").split()
                       for f in home.iter("iframe")), "home canvas missing")
        self.check(all(selected(home, "data-home-" + item) for item in ("root", "direction", "skill")),
                   "home hierarchy controls missing")
        self.add_assets(home, "/")
        self.add_assets(self.document("/editions-map/index.html"), "/editions-map/index.html")
        data = self.get("/editions-map/data/portfolio.js")
        self.check("project-cubes" not in data.lower(), "excluded slug in home canvas catalogue")
        projects = re.findall(r"^\s+project\('([^']+)', '[^']+', \[([^\]]*)\], \[([^\]]*)\](?:, '([^']+)')?\)", data, re.M)
        self.check({alias or key for key, _, _, alias in projects} == set(PUBLISHED), "home canvas project slugs")
        thumbnails = {key for key, _, _, _ in projects} | set(re.findall(r"thumb:thumbnail\('([^']+)'\)", data))
        self.assets.update(urljoin(self.base, f"/editions-map/assets/portfolio/{key}.webp") for key in thumbnails)
        for filename in ("graph.json", "config.json", "categories.json", "portfolio.js"):
            path = "/editions-map/data/" + filename
            self.assets.add(urljoin(self.base, path))
            self.check("project-cubes" not in self.get(path).lower(), f"{path}: excluded project data")
        tags = dict(re.findall(r"\{id:(\w+), kind:'tag', title:'([^']+)'", data))
        counts = Counter(tags.get(k.strip()) for _, main, extra, _ in projects for k in (main + "," + extra).split(",") if k.strip())
        mapping = (ROOT / "Portfolio_2026_Node_Mapping.md").read_text()
        expected = {tag.strip(): int(n) for tag, n in re.findall(r"^\|[^|]+\|([^|]+)\|[^|]+\|\s*(\d+)\s*\|$", mapping, re.M)}
        self.check(dict(counts) == expected, f"home branch counts {dict(counts)} differ from {expected}")
        directions = {tag.strip(): direction.strip() for direction, tag in
                      re.findall(r"^\| ([^|]+) \| ([^|]+) \|[^|]+\|\s*\d+\s*\|$", mapping, re.M)}
        self.entrances = {}
        for slug, skill in re.findall(r"^\| [^|]+`([a-z-]+)` \| ([^|]+) \|", mapping, re.M):
            self.entrances[slug] = tuple(x.lower().replace(" ", "-") for x in (directions[skill], skill))

    def retired_pages(self):
        blank = self.document("/404.html").find(".//body")
        self.check(blank is not None and not len(blank) and not content(blank),
                   "The shared error page must have an empty body")
        for slug in PUBLISHED:
            for path in (f"/work/{slug}", f"/work/{slug}/", f"/work/{slug}/index.html",
                         f"/case-study-nodes/maps/{slug}.html", f"/case-study-nodes/maps/{slug}.backdrop.html"):
                self.excluded(path)
        for path in ("/site/hero-frame.html", "/work/project-cubes", "/work/not-a-published-project"):
            self.excluded(path)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base", default="http://127.0.0.1:4198", help="running portfolio origin")
    audit = Audit(parser.parse_args().base)
    audit.home()
    audit.layout_sample()
    audit.retired_pages()
    audit.check_assets()
    for message in audit.failures:
        print("FAIL", message, file=sys.stderr)
    print(f"2 pages, {len(PUBLISHED)} homepage project entries, "
          f"{len(audit.assets)} HTTP resources, {len(audit.failures)} failures")
    return bool(audit.failures)


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (URLError, OSError, ValueError) as error:
        sys.exit(f"Audit could not complete: {error}")

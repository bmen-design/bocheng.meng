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

from case_page import article, artwork
from check_sources import check_sources

ROOT = Path(__file__).resolve().parents[1]
PROJECT_SLUGS = ("uxtester", "bull-user-echo", "novoprotein-web", "novoprotein-identity",
             "urban-interactions", "the-red-pack", "optech-museum", "the-moon-zine",
             "ldtx", "john-cage")
CJK = re.compile(r"[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\uf900-\ufaff]")
VOID = set("area base br col embed hr img input link meta param source track wbr".split())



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
                                 {"/grid.css", "/fonts.css", "/channel-typography.css", "/account-nav.css"}]
        self.reference_base = source.find(".//style[@id='stitches']").text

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
            cv = root.find(".//div[@class='shell-action']/*")
            self.check(cv is not None and content(cv) == "CV" and cv.tag == "button"
                       and "disabled" in cv.attrib, f"{path}: CV must remain reserved")
            self.check(all(button is cv or (button.get('class') == 'case-plate' and
                           button.get('type') == 'button' and button.get('aria-haspopup') == 'dialog'
                           and len(button) == 1 and button[0].tag == 'img') for button in root.iter("button")),
                       f"{path}: unexpected button outside the canvases")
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
        def check_url(url):
            try:
                original = self.originals.get(url)
                method = "GET" if original else "HEAD"
                with urlopen(Request(url, method=method), timeout=30) as res:
                    if res.status != 200 or int(res.headers.get("Content-Length", 0)) <= 0:
                        return f"{url}: empty or unsuccessful resource"
                    if original:
                        mime = {".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".mp4": "video/mp4"}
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
        forbidden = {n.tag for n in main.iter()} & {"object", "embed", "svg", "image"}
        self.check(not forbidden, f"{slug}: unexpected document embed or cropped graphic {sorted(forbidden)}")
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
            attributes = tuple(sorted(node.attrib.items()))
            return (node.tag, attributes, node.text or "",
                    [(signature(child), child.tail or "") for child in node])

        def check_body(section, blocks, label):
            body = section.find("./div[@class='case-body c-gBwTof']")
            self.check(body is not None and [signature(e) for e in body] == [signature(e) for e in blocks],
                       f"{label}: manuscript order, markup or media attributes differ")

        lead = intro[0].find("./div[@class='study-info c-cUoLFD']/div[@class='c-gBwTof']/p")
        self.check(lead is not None and signature(lead) == signature(story["lead"]), f"{slug}: introduction")
        check_body(intro[0], story["intro"], slug)
        hero = main.find(".//iframe[@data-project-hero]")
        self.check(hero is not None and hero.get("src") == "/editions-map/index.html" and
                   hero.get("data-home-project") == slug and "inert" not in hero.attrib and
                   hero.get("tabindex") != "-1", f"{slug}: incorrect home network")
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
        for section, spec in zip(sections, story["sections"]):
            key = f"{slug}/{spec['id']}"
            heading = section.find(".//h2")
            self.check(heading is not None and heading.get("id") == spec["id"]
                       and content(heading) == spec["label"], f"{key}: chapter heading or anchor")
            check_body(section, spec["body"], key)
        media = [node for node in main.iter() if node.tag in {"img", "video"}]
        self.figures += len(media)
        expected = ["/art/" + key for key in files]
        self.check(list(dict.fromkeys(n.get('src') for n in media)) == expected, f"{slug}: source file order")
        for node in media:
            self.check(node.get('src') in expected and node.get('width') and node.get('height')
                       and not node.get('srcset') and not node.get('poster'), f"{slug}: artwork URL or dimensions")
            if node.tag == "video":
                self.check(node.get("aria-label") and "playsinline" in node.attrib and "controls" in node.attrib,
                           f"{slug}: film label or controls")
            else:
                self.check(node.get('alt'), f"{slug}: missing image description")
        for name, source in files.items():
            url = self.url('/art/' + name)
            self.check(url in self.assets, f"{slug}: unserved source {name}")
            self.originals[url] = source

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
        from preview import catalogue, render_case
        projects = catalogue()
        self.check(set(projects) == set(PROJECT_SLUGS), "incomplete article index")
        for slug, project in projects.items():
            page = HTML(render_case(project)).root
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
        for path in ("/site/hero-frame.html", "/site/layout-map.html", "/site/preview.py",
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
    audit.check(len(audit.originals) == 165, "missing or additional case media")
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

#!/usr/bin/env python3
"""Audit a running portfolio against its selected artwork, source files, sidebar index and map data.

Run python3 site-preview/check_cases.py [--base http://127.0.0.1:4198].
Only the Python standard library is required. The checks never write to the site.
"""
import argparse
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
from hashlib import sha256
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import sys
from urllib.error import HTTPError, URLError
from urllib.parse import parse_qs, unquote, urldefrag, urljoin, urlsplit
from urllib.request import Request, urlopen
from xml.etree.ElementTree import TreeBuilder

from png_alpha import MATTE, needs_matte, read_index

ROOT = Path(__file__).resolve().parents[1]
LIBRARY = ROOT / "作品集素材总库"
PUBLISHED = ("uxtester", "bull-user-echo", "novoprotein-web", "novoprotein-identity",
             "urban-interactions", "the-red-pack", "optech-museum", "the-moon-zine",
             "ldtx", "john-cage")
CJK = re.compile(r"[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\uf900-\ufaff]")
VOID = set("area base br col embed hr img input link meta param source track wbr".split())
MEDIA = {"img": "src", "image": "href", "video": "src", "object": "data"}
PLATE_STYLES = {"plate-bleed", "plate-frame-light", "plate-frame-dark", "plate-capped"}
ROW_SIZES = {"span-2": 2, "span-3up": 3, "span-4up": 4}
SPANS = {"span-4", *ROW_SIZES}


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


def book_index():
    result = defaultdict(list)
    for line in (LIBRARY / "项目侧栏索引.md").read_text().splitlines():
        if "/case-study.md#" in line and line.startswith("|"):
            label, _, link, anchor = (cell.strip() for cell in line.strip("|").split("|"))
            slug = re.search(r"\]\(([^/]+)/case-study\.md#", link)[1]
            result[slug].append((anchor.strip("`"), label))
    return result


def selected(root, attr):
    return [n for n in root.iter() if attr in n.attrib]


@lru_cache(maxsize=None)
def digest(path):
    return sha256(path.read_bytes()).hexdigest()


class Audit:
    def __init__(self, base):
        self.base = base.rstrip("/") + "/"
        self.assets = set()
        self.failures = []
        self.totals = Counter()
        self.spans = set()
        self.plate_styles = set()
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
                    if path.startswith(("/library/", "/media/")):
                        local = LIBRARY / path[9:] if path.startswith("/library/") else ROOT / "bocheng.meng" / path[1:]
                        if int(res.headers["Content-Length"]) != local.stat().st_size:
                            return f"{url}: served file size differs from the original on disk"
                        if local.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp", ".gif"} and not res.headers.get_content_type().startswith("image/"):
                            return f"{url}: artwork served with {res.headers.get_content_type()}"
            except (URLError, OSError) as exc:
                return f"{url}: {exc}"
        with ThreadPoolExecutor(max_workers=6) as pool:
            self.failures.extend(msg for msg in pool.map(check_url, sorted(self.assets)) if msg)

    def excluded(self, path):
        try:
            with urlopen(Request(urljoin(self.base, path), method="HEAD"), timeout=10) as res:
                self.failures.append(f"{path}: excluded URL returned {res.status}")
        except HTTPError as exc:
            self.check(exc.code == 404, f"{path}: expected 404, received {exc.code}")

    def chapter(self, slug, label, section, edit, records, seen):
        anchor = edit["id"]
        def verify(ok, reason):
            self.check(ok, f"{slug}#{anchor}: {reason}")

        copy = next((n for n in section.iter() if "c-gBwTof" in n.get("class", "").split()), None)
        paragraphs = [content(p) for p in copy.findall("p")] if copy is not None else []
        verify(paragraphs == edit["paragraphs"], "editorial paragraphs or order differ")
        product = slug in {"uxtester", "bull-user-echo", "novoprotein-web"}
        low, high = (80, 140) if product else (50, 90)
        verify(1 <= len(paragraphs) <= (2 if product else 1), "paragraph count")
        verify(low <= len(" ".join(paragraphs).split()) <= high, "chapter word count")
        verify(all(":" not in p for p in paragraphs), "unexpected colon in copy")
        self.totals["paragraphs"] += len(paragraphs)
        if anchor == "overview":
            verify(section.find(".//h1") is not None and not list(section.iter("h2")), "Overview heading")
            info = next((n for n in section.iter() if any(content(c) == "Info" for c in n)), None)
            verify(info is not None and copy in info.iter(), "Overview copy must be inside Info")
        else:
            targets = [h for h in section.iter("h2") if h.get("id") == anchor]
            verify(len(targets) == 1 and content(targets[0]) == label and section.get("aria-labelledby") == anchor,
                   "chapter heading, target or label differs from index")

        rows = [n for n in section.iter() if "case-gallery" in n.get("class", "").split()]
        verify(len(rows) == len(edit["rows"]), "gallery row count")
        for row, plan in zip(rows, edit["rows"]):
            span = plan["span"]
            verify(span in SPANS and span in row.get("class", "").split(), "incorrect grid span")
            self.spans.add(span)
            figures = row.findall("figure")
            verify(1 <= len(figures) <= ROW_SIZES.get(span, 1) and len(figures) == len(plan["plates"]), "grid membership")
            self.totals["grid rows"] += 1
            for figure, plate in zip(figures, plan["plates"]):
                path = plate["file"]
                record = records[path]
                frame = figure.find("div")
                item = frame[0]
                verify(len(frame) == 1 and item.tag in {"video", "img"}, "frame must contain one original")
                verify(unquote(item.get("src", "")) == f"/library/{slug}/{path}", "incorrect original or order")
                caption = content(figure.find("figcaption"))
                verify(caption == plate["caption"] and 5 <= len(caption.split()) <= 12 and ":" not in caption,
                       "caption text or word count")
                verify(item.get("alt", item.get("aria-label")) == caption, "accessible media description")
                width, height = record["width"], record["height"]
                verify((item.get("width"), item.get("height")) == (str(width), str(height)), "original dimensions")
                styles = set(frame.get("class", "").split())
                expected = {plate["frame"]}
                if width < 900:
                    expected.add("plate-capped")
                    verify(span != "span-4", "small original displayed full width")
                verify(styles & PLATE_STYLES == expected and plate["frame"] in PLATE_STYLES - {"plate-capped"},
                       "wrong frame or missing intrinsic-size cap")
                color = plate.get("color")
                if plate["frame"] == "plate-bleed":
                    verify(color is None and "--plate-background" not in frame.get("style", ""), "matte on bare artwork")
                else:
                    verify(bool(re.fullmatch(r"#[0-9a-fA-F]{6}", color or "")) and
                           "--plate-background: " + str(color) in frame.get("style", ""), "missing sampled matte")
                if path.lower().endswith(".png"):
                    sample = read_index().get(record["sha256"])
                    verify(sample is not None, "PNG missing from the pixel audit")
                    transparent = sample is not None and needs_matte(sample)
                    verify(("plate-transparent" in styles) == transparent, "incorrect PNG alpha treatment")
                    if transparent:
                        verify(plate["frame"] == "plate-frame-light" and color == MATTE,
                               "transparent art must use the neutral rectangular frame")
                self.plate_styles.update(expected)
                verify(("plate-scroll" in styles) == (height > 3 * width), "tall image treatment")
                if height > 3 * width:
                    verify(plate["frame"] == "plate-frame-light", "tall image needs a light scroll frame")
                checksum = digest(LIBRARY / slug / path)
                verify(checksum == record["sha256"] and checksum not in seen, "changed or repeated original artwork")
                seen.add(checksum)
                for candidate in item.get("srcset", "").split(","):
                    if not candidate.strip():
                        continue
                    url, descriptor = candidate.split()
                    if url == item.get("src"):
                        verify(descriptor == f"{width}w", "full-resolution candidate has incorrect width")
                        continue
                    if url.startswith(f"/library/{slug}/"):
                        artwork = unquote(url).removeprefix(f"/library/{slug}/")
                        variant = next((v for v in record.get("renditions", []) if v["file"] == artwork), None)
                        verify(variant and descriptor == str(variant["width"]) + "w" and
                               digest(LIBRARY / slug / artwork) == variant["sha256"], "wrong delivery image")
                        self.totals["responsive candidates"] += 1
                        continue
                    stem, size = Path(url).stem.rsplit("-", 1)
                    parent = ROOT / "bocheng.meng" / Path(url.lstrip("/")).parent
                    original = next(parent.glob(stem + ".*"), None)
                    verify(original and digest(original) == checksum and descriptor == size + "w",
                           "responsive candidate refers to other artwork")
                    self.totals["responsive candidates"] += 1
                self.totals["media placements"] += 1

    def project(self, slug, chapters):
        path = "/work/" + slug
        page = self.document(path)
        self.add_assets(page, path)
        sections = selected(page, "data-case-section")
        actual = [(s.get("data-chapter-id"), s.get("data-chapter-title")) for s in sections]
        self.check(actual == chapters, f"{slug}: page section IDs, order or labels disagree with sidebar index")
        identifiers = Counter(n.get("id") for n in page.iter() if n.get("id"))
        self.check(all(n == 1 for n in identifiers.values()), f"{slug}: duplicate DOM IDs")
        self.check(len({i for i, _ in chapters}) == len(chapters), f"{slug}: duplicate index IDs")
        data = json.loads((ROOT / "site-preview/case-editorial" / (slug + ".json")).read_text())
        self.check([s["id"] for s in data] == [a for a, _ in chapters], f"{slug}: editorial/index IDs")
        self.check(page.find(".//main").get("id") == "overview", f"{slug}: missing top anchor")
        records = {r["file"]: r for r in json.loads((LIBRARY / slug / "sources.json").read_text())["media"]}
        rows = [row for chapter in data for row in chapter["rows"]]
        self.check(rows and data[0]["rows"] and rows[0]["span"] == "span-4" and
                   1 <= sum(r["span"] == "span-4" for r in rows) <= 2, f"{slug}: hero or full-width count")
        seen = set()
        for section, (_, label), edit in zip(sections, chapters, data):
            self.chapter(slug, label, section, edit, records, seen)
        media = [n for n in page.find(".//main").iter() if n.tag in MEDIA]
        self.check(len(media) == len(seen), f"{slug}: orphaned or repeated artwork")
        self.totals["chapters"] += len(chapters)
        self.navigation(page, slug)
        map_path = f"/case-study-nodes/maps/{slug}.html"
        maps = [map_path, map_path + "?backdrop=1"]
        for entry in maps:
            doc = self.document(entry)
            data = json.loads(doc.find(".//script[@id='case-content']").text)
            rows = [(c["section"], c["en"]) for c in data["chapters"]]
            self.check(data["slug"] == slug and rows == chapters, f"{entry}: chapter map differs from index")
            self.check(len({c["id"] for c in data["chapters"]}) == len(chapters), f"{entry}: duplicate node IDs")
        self.check(any(f.get("src") == maps[-1] for f in page.iter("iframe")), f"{slug}: missing live chapter map")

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
        config = self.document(backdrop.get("src")).find(".//script[@id='case-content']")
        chapters = [(s.get("data-chapter-id"), s.get("data-chapter-title")) for s in selected(study, "data-case-section")]
        labels = [(n["section"], n["en"]) for n in json.loads(config.text)["chapters"]]
        self.check(chapters == labels, "sample chapter headings disagree with its map")

    def home(self, index):
        for data, name in ((index, "sidebar index"), (json.loads((ROOT / "case-study-nodes/src/chapter-slots.json").read_text()), "map slots")):
            self.check(set(data) == set(PUBLISHED), f"wrong published projects in {name}")
        home = self.document("/")
        self.check(any(f.get("src") == "/editions-map/index.html" and "home-network" in f.get("class", "").split()
                       for f in home.iter("iframe")), "home canvas missing")
        self.check(all(selected(home, "data-home-" + item) for item in ("root", "direction", "skill")),
                   "home hierarchy controls missing")
        self.add_assets(home, "/")
        self.add_assets(self.document("/editions-map/index.html"), "/editions-map/index.html")
        self.add_assets(self.document("/site/hero-frame.html?project=" + PUBLISHED[0]), "/site/hero-frame.html")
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
        for path in ("/work/project-cubes", "/work/project-cubes/", "/case-study-nodes/maps/project-cubes.html",
                     "/library/project-cubes/images/", "/work/not-a-published-project"):
            self.excluded(path)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base", default="http://127.0.0.1:4198", help="running portfolio origin")
    audit = Audit(parser.parse_args().base)
    index = book_index()
    audit.home(index)
    audit.layout_sample()
    for slug in PUBLISHED:
        audit.project(slug, index[slug])
    audit.check(audit.spans == SPANS, f"missing gallery spans {sorted(SPANS - audit.spans)}")
    audit.check_assets()
    for message in audit.failures:
        print("FAIL", message, file=sys.stderr)
    print(f"{len(PUBLISHED)} projects, {', '.join(f'{n} {k}' for k,n in audit.totals.items())}, "
          f"{len(audit.assets)} HTTP resources, {len(audit.failures)} failures")
    return bool(audit.failures)


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (URLError, OSError, ValueError) as error:
        sys.exit(f"Audit could not complete: {error}")

#!/usr/bin/env python3
"""Audit a running portfolio against its independent manuscripts, index and map data.

Run python3 site-preview/check_cases.py [--base http://127.0.0.1:4198].
Only the Python standard library is required. The checks never write to the site.
"""
import argparse
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
from hashlib import sha256
from html import unescape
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
MD_IMAGE = re.compile(r"\[!\[[^\n]*?\]\(([^()]+)\)\]\(([^()]+)\)")
MD_LINK = re.compile(r"\[([^\]]+)\]\(([^()]+)\)")
# Parallel rows described in prose rather than with HTML grid markup.
ROWS = {
    "bull-user-echo": ["parent-and-child model-series", "walkthrough-switch walkthrough-minimum"],
    "uxtester": ["team-range-study team-point-study", "type-colour-foundations identity-icons"],
    "urban-interactions": ["02-sound-sketch-offset 03-sound-sketch-centred", "poster-set-lines poster-set-dots",
                           "sound-tote exhibition-wristbands"],
    "the-red-pack": ["kit-and-greenhouse criteria-and-sketches"],
    "optech-museum": ["03-museum-signature signature-on-blue", "type-specimen palette",
                      "04-business-card letter-and-envelope", "museum-shirts embroidered-cap",
                      "four-corners signature-grid scaled-print-layout"],
}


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


def english(source):
    source = unescape(source.strip())
    if not CJK.search(source):
        return source
    # Manuscripts contain free-standing translations as well as bilingual captions.
    for divider in re.finditer(r"/\s+", source):
        for part in (source[:divider.start()], source[divider.end():]):
            if part.strip() and not CJK.search(part):
                return part.strip()
    return ""


def copy_lines(markdown):
    """Extract independently authored text, including disclosure copy and radio tables."""
    for node in HTML(markdown).root.iter():
        if node.tag in {"figcaption", "pre"}:
            yield english(content(node))
    prose = re.sub(r"<pre\b.*?</pre>|<!--.*?-->", "", markdown, flags=re.S)
    for raw in prose.splitlines():
        line = raw.strip().removeprefix("- ")
        if not line or line.startswith(("<", "#", "---", "[![")):
            continue
        if line.startswith("|"):
            if not re.match(r"^\|[\s:|-]+$", line):
                yield from (english(cell) for cell in line.strip("|").split("|"))
        elif line.startswith("["):
            yield from (english(label) for label, _ in MD_LINK.findall(line))
        else:
            yield english(line.strip("*") if line.startswith("*") and not line.startswith("**") else line)


def plain(line):
    return compact(MD_LINK.sub(r"\1", line).replace("*", "").replace("`", ""))


def book_index():
    result = defaultdict(list)
    for line in (LIBRARY / "项目侧栏索引.md").read_text().splitlines():
        if "/case-study.md#" in line and line.startswith("|"):
            label, _, link, anchor = (cell.strip() for cell in line.strip("|").split("|"))
            slug = re.search(r"\]\(([^/]+)/case-study\.md#", link)[1]
            result[slug].append((anchor.strip("`"), label))
    return result


def media_sequence(root):
    return [(n.tag, unquote(n.get(MEDIA[n.tag], "")).split("/library/")[-1])
            for n in root.iter() if n.tag in MEDIA]


def manuscript_placements(root):
    """Match each uncropped original to its first position in this chapter.

    Ordinary repeated photographs retain their authored positions. Only files
    once shown through SVG crops are consolidated when the article uses them.
    """
    crop_sources = {unquote(node.get("href", "")) for node in root.iter("image")}
    placements = {}
    seen = set()
    for node in root.iter():
        if node.tag not in {"img", "image", "video"}:
            continue
        path = unquote(node.get(MEDIA[node.tag], ""))
        if path in crop_sources and path in seen:
            continue
        seen.add(path)
        placements[node] = ("video" if node.tag == "video" else "img", path)
    return placements


def selected(root, attr):
    return [n for n in root.iter() if attr in n.attrib]


def annotated_passages(source):
    # Each note governs the immediately following media run. A paragraph,
    # caption, heading, or another comment ends it, even within one chapter.
    notes = list(re.finditer(r"<!--(.*?)-->", source, re.S))
    for i, note in enumerate(notes):
        end = notes[i + 1].start() if i + 1 < len(notes) else len(source)
        lines = []
        for line in source[note.end():end].splitlines():
            if line.strip():
                if not line.lstrip().startswith(("[![", "<")):
                    break
                lines.append(line)
        markup = MD_IMAGE.sub(r'<a href="\2"><img src="\1"></a>', "\n".join(lines))
        media = re.findall(r'<(img|image|video|object)\b[^>]*?\b(?:src|href|data)="([^"]+)"', markup)
        yield note[1], media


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

    def chapter(self, slug, anchor, section, manuscript, lead):
        prefix = f"{slug}#{anchor}"
        def verify(ok, reason):
            self.check(ok, f"{prefix}: {reason}")
        actual_text = plain(content(section))
        for line in copy_lines(manuscript):
            snippet = plain(line)
            if snippet:
                self.totals["copy passages"] += 1
                verify(snippet in actual_text, f"missing English copy {snippet[:100]}")
        # Heading metadata is curated in English. Artwork and captions above
        # that metadata still belong to Overview and precede the chapter's images.
        source = lead + manuscript
        source_html = MD_IMAGE.sub(r'<a href="\2"><img src="\1"></a>', source)
        original = HTML(source_html).root
        actual = [(kind, url.removeprefix(slug + "/")) for kind, url in media_sequence(section)]
        placements = manuscript_placements(original)
        expected = list(placements.values())
        verify(actual == expected, "manuscript media, order or chapter placement differs")
        self.totals["media placements"] += len(expected)
        expected_links = {unquote(n.get("href")) for n in original.iter("a") if n.get("href")}
        expected_links.update(u for _, u in MD_LINK.findall(MD_IMAGE.sub("", source)))
        actual_links = {unquote(n.get("href", "")).removeprefix("/library/" + slug + "/") for n in section.iter("a")}
        expected_links = {url for url in expected_links if not url.startswith("images/")}
        verify(not any(url.startswith("images/") for url in actual_links), "artwork has an image action")
        verify(expected_links <= actual_links, f"missing source links {sorted(expected_links - actual_links)}")
        def video_controls(root):
            return [(node.get("controls"), node.get("playsinline")) for node in root.iter("video")]
        verify(video_controls(section) == video_controls(original), "changed video controls")
        for image in section.iter("img"):
            verify(bool(image.get("alt", "").strip()), f"missing image description for {image.get('src')}")
        groups = [n for n in section.iter() if "case-pair" in n.get("class", "").split()]
        def stems(group):
            return [Path(url).stem for _, url in media_sequence(group)]
        native_rows = []
        for row in original.iter("div"):
            if "display:grid" in row.get("style", ""):
                names = [Path(placements[n][1]).stem for n in row.iter() if n in placements]
                if len(names) >= 2:
                    native_rows.append(names)
        present = {Path(url).stem for _, url in expected}
        described_rows = [row.split() for row in ROWS.get(slug, []) if row.split()[0] in present]
        for method, rows in (("html", native_rows), ("annotation", described_rows)):
            generated = [g for g in groups if g.get("data-layout-source") == method]
            verify([stems(g) for g in generated] == rows, f"{method} comparison rows differ from {rows}")
            verify(all(g.get("data-layout") == "comparison" for g in generated), f"wrong {method} comparison layout")
            if method == "annotation":
                verify(all(g.get("data-narrow-layout") == "stack" for g in generated),
                       "annotation-generated comparisons must stack on narrow screens")
        self.totals["grid rows"] += len(groups)
        notes = list(annotated_passages(source))
        galleries = [g for g in section.iter("figure") if g.get("data-layout-source") == "annotation"]
        verify(len(notes) == len(galleries), "the number of annotated galleries differs from the manuscript")
        for (note, media), gallery in zip(notes, galleries):
            actual_media = [(kind, path.removeprefix(slug + "/")) for kind, path in media_sequence(gallery)]
            verify(media and actual_media == media, f"gallery membership/order for {note}")
            layout = gallery.get("data-layout")
            if "纵向阅读" in note:
                expected_layout = {"vertical-sequence"}
            elif any(kind == "video" for kind, _ in media):
                expected_layout = {"film-sequence"}
            elif re.search(r"草稿|画布|工作稿|代码草图|团队原型", note):
                expected_layout = {"design-boards"}
            elif re.search(r"局部放大|按图边提取|内嵌原图", note):
                expected_layout = {"detail"}
            elif any(row in gallery.iter() for row in groups if row.get("data-layout-source") != "editorial"):
                expected_layout = {"comparison", "comparison-sequence"}
            else:
                expected_layout = {"full-width" if len(media) == 1 else "sequence"}
            verify(layout in expected_layout, f"unexpected layout {layout} for {note}")
            self.totals["editorial notes"] += 1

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
        source = (LIBRARY / slug / "case-study.md").read_text()
        lead, *blocks = re.split(r"^## [^\n]+$", source, flags=re.M)
        # Lead artwork precedes Overview in the manuscript. The page omits its subtitle.
        subtitle = plain(lead.splitlines()[1])
        intro = re.split(r"^\|", lead, maxsplit=1, flags=re.M)[0].split("\n", 2)[2]
        self.check(subtitle not in plain(content(page.find(".//main"))), f"{slug}: unexpected subtitle")
        self.check(len(blocks) == len(chapters), f"{slug}: manuscript/index chapter count differs")
        for section, (anchor, label), block in zip(sections, chapters, blocks):
            if anchor == "overview":
                main = page.find(".//main")
                self.check(main.get("id") == anchor and section.find(".//h1") is not None,
                           f"{slug}: Overview target must be the top of the page")
                self.check(not any(content(h) == "Overview" for h in section.iter("h2")),
                           f"{slug}: duplicate Overview heading")
                info = next(n for n in section.iter() if "c-gBwTof" in n.get("class", "").split())
                for raw in block.splitlines():
                    if raw.strip().startswith(("<", "[", "|", "*", "---")):
                        continue
                    paragraph = plain(english(raw))
                    if paragraph:
                        self.check(paragraph in plain(content(info)) and plain(content(section)).count(paragraph) == 1,
                                   f"{slug}: Overview paragraph must appear once, inside Info")
                for line in copy_lines(intro):
                    self.check(plain(line) in plain(content(section)), f"{slug}: missing opening copy {plain(line)[:80]}")
            else:
                headings = [h for h in section.iter("h2") if h.get("id") == anchor]
                self.check(len(headings) == 1 and content(headings[0]) == label and section.get("aria-labelledby") == anchor,
                           f"{slug}#{anchor}: canonical heading target/label")
            self.chapter(slug, anchor, section, block, intro if anchor == "overview" else "")
        self.totals["chapters"] += len(chapters)
        self.navigation(page, slug)
        self.artwork(page, slug)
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

    def artwork(self, page, slug):
        records = json.loads((LIBRARY / slug / "sources.json").read_text())
        labels = json.loads((ROOT / "site-preview/image-labels.json").read_text()).get(slug, {})
        main = page.find(".//main")
        sources = {unquote(n.get(MEDIA[n.tag])) for n in main.iter() if n.tag in MEDIA}
        self.check(all(f"/library/{slug}/{row['file']}" in sources for row in records["media"]),
                   f"{slug}: a published provenance record is missing from the article")
        groups = [[path.removeprefix(slug + "/") for kind, path in media_sequence(group) if kind == "img"]
                  for group in main.iter("figure") if "case-gallery" in group.get("class", "").split()]
        for record in records.get("gallery_structure", []):
            files = record.get("files")
            if files:
                self.check(files in groups, f"{slug}: authored gallery grouping {files}")
        by_file = {row["file"]:row for row in records["media"]}
        framed = []
        for group in main.iter("figure"):
            if "case-gallery" not in group.get("class", "").split():
                continue
            for row in group:
                if row.tag == "figcaption":
                    continue
                classes = set(row.get("class", "").split())
                spans = SPANS & classes
                self.check(len(spans) == 1, f"{slug}: missing or conflicting gallery span")
                self.spans.update(spans)
                if "case-pair" in classes:
                    required = [size for span, size in ROW_SIZES.items() if span in spans]
                    self.check(required == [len(row)], f"{slug}: row size disagrees with {sorted(spans)}")
                else:
                    self.check(bool(spans & {"span-2", "span-4"}), f"{slug}: invalid solo plate span")
            for plate in group.iter():
                classes = set(plate.get("class", "").split())
                if "case-plate" not in classes:
                    continue
                media = [node for node in plate.iter() if node.tag in {"img", "video"}]
                self.check(len(media) == 1, f"{slug}: a plate must contain exactly one original")
                framed.extend(media)
                styles = PLATE_STYLES & classes
                self.plate_styles.update(styles)
                self.check(len(styles - {"plate-capped"}) <= 1 and bool(styles),
                           f"{slug}: missing or conflicting plate treatments {sorted(styles)}")
                if media:
                    item = media[0]
                    native = re.search(r"--original-width:\s*(\d+)px", item.get("style", ""))
                    if native:
                        self.check("plate-capped" in styles, f"{slug}: missing native-size cap for {item.get('src')}")
                    if "plate-capped" in styles:
                        path = unquote(item.get("src", "")).removeprefix(f"/library/{slug}/")
                        width = by_file.get(path, {}).get("width", 0)
                        maximum = min(width, int(native[1])) if native else width
                        limit = re.search(r"(?:^|;)\s*--plate-limit:\s*(\d+)px\s*(?:;|$)", plate.get("style", ""))
                        self.check(bool(limit and 0 < int(limit[1]) <= maximum),
                                   f"{slug}: cap exceeds authored or natural width or is undefined for {path}")
        self.check(framed == [node for node in main.iter() if node.tag in {"img", "video"}],
                   f"{slug}: missing, reordered or multiply framed artwork")
        for img in main.iter("img"):
            original = unquote(img.get("src")).removeprefix(f"/library/{slug}/")
            row = by_file[original]
            self.check(img.get("alt") == (row.get("caption_en") or labels.get(original)),
                       f"{slug}: image description differs from its English source for {original}")
            self.check((img.get("width"), img.get("height")) == (str(row["width"]), str(row["height"])),
                       f"{slug}: image dimensions differ from provenance for {original}")
            variants = img.get("srcset", "").split(",")
            for entry in filter(str.strip, variants):
                url, width = entry.split()
                base, px = Path(url).stem.rsplit("-", 1)
                parent = ROOT / "bocheng.meng" / Path(url.lstrip("/")).parent
                archived = next((f for f in parent.glob(base + ".*") if f.is_file()), None)
                self.check(width == px + "w" and archived and digest(archived) == row.get("sha256")
                           and digest(LIBRARY / slug / original) == row.get("sha256"),
                           f"{slug}: responsive variant is from different source artwork or crop: {url}")
                self.totals["responsive placements"] += 1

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
    for slug in PUBLISHED:
        audit.project(slug, index[slug])
    audit.check(audit.spans == SPANS, f"missing gallery spans {sorted(SPANS - audit.spans)}")
    audit.check(audit.plate_styles == PLATE_STYLES, f"missing plate treatments {sorted(PLATE_STYLES - audit.plate_styles)}")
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

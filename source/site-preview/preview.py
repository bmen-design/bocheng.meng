#!/usr/bin/env python3
"""Serve the integrated English portfolio from the existing workspace modules."""
import argparse
import base64
import hashlib
import json
import sys
import webbrowser
from collections import Counter, defaultdict
from html import escape
from http.server import ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

HERE = Path(__file__).resolve().parent
WORKSPACE = HERE.parent
MEDIA_ARCHIVE = WORKSPACE / "bocheng.meng"

sys.path.insert(0, str(MEDIA_ARCHIVE))
from serve import PortfolioRequest
from case_page import FOLDERS, article, artwork, entry_head, render_case
from shell import SHELL_STYLES, render_topbar


MOUNTS = {
    "editions-map": WORKSPACE / "editions-map",
}
LINKED_ASSETS = {"home-route.js", "case-reading.js", "study-stack.js", "depth.js", "depth.css"}
SITE_ASSETS = {"case.css", "shell.css", "case-hero.js",
               "case-gallery.css", "layout-map-type.css", "study-stack.css", "study-diagrams.css",
               "case-layers.js", "case-map-input.js", "case-map-runtime.js",
               "reading-camera.js", "reading-surface.js"} | LINKED_ASSETS
# Only publish the artwork layers referenced by the case reader.
SITE_ASSETS.add("masks/banner-cut.png")
SITE_ASSETS.update(f"masks/{name}.svg" for name in
                   ("workspace", "panel", "panel-joins", "city-keywords"))
SITE_ASSETS.update(f"masks/{name}-{layer}.png"
                   for name in ("posters", "ticket", "stationery", "cards",
                                "moon-cover", "binder", "cage-cover", "spreads")
                   for layer in ("cut", "shade"))
SITE_ASSETS.update(f"masks/{name}.png" for name in
                   ("signs", "soundwalk", "uxtester-19",
                    "uxtester-20", "uxtester-21", "bull-user-echo-11", "bull-user-echo-12",
                    "novoprotein-web-05", "novoprotein-web-06", "novoprotein-web-07"))
GRID = WORKSPACE / "m-style-grid/dist"
GRID_ASSETS = {"grid.css", "account-nav.css", "assets/fonts/SohneMono-Buch.woff2",
               "assets/bocheng-meng-avatar.jpg", "favicon.ico"}
NODES = WORKSPACE / "case-study-nodes"
# Only registered pages can be opened from the map. Paths are site-relative
# so an exported copy also works under a repository prefix.
PROJECT_PAGES = {slug: f"work/{slug}/" for slug in sorted(FOLDERS)}
CASE_MAPS = {f"site/{slug}-map.html": slug for slug in PROJECT_PAGES}
ROUTES = {path.rstrip("/"): slug for slug, path in PROJECT_PAGES.items()}
LEGACY = "work/the-red-pack/layout"


def legacy_page():
    return """<!doctype html><html lang="en"><meta charset="utf-8">
<title>The Red Pack · Bocheng Meng</title>
<link rel="canonical" href="../">
<script>
const old = {context:'modular-case', process:'modular-case', design:'plant-care', reflection:'mars-community'};
const id = location.hash.slice(1);
location.replace('../' + location.search + (id ? '#' + (old[id] || id) : ''));
</script>
<a href="../">The Red Pack</a></html>"""


def chapter_slots(slug, count):
    # Keep the approved hub and use native slots in reading order. For longer
    # stories take spare siblings from the same branch only.
    pool = json.loads((NODES / "src/chapter-slots.json").read_text())
    hub, ids = pool[slug]['hub'], pool[slug]['chapterSlots'][:]
    if count == 1:
        return hub, ids[:1]
    if count < len(ids):
        ids = [ids[round(i * (len(ids)-1) / (count-1))] for i in range(count)]
    for other in pool.values():
        if other['hub'] == hub and len(ids) < count:
            ids.extend(slot for slot in other['chapterSlots'] if slot not in ids)
    if len(ids) < count:
        raise ValueError(f"Insufficient chapter slots for {slug}")
    return hub, ids[:count]


def backdrop_document(project):
    """Bind the finished article to the approved chapter renderer."""
    marker = '<script type="module">'
    slug = project["slug"]
    story, _ = article(slug)
    title, sections = story["title"], story["sections"]
    hub, slots = chapter_slots(slug, len(sections))
    document = (NODES / "maps/the-red-pack.html").read_text()
    content_tag = '<script type="application/json" id="case-content">'
    before, config = document.split(content_tag, 1)
    raw, after = config.split("</script>", 1)
    template_title = json.loads(raw)["title"]
    original = {"slug": slug, "title": title, "hubId": hub}
    before = before.replace(escape(template_title) + " · Contents", escape(title) + " · Contents")
    # Keep the exported chapter camera and links, but use the live map's
    # label typography, hit testing and placement on both pages.
    def label_asset(name):
        digest = hashlib.sha256((MOUNTS["editions-map"] / name).read_bytes()).hexdigest()[:8]
        return f"/editions-map/{name}?v={digest}"

    base, styles = before.split("@font-face", 1)
    before = base + "</style>" + styles.split("</style>", 1)[1]
    before = before.replace("</head>", f'<link rel="stylesheet" href="{label_asset("labels.css")}">\n'
                                      '<link rel="stylesheet" href="/site/layout-map-type.css">\n</head>')
    original["plainHub"] = True
    original["screenSpaceMarks"] = True
    # Grow the composition in the same proportion as the chapter opening.
    original["structureScale"] = {"breakpoint": 700, "narrow": 48 / 30, "wide": 48 / 38}
    original["chapters"] = [
        {"id": slot, "en": section["label"], "section": section["id"]}
        for slot, section in zip(slots, sections)
    ]
    content = json.dumps(original, ensure_ascii=True).replace("<", r"\u003c")
    document = before + content_tag + content + "</script>" + after
    before, payload = document.split('<script type="importmap">', 1)
    config, after = payload.split("</script>", 1)
    import_map = json.loads(config)
    imports = import_map["imports"]
    imports["locked/labels.js"] = label_asset("labels.js")
    # The embedded case-labels module numbers links in reading order.
    imports["archive/camera.js"] = imports["locked/camera.js"]
    imports["locked/camera.js"] = "/site/reading-camera.js"
    imports["archive/graph-renderer.js"] = imports["locked/vendor/graph-renderer.js"]
    imports["locked/vendor/graph-renderer.js"] = "/site/reading-surface.js"
    # Keep the original label geometry and hit areas. Only the space that
    # the ink leaves for a caption fades with the type on the reading layer.
    prefix, payload = imports["locked/scene.js"].split(",", 1)
    scene = base64.b64decode(payload).decode()
    clearance = "return smoothStep(-2,6,distance);"
    if scene.count(clearance) != 1:
        raise ValueError("Missing chapter caption clearance")
    scene = scene.replace(clearance, "return lerp(1, smoothStep(-2,6,distance), frame.captionOpacity ?? 1);")
    imports["locked/scene.js"] = prefix + "," + base64.b64encode(scene.encode()).decode()
    document = before + '<script type="importmap">' + json.dumps(import_map, separators=(",", ":")) + "</script>" + after
    head, entry = document.split(marker, 1)
    script, foot = entry.split("</script>", 1)
    setup = """
import {requestMapFrame as requestAnimationFrame, whenMapVisible} from '/site/case-map-runtime.js';
import {bounds as openingBox} from '/site/reading-surface.js';
await whenMapVisible();
if (window.frameElement?.caseMapRuntime) {
  window.frameElement.caseMapRuntime.orbitBy = (dx, dy) => orbit(dx * orbitScale, dy * orbitScale, true);
}
"""
    # Native pointer positions are relative to the now full-viewport iframe.
    # Keep clicks, hover and orbit in the original chapter coordinates.
    pointer = "const { clientX: x, clientY: y, pointerType } = event;"
    if script.count(pointer) != 1:
        raise ValueError("Missing chapter pointer hook")
    script = script.replace(pointer, "const x = event.clientX, y = event.clientY, {pointerType} = event;")
    script = script.replace("event.clientX", "(event.clientX - openingBox.x)")
    script = script.replace("event.clientY", "(event.clientY - openingBox.y)")
    # A click requests a scroll. Keep the chapter, camera and opening on
    # the same scroll sample, even before the context message arrives.
    draw = "  const frame = chapterFrame(dt);"
    if script.count(draw) != 1:
        raise ValueError("Missing or ambiguous chapter frame hook")
    script = script.replace(draw, "  activeId = bySection.get(window.frameElement?.dataset.readingChapter)?.id ?? activeId;\n" + draw, 1)
    reveal = "    frame.revealProgress = runtime?.revealProgress(section, reducedMotion.matches) ?? 1;"
    if script.count(reveal) != 1:
        raise ValueError("Missing or ambiguous chapter reveal hook")
    script = script.replace(reveal, reveal + "\n    runtime?.shapeChapters?.(frame, hubId, chapters, activeId);", 1)
    script = script.replace('frame.fitOpeningCaptions = runtime?.openingAngle !== lastOpeningAngle;',
                            'frame.fitOpeningCaptions = runtime?.phase?.selected !== lastOpeningAngle;')
    script = script.replace('lastOpeningAngle = runtime?.openingAngle;', 'lastOpeningAngle = runtime?.phase?.selected;')
    script = script.replace("  const points = scene.paint(frame, dt, hoverId);", """  const points = scene.paint(frame, dt, hoverId);
  const hub = points.find(p=>p.id===hubId);
  if (hub) window.frameElement?.chapterHub?.(hub.x+openingBox.x,hub.y+openingBox.y);""")
    setup += """
import {enableReadingOrbit} from '/site/case-map-runtime.js';
import {pinReadingLabel, releaseReadingPivot} from '/site/reading-camera.js';
enableReadingOrbit(yaw => {
  if (reducedMotion.matches || gesture || hoverId || map.matches(':focus-visible, :active') ||
      window.frameElement?.parentElement?.matches(':active')) {
    releaseReadingPivot();
    return false;
  }
  pinReadingLabel(labels.visibleBounds().find(box => box.id === activeId));
  const pixelsPerRadian = Math.max(340, Math.min(width, height) * .85) / Math.PI;
  orbit(yaw * pixelsPerRadian, 0, true);
  return true;
}, releaseReadingPivot);
"""
    version = hashlib.sha256((HERE / "case-map-runtime.js").read_bytes()).hexdigest()[:8]
    setup = setup.replace("/site/case-map-runtime.js", f"/site/case-map-runtime.js?v={version}")
    return head + marker + setup + script + "</script>" + foot


def project_index():
    """Read the two authored tables of directions, skills and default project entrances."""
    rows = [line.strip("|").split("|") for line in
            (WORKSPACE / "Portfolio_2026_Node_Mapping.md").read_text().splitlines() if line.startswith("|")]
    directions = {}
    projects = {}
    for cells in rows:
        first, second = (value.strip() for value in cells[:2])
        if len(cells) == 4 and cells[-1].strip().isdigit():
            directions[second] = first
        elif len(cells) == 5 and first.endswith("`"):
            slug = first.split("`")[-2]
            direction = directions[second]
            navigation = {key: {"title": title, "key": title.lower().replace(" ", "-")}
                           for key, title in (("direction", direction), ("skill", second))}
            projects[slug] = {"slug": slug, "title": first.split(" · `")[0], "navigation": navigation}
    return projects


def catalogue():
    index = project_index()
    projects = {slug: index[slug] for slug in PROJECT_PAGES}
    # Both the interactive home path and the static case headers use these
    # counts before the map loads. Only include published projects.
    branches = defaultdict(Counter)
    for project in projects.values():
        nav = project["navigation"]
        branches[nav["direction"]["key"]][nav["skill"]["key"]] += 1
    for project in projects.values():
        nav = project["navigation"]
        skills = branches[nav["direction"]["key"]]
        nav["direction"]["count"] = len(skills)
        nav["skill"]["count"] = skills[nav["skill"]["key"]]
    return projects


def render_home(slug=None):
    paths = {}
    projects = catalogue()
    for project in projects.values():
        nav = project["navigation"]
        direction, skill = nav["direction"], nav["skill"]
        branch = paths.setdefault(direction["key"], {**direction, "skills": {}})
        branch["skills"][skill["key"]] = skill
    title = "Bocheng Meng · Portfolio"
    head = content = hero = ""
    if slug:
        project = projects[slug]
        story, _ = article(slug)
        title = story["title"] + " · Bocheng Meng"
        head = entry_head(project, story)
        toolbar = render_topbar(story["title"], project["navigation"], len(story["sections"]), paths=paths)
        hero = f' data-project-hero data-current-project="{slug}"'
        content = render_case(project, story)
    else:
        toolbar = render_topbar(paths=paths)
    return f"""<!doctype html>
<html lang="en" class="t-jffJHW"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
{head}
<title>{escape(title)}</title>
<link rel="icon" href="/m-style/favicon.ico">
{SHELL_STYLES}
<link rel="stylesheet" href="/site/case.css">
<link rel="stylesheet" href="/site/case-gallery.css">
<link rel="stylesheet" href="/site/study-stack.css">
<link rel="stylesheet" href="/site/study-diagrams.css">
<link rel="stylesheet" href="/site/depth.css">
<script>history.scrollRestoration="manual"</script>
<script type="module" src="/site/home-route.js"></script>
</head>
<body class="{'case' if slug else 'home'}-page"><div id="__next">{toolbar}
<iframe class="home-network"{hero} src="/editions-map/index.html"
              data-catalogue="{escape(json.dumps(projects, separators=(',', ':')))}"
              data-project-pages="{escape(json.dumps(PROJECT_PAGES))}"
              title="Bocheng Meng’s interactive portfolio map"></iframe>
{content}
</div></body></html>"""


class SiteRequest(PortfolioRequest):
    def static_root(self, prefix, name):
        if prefix in MOUNTS:
            return MOUNTS[prefix]
        if prefix == "site" and name in SITE_ASSETS:
            return HERE
        if prefix == "m-style":
            if name in GRID_ASSETS:
                return GRID
        if prefix == "case-study-nodes" and name in {"src/host.css", "src/host.js"}:
            return NODES
        return None

    def send_error(self, code, message=None, explain=None):
        if code != 404:
            return super().send_error(code, message, explain)
        body = (HERE / "404.html").read_bytes()
        self.send_response(404)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def handle_request(self, include_body):
        try:
            request = urlsplit(self.path)
            path = unquote(request.path, errors="strict")
            if not path.startswith("/") or "\x00" in path or "\\" in path:
                self.send_error(400)
                return
            prefix, _, name = path[1:].partition("/")
            if any(part.startswith(".") for part in path.split("/")):
                self.send_error(404)
                return
            if prefix == "art" and name in self.server.artwork:
                source = self.server.artwork[name]
                self.serve_file(source.parent.resolve(), source.name, include_body)
                return
            static = self.static_root(prefix, name)
            page = path[1:].removesuffix("/index.html").rstrip("/")
            if page in CASE_MAPS:
                html = backdrop_document(self.server.projects[CASE_MAPS[page]])
            elif page in ROUTES:
                slug = ROUTES[page]
                html = render_home(slug)
            elif page == LEGACY:
                html = legacy_page()
            elif static is not None:
                self.serve_file(static, name, include_body)
                return
            elif path in {"/", "/index.html"}:
                html = render_home()
            elif path == "/404.html":
                self.serve_file(HERE, "404.html", include_body)
                return
            else:
                self.send_error(404)
                return
            body = html.encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-cache")
            self.end_headers()
            if include_body:
                self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):
            pass
        except UnicodeError:
            self.send_error(400)


class PortfolioServer(ThreadingHTTPServer):
    request_queue_size = 128


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4286)
    parser.add_argument("--open", action="store_true")
    options = parser.parse_args()
    if not 0 <= options.port <= 65535:
        parser.error("port must be between 0 and 65535")
    projects = catalogue()
    try:
        server = PortfolioServer(("127.0.0.1", options.port), SiteRequest)
    except OSError as error:
        parser.exit(1, f"{error}. Choose a different port with --port.\n")
    with server:
        server.projects = projects
        server.artwork = {key: src for slug in projects for key, src in artwork(slug).items()}
        url = f"http://127.0.0.1:{server.server_port}/"
        print(f"Portfolio preview  {url}", flush=True)
        if options.open:
            webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()

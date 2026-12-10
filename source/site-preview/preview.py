#!/usr/bin/env python3
"""Serve the integrated English portfolio from the existing workspace modules."""
import argparse
import hashlib
import json
import sys
import webbrowser
from html import escape
from http.server import ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlsplit

HERE = Path(__file__).resolve().parent
WORKSPACE = HERE.parent
MEDIA_ARCHIVE = WORKSPACE / "bocheng.meng"
LIBRARY = WORKSPACE / "作品集素材总库"

sys.path.insert(0, str(MEDIA_ARCHIVE))
from media_variants import image_variants
from serve import PortfolioRequest
from case_page import layout_sample, render_case
from shell import SHELL_STYLES, render_topbar


MOUNTS = {
    "media": MEDIA_ARCHIVE / "media",
    "editions-map": WORKSPACE / "editions-map",
}
SITE_ASSETS = {"home-route.js", "case.css", "shell.css", "case-hero.js",
               "case-gallery.css", "layout-map-type.css", "study-stack.css", "study-stack.js",
               "case-layers.js", "case-map-input.js", "case-map-runtime.js",
               "case-reading.js", "reading-camera.js",
               "hero-frame.html", "hero-frame.js", "hero-camera.js"}
GRID = WORKSPACE / "m-style-grid/dist"
GRID_ASSETS = {"grid.css", "channel-typography.css", "fonts.css", "account-nav.css",
               "assets/bocheng-meng-avatar.jpg", "favicon.ico"}
NODES = WORKSPACE / "case-study-nodes"


def backdrop_document(export, *, sample=None):
    """Attach reader controls to the native entry point for this embed only."""
    marker = '<script type="module">'
    document = export.read_text()
    if sample is not None:
        # The sample occupies the same frozen node slots with its own reading order.
        before, config = document.split('<script type="application/json" id="case-content">', 1)
        raw, after = config.split("</script>", 1)
        original = json.loads(raw)
        slots, sections = original["chapters"], sample["sections"]
        if len(slots) != len(sections):
            raise ValueError("The layout sample needs one section for each chapter slot")
        before = before.replace(escape(original["title"]) + " · Contents", escape(sample["title"]) + " · Contents")
        before = before.replace("</head>", '<link rel="stylesheet" href="/site/layout-map-type.css">\n</head>')
        original["title"] = sample["title"]
        original["plainHub"] = True
        original["screenSpaceMarks"] = True
        # Grow the composition in the same proportion as the chapter opening.
        original["structureScale"] = {"breakpoint": 700, "narrow": 48 / 30, "wide": 48 / 38}
        original["chapters"] = [
            {"id": slot["id"], "en": section["label"], "section": section["id"]}
            for slot, section in zip(slots, sections)
        ]
        content = json.dumps(original, ensure_ascii=True).replace("<", r"\u003c")
        document = before + '<script type="application/json" id="case-content">' + content + "</script>" + after
        before, payload = document.split('<script type="importmap">', 1)
        config, after = payload.split("</script>", 1)
        import_map = json.loads(config)
        imports = import_map["imports"]
        imports["archive/camera.js"] = imports["locked/camera.js"]
        imports["locked/camera.js"] = "/site/reading-camera.js"
        document = before + '<script type="importmap">' + json.dumps(import_map, separators=(",", ":")) + "</script>" + after
    head, entry = document.split(marker, 1)
    script, foot = entry.split("</script>", 1)
    setup = """
import {requestMapFrame as requestAnimationFrame, whenMapVisible} from '/site/case-map-runtime.js';
await whenMapVisible();
if (window.frameElement?.caseMapRuntime) {
  window.frameElement.caseMapRuntime.orbitBy = (dx, dy) => orbit(dx * orbitScale, dy * orbitScale, true);
}
"""
    if sample is not None:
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
    return head + marker + setup + script + "</script>" + foot


def matching_srcsets(project, gallery):
    """Reuse existing WebPs only for the same original artwork and crop."""
    records = json.loads((LIBRARY / project["provenance"]).read_text())["media"]
    by_hash = {row["sha256"]: row for row in records if row.get("kind") == "image" and "sha256" in row}
    matches = {}
    for figure in gallery:
        src = figure["src"].lstrip("/")
        variants = list(image_variants(src))
        original = MEDIA_ARCHIVE / src
        if not variants or not original.is_file():
            continue
        digest = hashlib.sha256(original.read_bytes()).hexdigest()
        record = by_hash.get(digest)
        if record:
            library_file = LIBRARY / project["slug"] / record["file"]
            if hashlib.sha256(library_file.read_bytes()).hexdigest() == digest:
                matches[record["file"]] = ", ".join(f"/{path} {width}w" for path, width in variants)
    return matches


def primary_paths():
    """Read the two authored tables of directions, skills and default project entrances."""
    rows = [line.strip("|").split("|") for line in
            (WORKSPACE / "Portfolio_2026_Node_Mapping.md").read_text().splitlines() if line.startswith("|")]
    directions = {}
    paths = {}
    for cells in rows:
        first, second = (value.strip() for value in cells[:2])
        if len(cells) == 4 and cells[-1].strip().isdigit():
            directions[second] = first
        elif len(cells) == 5 and first.endswith("`"):
            slug = first.split("`")[-2]
            direction = directions[second]
            paths[slug] = {key: {"title": title, "key": title.lower().replace(" ", "-")}
                           for key, title in (("direction", direction), ("skill", second))}
    return paths


def catalogue():
    # The chapter index owns the published projects. Archived galleries supply image variants.
    published = json.loads((NODES / "src/chapter-slots.json").read_text())
    galleries = json.loads((MEDIA_ARCHIVE / "content/projects.json").read_text())["projects"]
    gallery_by_slug = {item["slug"]: item["gallery"] for item in galleries}
    entries = json.loads((LIBRARY / "index.json").read_text())["projects"]
    by_slug = {entry["slug"]: entry for entry in entries}
    paths = primary_paths()
    facts = json.loads((HERE / "header-facts.json").read_text())
    projects = {}
    for slug in published:
        project = by_slug[slug]
        project["navigation"] = paths[slug]
        project["header_facts"] = facts[slug]
        project["srcsets"] = matching_srcsets(project, gallery_by_slug.get(slug, []))
        projects[slug] = project
    return projects


def render_home():
    return f"""<!doctype html>
<html lang="en" class="t-jffJHW"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Bocheng Meng — Portfolio</title>
<link rel="icon" href="/m-style/favicon.ico">
{SHELL_STYLES}
<script type="module" src="/site/home-route.js"></script></head>
<body class="home-page"><div id="__next">{render_topbar()}
<main><iframe class="home-network" src="/editions-map/index.html"
              title="Bocheng Meng’s interactive portfolio map"></iframe>
</main></div></body></html>"""


class SiteRequest(PortfolioRequest):
    def static_root(self, prefix, name):
        if prefix in MOUNTS:
            return MOUNTS[prefix]
        if prefix == "site" and name in SITE_ASSETS:
            return HERE
        if prefix == "m-style":
            if name in GRID_ASSETS or name.startswith("assets/fonts/"):
                return GRID
        if prefix == "case-study-nodes":
            if name in {"src/host.css", "src/host.js"}:
                return NODES
            folder, _, filename = name.partition("/")
            if folder == "maps" and filename.endswith(".html") and filename[:-5] in self.server.projects:
                return NODES
        if prefix == "library":
            parts = name.split("/")
            if len(parts) == 3 and parts[0] in self.server.projects and parts[1] in {"images", "sources"}:
                return LIBRARY
        return None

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
            static = self.static_root(prefix, name)
            if static == NODES and name.startswith("maps/") and parse_qs(request.query).get("backdrop") == ["1"]:
                html = backdrop_document(NODES / name)
            elif path == "/site/layout-map.html":
                html = backdrop_document(NODES / "maps/the-red-pack.html", sample=layout_sample())
            elif path in {"/work/the-red-pack/layout", "/work/the-red-pack/layout/"}:
                html = render_case(self.server.projects["the-red-pack"], LIBRARY, layout_study=True)
            elif static is not None:
                self.serve_file(static, name, include_body)
                return
            elif path == "/":
                html = render_home()
            elif prefix == "work" and name.removesuffix("/") in self.server.projects:
                if name.endswith("/"):
                    target = path[:-1] + ("?" + request.query if request.query else "")
                    self.send_response(308)
                    self.send_header("Location", target)
                    self.send_header("Content-Length", "0")
                    self.end_headers()
                    return
                project = self.server.projects[name]
                html = render_case(project, LIBRARY)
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


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4198)
    parser.add_argument("--open", action="store_true")
    options = parser.parse_args()
    if not 0 <= options.port <= 65535:
        parser.error("port must be between 0 and 65535")
    projects = catalogue()
    try:
        server = ThreadingHTTPServer(("127.0.0.1", options.port), SiteRequest)
    except OSError as error:
        parser.exit(1, f"{error}. Choose a different port with --port.\n")
    with server:
        server.projects = projects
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

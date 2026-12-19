#!/usr/bin/env python3
"""Export the public pages and only the assets they require, under any mount."""
import argparse
import hashlib
from pathlib import Path
import re
import shutil
from tempfile import TemporaryDirectory

from preview import (CASE_MAPS, GRID, GRID_ASSETS, HERE, LEGACY, MOUNTS, PROJECT_PAGES,
                     SITE_ASSETS, artwork, backdrop_document, catalogue, legacy_page,
                     render_home)

MAP = MOUNTS["editions-map"]
MAP_FILES = {
    "app.js", "branch-colours.js", "branch-motion.js", "camera.js", "flower-layout.js",
    "graph-engine.js", "index.html", "inline-branch.js", "labels.css", "labels.js",
    "scene.js", "reading-flight.js", "lens.js", "stem-brush.js", "stem-opacity.js",
    "data/portfolio.js", "data/graph.json", "data/config.json",
    "vendor/graph-renderer.js", "vendor/graph-runtime.js",
    "assets/neue-montreal.woff2", "areal.css", "assets/areal.woff2",
}
MAP_FILES.update("vendor/shaders/" + name for name in (
    "edges-D3622bAh.wgsl", "fade-B68uA3tH.wgsl", "fluid-C2hBBz1h.wgsl",
    "fluid-ambient-DZxvUrJl.wgsl", "glyph-glitch-B2Z5f8XO.wgsl", "nodes-Bn_GbK6F.wgsl"))
PREFIX = re.compile(r"""(["'(,\s])/(?=(?:site|m-style|art|editions-map|work)(?:/|["']))""")
HOME_HREF = re.compile(r"""(\bhref=["'])/(?=[?#"'])""")
SHARED_MODULE = re.compile(
    r"""(\./(?:app|labels|scene|reading-flight|lens)\.js|\.\./editions-map/lens\.js)(?:\?v=[\da-f]+)?(?=["'])""")


def public_sources():
    """Map public asset paths to their editable counterparts."""
    keys = re.findall(r"(?:thumbnail|project)\('([a-z0-9-]+)'", (MAP / "data/portfolio.js").read_text())
    thumbnails = {"assets/portfolio/" + key + ".webp" for key in keys}
    if len(thumbnails) != len(PROJECT_PAGES) + 6:
        raise ValueError("Incomplete map thumbnails")
    for prefix, folder, files in [
        ("site", HERE, SITE_ASSETS),
        ("editions-map", MAP, MAP_FILES | thumbnails),
        ("m-style", GRID, GRID_ASSETS),
    ]:
        for name in sorted(files):
            src = folder / name
            if not src.is_file() or src.is_symlink() or folder.resolve() not in src.resolve().parents:
                raise ValueError(f"Missing or invalid asset {name}")
            yield prefix + "/" + name, src
    for slug in PROJECT_PAGES:
        for name, path in artwork(slug).items():
            yield "art/" + name, path
    yield "404.html", HERE / "404.html"


def rebase(text, target, revision):
    root = "../" * len(Path(target).parent.parts) or "./"
    if target.endswith(".html"):
        text = HOME_HREF.sub(lambda m: m[1] + root, text)
        # The hero and the homepage share the same version of the interactive map.
        text = text.replace('src="/editions-map/index.html"', f'src="/editions-map/index.html?v={revision}"')
        # Version the reader and its embedded chapter document together.
        text = re.sub(r"""(/site/[\w-]+(?:\.(?:css|js)|-map\.html))(?:\?v=[\da-f]+)?(?=["'])""",
                      lambda m: m[1] + "?v=" + revision, text)
    elif target.startswith("site/") and target.endswith(".js"):
        text = re.sub(r"""(from ['"]\./[\w-]+\.js)(?=['"])""", lambda m: m[1] + "?v=" + revision, text)
    if target in {"editions-map/index.html", "editions-map/app.js", "editions-map/scene.js",
                  "site/reading-surface.js"}:
        text = SHARED_MODULE.sub(lambda m: m[1] + "?v=" + revision, text)
    if target == "m-style/account-nav.css":
        text = text.replace("url('/assets/", "url('./assets/")
    return PREFIX.sub(lambda m: m[1] + root, text)


def asset_revision():
    """All entry points now share the same map, reader and optical layer."""
    digest = hashlib.sha256()
    for directory, names in ((HERE, SITE_ASSETS), (MAP, MAP_FILES),
                             (HERE.parent / "case-study-nodes/maps", {"the-red-pack.html"})):
        for name in sorted(names):
            digest.update((directory / name).read_bytes())
    return digest.hexdigest()[:10]


def build(folder):
    sources = dict(public_sources())
    revision = asset_revision()
    docs = {"index.html": render_home(), LEGACY + "/index.html": legacy_page()}
    projects = catalogue()
    for slug in projects:
        docs[PROJECT_PAGES[slug] + "index.html"] = render_home(slug)
    for path, slug in CASE_MAPS.items():
        docs[path] = backdrop_document(projects[slug])
    for target, src in sources.items():
        dst = folder / target
        dst.parent.mkdir(parents=True, exist_ok=True)
        if dst.suffix in {".html", ".js", ".css"}:
            dst.write_text(rebase(src.read_text(), target, revision))
        else:
            shutil.copyfile(src, dst)
    for path, html in docs.items():
        dst = folder / path
        dst.parent.mkdir(parents=True, exist_ok=True)
        dst.write_text(rebase(html, path, revision))
    (folder / ".nojekyll").touch()
    return len(sources) + len(docs) + 1


def export(output):
    if output.is_symlink():
        raise ValueError("Choose a real output directory")
    output = output.resolve()
    output.parent.mkdir(parents=True, exist_ok=True)
    if output.exists() and any(output.iterdir()) and not (
        (output / ".nojekyll").is_file() and (output / "editions-map/data/portfolio.js").is_file()
        and all(p.name in {"index.html", "404.html", ".nojekyll", "work", "editions-map", "m-style",
                           "site", "art", ".DS_Store"} for p in output.iterdir())
    ):
        raise ValueError("Please specify an empty directory or an existing portfolio export")
    with TemporaryDirectory(dir=output.parent) as tmp:
        stage, previous = Path(tmp) / "stage", Path(tmp) / "previous"
        count = build(stage)
        if output.exists():
            output.rename(previous)
        try:
            stage.rename(output)
        except OSError:
            if previous.exists():
                previous.rename(output)
            raise
    print(f"Exported {len(PROJECT_PAGES)} projects and their maps, {count} files to {output}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, required=True)
    export(parser.parse_args().out)

#!/usr/bin/env python3
"""Export the running portfolio as a GitHub Pages site at any repository prefix."""
import argparse
from pathlib import Path
import re
import shutil
import sys
from urllib.parse import urlsplit, unquote


def main():
    root = Path(__file__).resolve().parents[1]
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, default=root / "source", help="editable workspace")
    parser.add_argument("--out", type=Path, default=root / "public", help="output directory")
    parser.add_argument("--base", default="http://127.0.0.1:4198", help="running source server")
    args = parser.parse_args()
    source = args.source.resolve()
    output = args.out.resolve()
    sys.path.insert(0, str(source / "site-preview"))
    from check_cases import Audit, HTML
    from preview import GRID_ASSETS, SITE_ASSETS
    audit = Audit(args.base)
    assets = audit.assets
    documents = {}
    prior_snapshot = (output / ".nojekyll").is_file() and (output / "editions-map/data/portfolio.js").is_file()
    output.mkdir(parents=True, exist_ok=True)
    def read_document(request, target):
        html = audit.get(request)
        audit.add_assets(HTML(html).root, request)
        documents[target] = html

    read_document("/", "index.html")
    read_document("/work/the-red-pack/layout/", "work/the-red-pack/layout/index.html")
    read_document("/site/layout-map.html", "site/layout-map.html")
    read_document("/editions-map/index.html", "editions-map/index.html")
    mounts = {
        "editions-map": source / "editions-map",
        "site": source / "site-preview",
        "m-style": source / "m-style-grid/dist",
    }
    paths = {unquote(urlsplit(url).path).lstrip("/") for url in assets}
    paths.update("site/" + item for item in SITE_ASSETS)
    paths.update("m-style/" + item for item in GRID_ASSETS)
    def include(folder, pattern):
        for f in (source / folder).glob(pattern):
            if f.is_file() and not any(s.startswith(".") for s in f.relative_to(source / folder).parts):
                paths.add(folder + "/" + f.relative_to(source / folder).as_posix())
    for pattern in ("*.js", "data/*", "vendor/**/*", "assets/portfolio/*", "assets/*.woff2"):
        include("editions-map", pattern)
    paths.update("m-style/assets/fonts/" + f.name for f in (mounts["m-style"] / "assets/fonts").glob("*.woff2"))
    paths.difference_update({"editions-map/merch.js"})
    prefix = re.compile(r"""(?P<start>["'(,\s])/(?=(?:site|m-style|library|media|case-study-nodes|editions-map|work)(?:/|["']))""")
    home_href = re.compile(r"""(\bhref=["'])/(?=[?#"'])""")
    def rebase(text, target):
        parent = Path(target).parent
        relroot = "../" * len(parent.parts)
        # A JS module specifier must start with . or / unless it names an import-map key.
        relroot = relroot or "./"
        text = prefix.sub(lambda m: m.group("start") + relroot, text)
        if target.endswith(".html"):
            text = home_href.sub(lambda m: m[1] + relroot, text)
        return text
    for path in sorted(paths - documents.keys()):
        if not path or path.startswith("work/"):
            continue
        mount, _, rest = path.partition("/")
        src = mounts[mount] / rest
        if not src.is_file():
            raise FileNotFoundError(src)
        dst = output / path
        dst.parent.mkdir(parents=True, exist_ok=True)
        # Authored stylesheets use relative asset URLs. Copy their CSS verbatim,
        # including the literal slash M+STYLE uses for its section labels.
        if dst.suffix == ".js":
            dst.write_text(rebase(src.read_text(), path))
        elif not dst.exists() or not src.samefile(dst):
            shutil.copyfile(src, dst)
    for target, html in documents.items():
        dst = output / target
        dst.parent.mkdir(parents=True, exist_ok=True)
        dst.write_text(rebase(html, target))
    (output / ".nojekyll").touch()
    shutil.copyfile(source / "site-preview/404.html", output / "404.html")
    if prior_snapshot:
        # Remove retired articles and their media from an existing generated snapshot.
        for folder in ("library", "media", "case-study-nodes"):
            path = output / folder
            if path.is_dir():
                shutil.rmtree(path)
        for article in (output / "work").glob("*/index.html"):
            article.unlink()
            if not any(article.parent.iterdir()):
                article.parent.rmdir()
        for name in ("hero-frame.html", "hero-frame.js", "hero-camera.js"):
            (output / "site" / name).unlink(missing_ok=True)
    print(f"Homepage, layout sample, both map frames and blank 404 exported to {output}")


if __name__ == "__main__":
    main()

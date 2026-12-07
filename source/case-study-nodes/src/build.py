"""Pack each indexed case with the locked graph, renderer, shader and label modules."""
import argparse
import base64
import html
import json
from pathlib import Path
import posixpath
import re

SOURCE = Path(__file__).resolve().parent
FROZEN = SOURCE / "frozen"
LABELS = SOURCE / "frozen-labels"
PROJECT = SOURCE.parent
# The site and its maps read the same index. The standalone component also
# carries a copy so it can be rebuilt outside the portfolio workspace.
SITE_INDEX = PROJECT.parent / "作品集素材总库" / "项目侧栏索引.md"
DEFAULT_INDEX = SITE_INDEX if SITE_INDEX.is_file() else SOURCE / "项目侧栏索引.md"


def data_url(data, mime):
    return f"data:{mime};base64,{base64.b64encode(data).decode('ascii')}"


def script_json(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")


def contents(path):
    projects = {}
    for block in re.split(r"^## ", path.read_text(), flags=re.M)[1:]:
        title, table = block.split("\n", 1)
        sections = []
        slug = None
        for line in table.splitlines():
            if "case-study.md#" not in line:
                continue
            _, en, _, link, page_id, _ = [field.strip() for field in line.split("|")]
            section_slug = re.search(r"\]\(([^/]+)/case-study.md#", link)[1]
            if slug and section_slug != slug:
                raise ValueError(f"Mixed projects in {title}")
            slug = section_slug
            sections.append({"en": en, "section": page_id.strip("`")})
        if not slug or len({row["section"] for row in sections}) != len(sections) or slug in projects:
            raise ValueError(f"Missing or duplicate project or chapters in {title}")
        projects[slug] = title.strip(), sections
    return projects


def import_map():
    # Data modules have no hierarchy for relative URLs. Keep normal ES module
    # sharing and static dependencies by giving each local file a bare name.
    paths = {p.relative_to(FROZEN).as_posix(): p for p in FROZEN.rglob("*.js")}
    paths.update({
        "data/portfolio.js": SOURCE / "case-portfolio.js",
        "labels.js": LABELS / "labels.js",
        "case-labels.js": LABELS / "case.js",
    })
    imports = {}
    for name, path in paths.items():
        def module_ref(match):
            relative = match["spec"].split("?", 1)[0]
            resolved = posixpath.normpath(posixpath.join(posixpath.dirname(name), relative))
            if resolved not in paths:
                raise FileNotFoundError(f"{name} imports {resolved}")
            return f'from "locked/{resolved}"'

        def shader_ref(match):
            asset = path.parent / match["path"]
            return f'new URL("{data_url(asset.read_bytes(), "text/plain")}")'

        code = re.sub(r"""\bfrom\s+['"](?P<spec>\.\.?/[^'"]+)['"]""", module_ref, path.read_text())
        code = re.sub(r'''new URL\("\./(?P<path>shaders/[^"?]+)(?:\?[^"]*)?", import\.meta\.url\)''',
                      shader_ref, code)
        imports["locked/" + name] = data_url(code.encode(), "text/javascript")
    return {"imports": imports}


def stylesheet():
    font = data_url((SOURCE / "sohne-mono.woff2").read_bytes(), "font/woff2")
    labels = (LABELS / "labels.css").read_text().replace("./assets/sohne-mono.woff2", font)
    stage = """
html, body, nav.map {
  width: 100%; height: 100%; margin: 0; overflow: hidden;
  background: #f5f1f0; background: color(display-p3 .956863 .945098 .941176);
}
nav.map { position: relative; touch-action: pan-y pinch-zoom; user-select: none; isolation: isolate; }
canvas { position: absolute; inset: 0; display: block; width: 100%; height: 100%; }
nav.map:focus { outline: none; }
nav.map:focus-visible { outline: 1px solid #686fdc; outline-offset: -2px; }
"""
    return stage + labels + (LABELS / "case.css").read_text()


def case_data(slug, title, sections, slots):
    hub = slots["hub"]
    tips = slots["chapterSlots"]
    if len(tips) != len(sections) or len(set(tips)) != len(tips):
        raise ValueError(f"Chapter IDs differ from the slot map for {slug}")
    chapters = [{**chapter, "id": native_id} for native_id, chapter in zip(tips, sections)]
    return {"slug": slug, "title": title, "hubId": hub, "chapters": chapters}


def render(case, style, imports, native, entry):
    title = html.escape(case["title"])
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#f5f1f0">
<link rel="icon" href="data:,">
<title>{title} · Contents</title>
<style>{style}</style>
<script type="importmap">{imports}</script>
</head>
<body>
<nav class="map" data-case-runtime tabindex="0" aria-label="{title} · Contents"><canvas aria-hidden="true"></canvas></nav>
<script type="application/json" id="case-content">{script_json(case)}</script>
<script type="application/json" id="native-data">{native}</script>
<script type="module">{entry}</script>
</body>
</html>
'''


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--index", type=Path, default=DEFAULT_INDEX)
    projects = contents(parser.parse_args().index)
    slots = json.loads((SOURCE / "chapter-slots.json").read_text())
    if projects.keys() != slots.keys():
        raise ValueError("The chapter slot map differs from the contents index")
    data = json.loads((FROZEN / "hierarchy.json").read_text())
    config = json.loads((FROZEN / "config.json").read_text())
    native = script_json({"data": data, "config": config})
    parents = {edge["target"]: edge["source"] for edge in data["edges"] if edge["type"] == "contains"}
    style = stylesheet()
    imports = script_json(import_map())
    entry = (SOURCE / "case-map.js").read_text()
    out = PROJECT / "maps"
    out.mkdir(exist_ok=True)
    for slug, (title, sections) in projects.items():
        case = case_data(slug, title, sections, slots[slug])
        if any(parents.get(ch["id"]) != case["hubId"] for ch in case["chapters"]):
            raise ValueError(f"A native chapter slot does not belong to {title}")
        (out / (slug + ".html")).write_text(render(case, style, imports, native, entry), encoding="utf-8")


if __name__ == "__main__":
    main()

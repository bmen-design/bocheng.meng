# Bocheng Meng — Portfolio

The homepage is an interactive map of ten projects. The Red Pack opens the published case study layout sample. The other nine project nodes keep their thumbnails and original links. Their URLs currently return an empty 404 page. [Homepage](https://bmen-design.github.io/bocheng.meng/) · [The Red Pack layout sample](https://bmen-design.github.io/bocheng.meng/work/the-red-pack/layout/)

## Source files

| Area | Files |
| --- | --- |
| Homepage map, relationships and thumbnails | [Graph and renderer](source/editions-map/) · [Project relationships](source/Portfolio_2026_Node_Mapping.md) |
| Sample layout, chapter text and navigation | [Renderer and preview guide](source/site-preview/) · [Sample content](source/site-preview/case-sample.json) |
| Type, grid and toolbar | [M+STYLE sources](source/m-style-grid/dist/) |
| Chapter map and original case materials | [Map sources](source/case-study-nodes/) · [Manuscripts and artwork](source/作品集素材总库/) |
| Static snapshot | [Homepage](public/index.html) · [Layout sample](public/work/the-red-pack/layout/index.html) |

## Run locally

From the repository root, start the authoring preview with Python 3.9 or newer.

```sh
python3 -B source/site-preview/preview.py --open
```

With the preview running, check the pages, project thumbnails, chapter navigation and retired routes.

```sh
python3 -B source/site-preview/check_cases.py
```

## Publish

Run `python3 -B export.py --out public` to refresh the static snapshot. On pushes to `main`, GitHub Actions builds the site in `dist/`, runs the desktop and mobile Chrome checks, then deploys to GitHub Pages.

# Bocheng Meng — Portfolio

[Open the interactive portfolio](https://bmen-design.github.io/bocheng.meng/) · [Read Bull User Echo](https://bmen-design.github.io/bocheng.meng/work/bull-user-echo/) · [Read The Moon Zine](https://bmen-design.github.io/bocheng.meng/work/the-moon-zine/)

The homepage is an interactive project map. Each of the ten English case studies opens with a focused view of the home map. The second map, visible between article sections, links its nodes to the corresponding chapters.

## Review the site

| What to inspect | Files |
| --- | --- |
| Home canvas, hierarchy, counts and layout | [Home graph and renderer](source/editions-map/) · [Authored project relationships](source/Portfolio_2026_Node_Mapping.md) |
| Navigation, article rendering and gallery layout | [Shared shell and case renderer](source/site-preview/) |
| M+STYLE typography, grid and toolbar | [Styles and reference markup](source/m-style-grid/dist/) |
| Case study nodes and chapter navigation | [Native map sources and ten exports](source/case-study-nodes/) |
| Manuscripts, chapter index and original artwork | [Project library](source/作品集素材总库/) |
| Published English HTML and assets | [Homepage](public/index.html) · [Ten articles](public/work/) · [Published artwork](public/library/) |

## Run locally

With Python 3.9 or newer, run the authoring server from the repository root:

```sh
python3 -B source/site-preview/preview.py --open
```

The authoring preview listens at [127.0.0.1:4198](http://127.0.0.1:4198/). To audit the ten manuscripts, chapter maps, images and links while it is running:

```sh
python3 -B source/site-preview/check_cases.py
```

The static snapshot can also be served directly with `python3 -m http.server 8000 --directory public`. Open [127.0.0.1:8000](http://127.0.0.1:8000/) for this preview.

## Publish

Edit the authoring files in `source/`. Run `python3 -B export.py --out public` to refresh the review snapshot. GitHub Actions builds a fresh copy in `dist/` from the same sources, runs the desktop and mobile Chrome checks, and deploys it to GitHub Pages on pushes to `main`. The build uses relative links so case pages, media and both embedded maps work under the repository path.

The project library also includes the alternate Novoprotein Identity artwork. The site serves the images used in each published case study.

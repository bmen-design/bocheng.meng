# Portfolio preview

Open `Start.command` in this folder, or run the following command from the workspace root with Python 3.9 or later.

```sh
python3 -B site-preview/preview.py --open
```

The local server listens at [127.0.0.1:4198](http://127.0.0.1:4198/). Use `--port` to select another port. Press Control-C in its terminal to stop it. Refresh the page after editing Markdown, CSS or browser JavaScript. Restart the server after changing Python or the project catalogue.

With the preview running, verify the published pages from the workspace root.

```sh
python3 -B site-preview/check_cases.py
```

The check compares English page content and chapter links with each manuscript, the sidebar index and both chapter map entry points. It also checks editorial groups, original artwork, responsive sources, navigation links and their HTTP responses. Pass `--base` when using a different preview address.

## Entry points and source ownership

| Part | Source | How the preview uses it |
| --- | --- | --- |
| Shared toolbar | `site-preview/shell.py`, `shell.css` and the M+STYLE avatar, account toolbar, fonts and grid in `m-style-grid/dist/` | Home shows the current focus. Each article shows its direction, primary skill and active project from `Portfolio_2026_Node_Mapping.md`. Ancestors link back to the corresponding home view. The path scrolls horizontally on narrow screens. About is reserved on both page types. |
| Home canvas | Top-level `editions-map/` | The home iframe loads this directory directly. `data/portfolio.js` owns the two directions, eight skills and project relationships. `graph-engine.js` computes counts from unique children. `scene.js` and `flower-layout.js` render and arrange the graph. |
| Home navigation | `editions-map/app.js` and `site-preview/home-route.js` | The toolbar reads and restores the selection through `portfolioMapNavigation`. A link such as [Digital Experiences / UX Design](http://127.0.0.1:4198/?direction=digital-experiences&skill=ux-design) opens the same hierarchy on reload. Select an ancestor to return to that level, or tap blank canvas space to move up one level. A project node opens its case directly. |
| Case Study hero | `site-preview/hero-frame.html`, `hero-frame.js`, `hero-camera.js` and `case-hero.js` | The hero instantiates the home graph, scene, camera and labels and frames the project with its primary skill. Hover passes through to the scene. The parent handles page scrolling and pauses the hero render loop when the frame leaves the viewport or the tab becomes hidden. |
| Case Study grid | `m-style-grid/dist/index.html`, `grid.css`, `fonts.css`, `channel-typography.css` and `site-preview/case_page.py` | The hero leads into the title and six English information fields. Info contains the manuscript overview. The remaining fields come from `site-preview/header-facts.json`. The original grid and fonts align the information and gallery at their native breakpoints. |
| Case Study contents map | `case-study-nodes/maps/<slug>.html`, its host stylesheet and the message protocol in `接入说明.md` | The fixed map is visible through openings between chapters. The host sends only the current chapter to the map, which draws its native active state. |
| Chapter navigation | `site-preview/case-reading.js` and `case-layers.js` | Selecting a node scrolls to its indexed chapter. Overview returns to the top of the hero. |
| Scroll and rendering | `site-preview/case.css`, `case-map-input.js` and `case-map-runtime.js` | The openings pass pointer input through to the map. Vertical gestures scroll the document, while horizontal drags rotate the native view. The embedded map runs when an opening is visible. Complete coverage and hidden tabs suspend it. Standalone exports retain their own clock. |
| Manuscripts and artwork | `作品集素材总库/<slug>/case-study.md`, `images/`, optional `sources/`, `sources.json` and `项目侧栏索引.md` | The renderer selects English copy and captions, preserves source media order and uses the sidebar anchors. English metadata and supplemental image descriptions live in `site-preview/`. Original artwork is served in place. An exact source-file match allows an existing WebP size from the portfolio media folder to serve as a preview. |
| Galleries | `site-preview/case_layout.py` and `case-gallery.css` | Manuscript notes and original plates specify comparisons, full-width artwork and detail crops on the M+STYLE grid. Images and English captions are displayed in the reading flow. |
| HTTP entry | `site-preview/preview.py` | Dispatches home and case pages, uses the map catalogue in `case-study-nodes/src/chapter-slots.json` for project routes and supports byte ranges for films. The media archive supplies matching image sizes. The site runs without a package install or build step. |

The hero uses the camera import from the current home scene. When upgrading the home scene, match its versioned camera URL in the import map in `site-preview/hero-frame.html`.

## Published case inventory

Each slug opens at `/work/<slug>`. Counts cover the images folder of each active project. Separate alternate artwork and working files are catalogued in the source library.

| Slug | Chapters | Still images | Additional media |
| --- | ---: | ---: | --- |
| uxtester | 7 | 28 | |
| bull-user-echo | 8 | 23 | |
| novoprotein-web | 3 | 6 | |
| novoprotein-identity | 6 | 29 | 3 PDFs and an Illustrator file |
| urban-interactions | 5 | 28 | 1 animation and 1 video |
| the-red-pack | 5 | 16 | 2 videos and 1 PDF |
| optech-museum | 5 | 25 | |
| the-moon-zine | 5 | 20 | |
| ldtx | 3 | 10 | |
| john-cage | 4 | 14 | |
| **Total** | **51** | **199** | **1 animation, 3 videos, 4 PDFs and 1 Illustrator file** |

For example, [Bull User Echo](http://127.0.0.1:4198/work/bull-user-echo) has a direct [Counting Reviews chapter link](http://127.0.0.1:4198/work/bull-user-echo#counting-reviews). A bookmarked project URL with a trailing slash redirects to its canonical spelling.

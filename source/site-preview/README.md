# Portfolio preview

Run the site with Python 3.9 or later from the folder containing `site-preview/`.

```sh
python3 -B site-preview/preview.py --open
```

[Homepage](http://127.0.0.1:4198/) · [The Red Pack](http://127.0.0.1:4198/work/the-red-pack/) · [The Moon Zine](http://127.0.0.1:4198/work/the-moon-zine/)

The map has ten projects, six specialisms and two main branches. Each article supplies its chapter titles, order, count and anchors. The earlier Red Pack layout URL forwards old bookmarks to the article. The CV button stays disabled until a link is set in [shell.py](shell.py).

## Edit

| Area | Source |
| --- | --- |
| Map, related projects and thumbnails | [Graph](../editions-map/) · [Project data](../editions-map/data/portfolio.js) · [Paths](../Portfolio_2026_Node_Mapping.md) |
| Navigation, toolbar and page | [Navigation](home-route.js) · [Shared shell](shell.py) · [Case renderer](case_page.py) |
| Manuscripts and linked images, diagrams and films | [Project folders](../Case%20Study%20重做/) |
| Display copy and chapter labels | [Text edits](copy/) · [Short titles](section_titles.py) |
| Article layout and image viewer | [Markdown reader](case_layout.py) · [Styles](case-gallery.css) · [Zoom](case-zoom.js) |
| Chapter rail and reading position | [Stack](study-stack.js) · [Styles](study-stack.css) · [Reader](case-reading.js) |
| Chapter map | [Template](../case-study-nodes/maps/the-red-pack.html) · [Slots](../case-study-nodes/src/chapter-slots.json) · [Motion](case-map-runtime.js) |

Each project folder contains a `case-study.md` file and its media. The title, introduction and any material before the first second-level heading form the opening. Each second-level heading starts a chapter. Smaller headings stay within it. Text, tables, lists, captions and media follow the manuscript order. A film link keeps its caption and adds a player immediately below it.

The reader applies the line pairs in `copy/<slug>.patch` in memory. Each pair contains one exact source line prefixed with `-` and its display text prefixed with `+`. Separate pairs with a blank line. Remove a pair to restore that line. The build stops if it cannot match an edit uniquely. Shorter labels apply to the article, chapter links and map. Update [existing bookmarks](case-reading.js) when changing chapter anchors.

The export copies each linked file byte for byte. Select a still or diagram to zoom and pan. Restart the server after adding media or editing Python files.

## Check and export

With the preview open, run the checks in a second terminal. Use `--port` on the server and `--base` on the check for a different address.

```sh
python3 -B site-preview/check_cases.py --preflight
python3 -B site-preview/static_site.py --out public
```

Use an empty folder or a previous export for the output. The export contains the rendered site and the media used by its articles. Paths are relative to each document so the same files work at the root or in a project directory.

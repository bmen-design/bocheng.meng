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
| Article, metadata, image order, descriptions and captions | [Articles](articles/) · [Artwork and image sizes](art/) |
| Groups of one to three images | [Gallery renderer](case_layout.py) · [Gallery styles](case-gallery.css) |
| Chapter rail and reading position | [Stack](study-stack.js) · [Styles](study-stack.css) · [Reader](case-reading.js) |
| Chapter map | [Template](../case-study-nodes/maps/the-red-pack.html) · [Slots](../case-study-nodes/src/chapter-slots.json) · [Motion](case-map-runtime.js) |

Each gallery row contains one to three objects. Use an art key and a description for every item. Captions and alternate images for narrow screens are optional. Full-size images open in their own tab. Restart the server after adding articles, changing filenames or updating Python code.

## Check and export

With the preview open, run the checks in a second terminal. Use `--port` on the server and `--base` on the check for a different address.

```sh
python3 -B site-preview/check_cases.py --preflight
python3 -B site-preview/static_site.py --out public
```

Use an empty folder or a previous export for the output. The export contains the rendered site and the media used by its articles. Paths are relative to each document so the same files work at the root or in a project directory.

# Portfolio preview

Open `Start.command` in this folder, or run the following command from the directory containing `site-preview/` with Python 3.9 or later.

```sh
python3 -B site-preview/preview.py --open
```

The homepage shows all ten projects and their thumbnails. The Red Pack opens the five-chapter layout sample. The other nine project links retain their original addresses and return a blank page with HTTP status 404. [Local homepage](http://127.0.0.1:4198/) · [Local layout sample](http://127.0.0.1:4198/work/the-red-pack/layout/)

To check the public pages, thumbnail assets, chapter navigation and retired routes, run this command while the preview is running.

```sh
python3 -B site-preview/check_cases.py
```

Use `--port` on the server and `--base` on the check to use another preview address. Restart the server after changing Python.

## Editing

| Area | Source |
| --- | --- |
| Home map and its embedded view at the top of the sample | [Graph and renderer](../editions-map/) · [Project data](../editions-map/data/portfolio.js) · [Navigation](home-route.js) |
| Toolbar, page structure and fonts | [Shared shell](shell.py) · [Case renderer](case_page.py) · [M+STYLE grid](../m-style-grid/dist/) |
| Chapter text, metadata, placeholder images and captions | [Layout sample](case-sample.json) |
| Responsive gallery and desktop chapter stack | [Gallery styles](case-gallery.css) · [Stack styles](study-stack.css) · [Scroll behavior](study-stack.js) |
| Embedded chapter map | [Map source](../case-study-nodes/maps/the-red-pack.html) · [Reader navigation](case-reading.js) |
| Archived case manuscripts and original artwork | [Project library](../作品集素材总库/) |

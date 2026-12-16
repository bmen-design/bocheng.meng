# Portfolio preview

Run the site with Python 3.9 or later from the folder containing `site-preview/`.

```sh
python3 -B site-preview/preview.py --open
```

[Homepage](http://127.0.0.1:4198/) · [The Red Pack](http://127.0.0.1:4198/work/the-red-pack/) · [The Moon Zine](http://127.0.0.1:4198/work/the-moon-zine/)

The map has ten projects, six specialisms and two main branches. Each article supplies its chapter titles, order, count and anchors. The earlier Red Pack layout URL forwards old bookmarks to the article. The CV button opens the shared PDF in a new tab. Update `CV_URL` in [shell.py](shell.py) when the file changes and check the link while signed out.

## Edit

| Area | Source |
| --- | --- |
| Map, related projects and thumbnails | [Graph](../editions-map/) · [Project data](../editions-map/data/portfolio.js) · [Paths](../Portfolio_2026_Node_Mapping.md) |
| Navigation, toolbar and page | [Navigation](home-route.js) · [Shared shell](shell.py) · [Case renderer](case_page.py) |
| Type and color | [Areal](../editions-map/areal.css) · [Toolbar and theme](shell.css) · [Case text](case.css) · [Diagrams](study-diagrams.css) · [Map labels](../editions-map/labels.css) |
| Manuscripts and linked images, diagrams and films | [Project folders](../Case%20Study%20重做/) |
| Display copy and chapter labels | [Text edits](copy/) · [Short titles](section_titles.py) · [Chapter introductions](chapter-intros.json) · [Info rows](header-facts.json) |
| Article layout | [Markdown reader](case_layout.py) · [Styles](case-gallery.css) |
| Chapter rail and reading position | [Stack](study-stack.js) · [Styles](study-stack.css) · [Reader](case-reading.js) |
| Chapter map | [Template](../case-study-nodes/maps/the-red-pack.html) · [Slots](../case-study-nodes/src/chapter-slots.json) · [Motion](case-map-runtime.js) · [Drawing surface](reading-surface.js) |

Each project folder contains a `case-study.md` file and its media. The five Info rows in [header-facts.json](header-facts.json) replace the opening summary table or `module-00-project-context.svg` strip. Both formats stay in the source manuscripts. The gallery opens with the first artwork. Each second-level heading starts a chapter. Smaller headings stay within it. Text, lists, captions and media follow the manuscript order. A film link keeps its caption and adds a player immediately below it.

The reader applies the line pairs in `copy/<slug>.patch` in memory. Each pair contains one exact source line prefixed with `-` and its display text prefixed with `+`. Separate pairs with a blank line. Remove a pair to restore that line. The build stops if it cannot match an edit uniquely. Shorter labels apply to the article, chapter links and map. Update [existing bookmarks](case-reading.js) when changing chapter anchors.

The chapter map numbers the links in reading order. The sidebar and mobile headings show the title alone. Each chapter has a separate introduction in `chapter-intros.json`, keyed by project slug and existing chapter anchor. Write enough for at least two lines at the widest measure of 36em. Keep the opening of the main text in mind since phone readers see both paragraphs in sequence.

Keep the chapter camera, labels and pointer positions aligned to the opening in the grid. Both canvas backends draw across the viewport so branches can run under the left column. Fade the page over the full width above and below the opening. Soften the ink behind pinned text and leave the space below the index clear for the branches.

On screens wider than 840px the chapter introduction and the first item in the right column start 10px below the heading rule. Leave 20px after the visible Info block in the pinned sidebar. The next heading covers the previous introduction as the reader scrolls. At 840px and below, leave 45px after Info and after each chapter introduction.

## Typography and color

The portfolio uses the [M+STYLE channel](https://www.are.na/bocheng-meng-upxjrl3y5ek/m-style-mnjdcuxsgyi) as a reference. It loads Areal locally and uses Are.na’s Dawn theme. The page background is `#F5F1F0`, Info copy is `#342C2A`, headings and buttons use `#4A4240`, and labels use `#7F7977`. The Novoprotein diagrams use neutral `#666666` ink. Preserve the spelling and capitalization of each name. Map labels use Areal’s mono axis.

| Element | Size / line height in CSS pixels | Weight |
| --- | --- | --- |
| Project title | 28 / 35, or 19.2 / 27.84 at 520px and below and in short landscape sidebars (over 840px through 1100px wide and under 370px tall) | 700 |
| Toolbar label in Söhne Mono | 12 in a 24px control, or a 37px control at 520px and below. The label drops to 11px at 340px and below. | 300 |
| Info and chapter labels in Söhne Mono | 11 / 11 | 300 |
| Fact labels in Söhne Mono | 11 / 16.875 | 300 |
| Summary, chapter introductions, fact values and captions | 12.5 / 16.875 | 400 |
| Article paragraph | 16 / 23.2 | 400 |
| Article heading (h3) | 19.2 / 27.84 | 700 |
| Nested heading (h4) | 16 / 23.2 | 700 |

The case grid keeps 12 columns and 16px gutters. Prose uses a 10px gap, captions sit 5px below the image and successive plates stay 16px apart. The book covers and spreads in The Moon Zine and John Cage use the original paper and shadow masks on the same Dawn ground as the other mounted work.

On wide screens, headings, paragraphs and lists share a measure of 44.94 times the body size (about 719px at 16px). When an h4 directly follows an h3, keep 10px between them. A new heading after prose gets 20px.

When text between two plates introduces the next image, allow 55px above and 35px below. At widths up to 1023px those spaces are 40px and 25px.

Keep the avatar and CV fixed. The breadcrumb buttons stay on one line and scroll continuously. Fade up to 20px at each edge with more content. Each button has its own mask and backdrop so the 4px gaps stay clear. Set the button corner radius to one eighth of its height and keep the avatar circular. Check both ends and a partial swipe, then use Tab to reach the earlier links. Case buttons use 78% fill and 6px blur.

The export copies each linked artwork file byte for byte. Restart the server after adding media or editing Python files, Info rows or chapter introductions.

## Check and export

With the preview open, run the checks in a second terminal. Use `--port` on the server and `--base` on the check for a different address.

```sh
python3 -B site-preview/check_cases.py --preflight
python3 -B site-preview/static_site.py --out public
```

Use an empty folder or a previous export for the output. The export contains the rendered site and the media used by its articles. Paths are relative to each document so the same files work at the root or in a project directory.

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
| Page transitions and mobile breadcrumbs | [Motion](page-motion.js) · [Path scrolling and fades](shell-trail.js) |
| Type and color | [Areal](../editions-map/areal.css) · [Toolbar and theme](shell.css) · [Case text](case.css) · [Diagrams](study-diagrams.css) · [Map labels](../editions-map/labels.css) |
| Manuscripts and linked images, diagrams and films | [Project folders](../Case%20Study%20重做/) |
| Display copy and chapter labels | [Text edits](copy/) · [Short titles](section_titles.py) · [Chapter summaries](chapter-intros.json) · [Info rows](header-facts.json) |
| Article layout | [Markdown reader](case_layout.py) · [Styles](case-gallery.css) |
| Chapter rail and reading position | [Stack](study-stack.js) · [Styles](study-stack.css) · [Reader](case-reading.js) |
| Chapter map | [Template](../case-study-nodes/maps/the-red-pack.html) · [Slots](../case-study-nodes/src/chapter-slots.json) · [Motion](case-map-runtime.js) · [Drawing surface](reading-surface.js) |

Each project folder contains a `case-study.md` file and its media. The five Info rows in [header-facts.json](header-facts.json) replace the opening summary table or `module-00-project-context.svg` strip. Both formats stay in the source manuscripts. The gallery opens with the first artwork. Each second-level heading starts a chapter. Smaller headings stay within it. Text, lists, captions and media follow the manuscript order. A film link keeps its caption and adds a player immediately below it.

The reader applies the line pairs in `copy/<slug>.patch` in memory. Each pair contains one exact source line prefixed with `-` and its display text prefixed with `+`. Separate pairs with a blank line. Remove a pair to restore that line. The build stops if it cannot match an edit uniquely. Shorter labels apply to the article, chapter links and map. Update [existing bookmarks](case-reading.js) when changing chapter anchors.

In the toolbar, keep Bocheng Meng and CV free of counts. Direction, skill and project buttons show the number of skills, projects and chapters respectively as small superscripts. The chapter map numbers the links in reading order. The sidebar and mobile headings omit these numbers. A summary sits beneath each chapter heading. As the next row pins, the previous summary fades away. Info, project facts and chapter headings share the same 1px rule (`--colors-gray1`).

Keep the chapter camera, labels and pointer positions aligned to the opening in the grid. Both canvas backends draw across the viewport so branches can run under the left column. Fade the page over the full width above and below the opening. Soften the ink behind pinned text and leave the space below the index clear for the branches.

Use 4px spacing steps across the portfolio, with 2px steps for fine adjustments around rules and artwork edges. Start the summary and chapter copy 12px below their rules. Leave 24px from the end of the summary to Client. Above 840px the title pins on the left and chapters open in the right column. Leave 20px between the visible Info rows and the first pinned chapter. Keep the 2px gap between chapter rows. At 840px and below, the article starts 44px after the facts or chapter summary.

## Typography and color

The portfolio uses the [M+STYLE channel](https://www.are.na/bocheng-meng-upxjrl3y5ek/m-style-mnjdcuxsgyi) as a reference. It loads Areal locally and uses Are.na’s Dawn theme. The page background is `#F5F1F0`, Info copy is `#342C2A`, headings and buttons use `#4A4240`, and labels use `#7F7977`. The Novoprotein diagrams use neutral `#666666` ink. Preserve the spelling and capitalization of each name. Map labels use Areal’s mono axis.

| Element | Size / line height in CSS pixels | Weight |
| --- | --- | --- |
| Project title in Söhne Mono (initial capitals, −0.05em letter spacing and −0.18em word spacing) | 28 / 35 by default, 24 / 30 over 840px through 960px, 19.2 / 27.84 at 520px and below and in short landscape sidebars (over 840px through 1100px wide and under 370px tall) | 300 |
| Toolbar label in Söhne Mono | 12 in a 24px control, or a 37px control at 520px and below. The label drops to 11px at 340px and below. | 300 |
| Info and chapter labels in Söhne Mono | 11 / 11 | 300 |
| Fact labels in Söhne Mono | 11 / 16.875 | 300 |
| Info and chapter summaries, fact values and captions in Areal | 12.5 / 16.875 | 400 |
| Article paragraphs, lists and quotations in Areal | 16 / 23.2 | 400 |
| Article heading (h3) in Dawn gray5 | 19.2 / 27.84 | 700 |
| Nested heading (h4) in Dawn gray5 | 16 / 23.2 | 700 |

The case grid keeps 12 columns and 16px gutters. Prose uses a 12px gap, captions sit 4px below the image and successive plates stay 16px apart. The book covers and spreads in The Moon Zine and John Cage use the original paper and shadow masks on the same Dawn ground as the other mounted work.

On wide screens, headings, paragraphs and lists share a measure of 44.94 times the body size (about 719px at 16px). When an h4 directly follows an h3, keep 12px between them. A new heading after prose gets 20px.

When text between two plates introduces the next image, allow 56px above and 36px below. At widths up to 1023px those spaces are 40px and 24px.

Keep the avatar and CV fixed. The breadcrumb buttons stay on one line and scroll continuously. Fade up to 20px at each edge with more content. Each button has its own mask and backdrop so the 4px gaps stay clear. Set the button corner radius to one eighth of its height and keep the avatar circular. Check both ends and a partial swipe, then use Tab to reach the earlier links. Case buttons use 78% fill and 6px blur.

The export copies each linked artwork file byte for byte. Restart the server after adding media or editing Python files or Info rows.

## Check and export

With the preview open, run the checks in a second terminal. Use `--port` on the server and `--base` on the check for a different address.

```sh
python3 -B site-preview/check_cases.py --preflight
python3 -B site-preview/static_site.py --out public
```

Use an empty folder or a previous export for the output. The export contains the rendered site and the media used by its articles. Paths are relative to each document so the same files work at the root or in a project directory.

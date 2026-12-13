# Bocheng Meng · Portfolio

[Open the portfolio](https://bmen-design.github.io/bocheng.meng/)

| Digital experiences | Graphic systems |
| --- | --- |
| [uxoffice® · uxtester](https://bmen-design.github.io/bocheng.meng/work/uxtester/) | [Novoprotein · Visual Identity](https://bmen-design.github.io/bocheng.meng/work/novoprotein-identity/) |
| [Bull User Echo](https://bmen-design.github.io/bocheng.meng/work/bull-user-echo/) | [Optech Museum](https://bmen-design.github.io/bocheng.meng/work/optech-museum/) |
| [Novoprotein · Homepage Design](https://bmen-design.github.io/bocheng.meng/work/novoprotein-web/) | [Beijing Dance LDTX](https://bmen-design.github.io/bocheng.meng/work/ldtx/) |
| [The Red Pack](https://bmen-design.github.io/bocheng.meng/work/the-red-pack/) | [Urban Interactions, UABB](https://bmen-design.github.io/bocheng.meng/work/urban-interactions/) |
| | [The Moon Zine](https://bmen-design.github.io/bocheng.meng/work/the-moon-zine/) |
| | [John Cage 4′33″](https://bmen-design.github.io/bocheng.meng/work/john-cage/) |

## Run locally

Use Python 3.9 or later from the repository root.

```sh
python3 -B source/site-preview/preview.py --open
```

[Editing guide](source/site-preview/) · [Articles](source/Case%20Study%20重做/) · [Map](source/editions-map/) · [Project relationships](source/Portfolio_2026_Node_Mapping.md)

Run `python3 -B export.py --out public` to check the source and rebuild the [static snapshot](public/). GitHub Actions builds the same files in `dist/` on pushes to `main`, runs Chrome checks at three widths and deploys to GitHub Pages.

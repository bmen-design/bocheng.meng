"""The M+STYLE toolbar and style imports shared by both portfolio page types."""
from html import escape
import json
from pathlib import Path
import re
from urllib.parse import urlencode


# The replica ships its theme, reset and component base in the HTML itself.
template = (Path(__file__).resolve().parents[1] / "m-style-grid/dist/index.html").read_text()
style_start = template.index('<style id="stitches">')
style_end = template.index("</style>", style_start) + len("</style>")
# Keep the replica layout. Use the original Are.na type scale in Stitches.
style_paths = {"/grid.css", "/account-nav.css"}
links = [f'<link rel="stylesheet" href="/m-style{escape(href)}">'
         for href in re.findall(r'<link rel="stylesheet" href="([^"]+)"', template)
         if href.partition("?")[0] in style_paths]
SHELL_STYLES = "\n".join([
    '<meta name="theme-color" content="#F5F1F0">',
    '<link rel="preload" href="/editions-map/assets/areal.woff2" as="font" type="font/woff2" crossorigin>',
    '<link rel="preload" href="/m-style/assets/fonts/SohneMono-Buch.woff2" as="font" type="font/woff2" crossorigin>',
    template[style_start:style_end], *links,
    '<link rel="stylesheet" href="/editions-map/areal.css">',
    '<link rel="stylesheet" href="/site/shell.css">',
])

TRAIL_INIT = Path(__file__).with_name('shell-trail.js').read_text()
PAGE_MOTION = Path(__file__).with_name('page-motion.js').read_text()
BUTTON = "c-hTwdXI c-bUIkFP c-bUIkFP-jzSEFA-size-sm"
CV_URL = "https://drive.google.com/file/d/1FtdlKCZ91JhXjOknmGWjZbNk4QxxTy0V/view?usp=sharing"


def render_topbar(title=None, navigation=None, chapters=0, *, paths=None):
    def count(n):
        return f'<sup aria-hidden="true">{n}</sup>' if n else ""

    path_data = ""
    if title is None:
        owner = count(len(paths))
        path_data = f' data-paths="{escape(json.dumps(paths, separators=(",", ":")))}"'
        context = (f'<a class="{BUTTON}" data-home-direction href="/" hidden></a>'
                   f'<a class="{BUTTON}" data-home-skill href="/" hidden></a>')
        page_hook = ""
        root_hook = " data-home-root"
    else:
        direction, skill = navigation["direction"], navigation["skill"]
        root_count, branches, works = navigation["counts"]
        owner = count(root_count)
        direction_url = "/?" + urlencode({"direction": direction["key"]})
        skill_url = "/?" + urlencode({"direction": direction["key"], "skill": skill["key"]})
        context = (f'<a class="{BUTTON}" data-home-direction href="{escape(direction_url)}" title="{escape(direction["title"])}">{escape(direction["title"])}{count(branches)}</a>'
                   f'<a class="{BUTTON}" data-home-skill href="{escape(skill_url)}" title="{escape(skill["title"])}">{escape(skill["title"])}{count(works)}</a>'
                   f'<span class="{BUTTON} shell-project-title" aria-current="page">{escape(title)}{count(chapters)}</span>')
        page_hook = " data-case-topbar"
        root_hook = ""
    return f"""
<header class="site-shell" data-ms-owner{page_hook}>
  <nav class="owner-toolbar" aria-label="Portfolio navigation">
    <div class="shell-path">
      <a class="owner-account c-hTwdXI" href="/" aria-label="Bocheng Meng, home">
        <span aria-hidden="true" class="c-kNfSEB c-kNfSEB-rloUt-variant-round c-kNfSEB-XPzZk-size-xs">
          <img src="/m-style/assets/bocheng-meng-avatar.jpg" alt="" width="37" height="37">
        </span>
      </a>
      <div class="shell-trail"{path_data}>
        <a class="owner-name {BUTTON}" href="/"{root_hook}><span class="owner-control-label">Bocheng Meng</span>{owner}</a>
        {context}
      </div>
    </div>
    <div class="shell-action">
      <a class="{BUTTON}" href="{escape(CV_URL)}" target="_blank" rel="noopener noreferrer"
         aria-description="PDF, opens in a new tab">CV</a>
    </div>
  </nav>
</header><script>{TRAIL_INIT}</script><script>{PAGE_MOTION}</script>"""

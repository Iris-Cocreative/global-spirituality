"""Write the Kindred gallery into index.html from assets/kindred/kindred.json.

    py tools/build_kindred.py

Replaces everything between the KINDRED:START and KINDRED:END comments.
Cards are sorted by name; CSS columns read them down each column.
"""
import html
import json
import re
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent.parent
esc = lambda s: html.escape(s or "", quote=True)

items = json.loads((ROOT / "assets/kindred/kindred.json").read_text(encoding="utf-8"))
items.sort(key=lambda e: e["name"].lower())
cards = []
for it in items:
    host = urlparse(it["url"]).netloc.replace("www.", "")
    cards.append(f'''    <a class="card stack gs-kin" href="{esc(it['url'])}">
      <img src="/{esc(it['file'])}" width="{it['width']}" height="{it['height']}" alt="{esc(it['alt'])}" loading="lazy" decoding="async">
      <span class="stack gs-kin-body">
        <span class="t-h4">{esc(it['name'])}</span>
        <span class="t-sm u-text-secondary">{esc(it['blurb'])}</span>
        <span class="t-xs gs-label u-text-tertiary">{esc(host)}</span>
      </span>
    </a>''')
page = ROOT / "index.html"
s = page.read_text(encoding="utf-8")
s = re.sub(r"<!-- KINDRED:START.*?-->.*?<!-- KINDRED:END -->",
           "<!-- KINDRED:START (py tools/build_kindred.py) -->\n" + "\n".join(cards) + "\n    <!-- KINDRED:END -->",
           s, flags=re.S)
page.write_text(s, encoding="utf-8")
print(len(cards), "cards")

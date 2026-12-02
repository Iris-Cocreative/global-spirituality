"""Build the 2008 statement pages from data/statement/<lang>.json.

    py tools/build_statements.py

Writes statement/index.html (English) and statement/<lang>/index.html for
each translation, the old WordPress language paths (/spanish/ ...) as
redirects, and sitemap.xml. Run it again after changing the data or this
template. The JSON holds the text exactly as the 2008 authors wrote it.
"""
import html
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://global-spirituality.info"
VERSION = "11"  # bump with the CSS/JS query strings in index.html

LANGS = [  # code, name in its own language, old WordPress path
    ("en", "English", "statement"),
    ("es", "Español", "spanish"),
    ("it", "Italiano", "italian"),
    ("de", "Deutsch", "german"),
    ("fr", "Français", "french"),
    ("zh", "中文", "chinese"),
]


def url_for(code):
    return "/statement/" if code == "en" else f"/statement/{code}/"


def esc(s):
    return html.escape(s or "", quote=True)


def page(data, code):
    title = data.get("title") or "An Invitation to Global Spirituality"
    subtitle = data.get("subtitle") or ""
    first = next((p for s in data["sections"] for p in s["paragraphs"]), "")
    desc = (first[:150].rsplit(" ", 1)[0] + "…") if len(first) > 150 else first
    alternates = "\n".join(
        f'<link rel="alternate" hreflang="{c}" href="{SITE}{url_for(c)}">' for c, _, _ in LANGS
    ) + f'\n<link rel="alternate" hreflang="x-default" href="{SITE}/statement/">'
    langs = "\n".join(
        f'      <a class="tag cc-outline" href="{url_for(c)}" hreflang="{c}" lang="{c}"'
        + (' aria-current="page"' if c == code else "")
        + f'><span class="tag-label">{esc(n)}</span></a>'
        for c, n, _ in LANGS
    )
    body = []
    if data.get("intro"):
        body.append(f"      <p>{esc(data['intro'])}</p>")
    for s in data["sections"]:
        if s.get("heading"):
            body.append(f"      <h2>{esc(s['heading'])}</h2>")
        for p in s["paragraphs"]:
            body.append(f"      <p>{esc(p)}</p>")
    body = "\n".join(body)
    people = json.loads((ROOT / "data" / "authors.json").read_text(encoding="utf-8"))["authors"]
    authors = "\n".join(
        f'        <li class="list-item"><div class="list-body"><span class="list-title">{esc(a["name"])}</span>'
        f'<span class="list-sub">{esc(a["role"])} · {esc(a["country"])}</span></div></li>'
        for a in people
    )
    note_lang = "" if code == "en" else ' lang="en"'
    which = "" if code == "en" else f" This is the {dict((c, n) for c, n, _ in LANGS)[code]} translation published with it."
    return f"""<!doctype html>
<html lang="{code}" data-product="gs" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{esc(title)} (2008) · Global Spirituality</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{SITE}{url_for(code)}">
{alternates}
<meta property="og:type" content="article">
<meta property="og:title" content="{esc(title)} (2008)">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{SITE}{url_for(code)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;1,8..60,400&display=swap">
<link rel="stylesheet" href="/vendor/trellis/core.css">
<link rel="stylesheet" href="/gs.css?v={VERSION}">
<link rel="stylesheet" href="/site.css?v={VERSION}">
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>

<header class="gs-bar context" lang="en">
  <div class="frame cluster gs-bar-row">
    <a class="t-label gs-label gs-brand" href="/">← Global Spirituality</a>
    <nav class="cluster t-label gs-label" aria-label="Sections">
      <a href="/#doorways">Ways in</a>
      <a href="/#tensions">Tensions</a>
      <a href="/#groups">Groups</a>
    </nav>
  </div>
</header>

<main id="main" class="gs-statement">
  <article class="frame context stack">
    <p class="t-eyebrow gs-label u-text-tertiary" lang="en">The 2008 statement</p>
    <h1 class="t-h1">{esc(title)}</h1>
    {f'<p class="t-xl u-text-secondary">{esc(subtitle)}</p>' if subtitle else ''}
    <nav class="cluster" aria-label="Languages">
{langs}
    </nav>
    <div class="card stack gs-frame-note gs-measure"{note_lang}>
      <p class="t-sm u-text-secondary">In December 2008, eight people from different religious and philosophical paths met at Villa Unspunnen in Switzerland to write this statement together. It’s kept here exactly as they wrote it.{which}</p>
      <p class="t-sm u-text-secondary">Today it’s the first voice in a wider commons. It speaks from a contemplative, heart-centered view, which is one of many ways people come to the sacred. <a href="/#doorways">See the other doorways</a>.</p>
    </div>
    <div class="prose">
{body}
    </div>
    <section class="stack" lang="en" aria-labelledby="authors-h">
      <h2 class="t-h4" id="authors-h">Written together by</h2>
      <ul class="list">
{authors}
      </ul>
    </section>
    <div class="cluster" lang="en">
      <a class="button cc-primary" href="/#groups"><span class="button-label">Read it with a group</span></a>
    </div>
  </article>
</main>

<footer class="gs-foot" lang="en">
  <div class="frame cluster gs-foot-row t-label gs-label u-text-tertiary">
    <span>Global Spirituality · An invitation since 2008, a commons since 2026</span>
    <span>Looked after by <a href="https://iriscocreative.com/">Iris Cocreative</a></span>
  </div>
</footer>

<script src="/vendor/trellis/settle.js"></script>
</body>
</html>
"""


def redirect(to):
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8">
<title>Global Spirituality</title>
<link rel="canonical" href="{SITE}{to}">
<meta name="robots" content="noindex">
<meta http-equiv="refresh" content="0; url={to}">
</head><body><p>This page has moved: <a href="{to}">continue</a>.</p></body></html>
"""


def main():
    built = []
    for code, _, old in LANGS:
        src = ROOT / "data" / "statement" / f"{code}.json"
        if not src.exists():
            print(f"skip {code}: no {src.relative_to(ROOT)}")
            continue
        data = json.loads(src.read_text(encoding="utf-8"))
        out = ROOT / url_for(code).strip("/") / "index.html"
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(page(data, code), encoding="utf-8")
        built.append(code)
        if old != "statement":
            stub = ROOT / old / "index.html"
            stub.parent.mkdir(parents=True, exist_ok=True)
            stub.write_text(redirect(url_for(code)), encoding="utf-8")
        print(f"built {out.relative_to(ROOT)}")

    urls = ["/"] + [url_for(c) for c in built]
    sitemap = ['<?xml version="1.0" encoding="UTF-8"?>',
               '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    sitemap += [f"  <url><loc>{SITE}{u}</loc></url>" for u in urls]
    sitemap.append("</urlset>")
    (ROOT / "sitemap.xml").write_text("\n".join(sitemap) + "\n", encoding="utf-8")
    print("sitemap:", len(urls), "urls")


if __name__ == "__main__":
    main()

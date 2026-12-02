# Trellis ledger

What Global Spirituality needed that Trellis 0.11.0 doesn't have, what we used instead, and what Trellis might gain.

| # | Needed | Used instead | Trellis could gain |
|---|---|---|---|
| 1 | A slim fixed bar across the top of a marketing page: brand left, anchor links right, links hidden on a phone | `.gs-bar` (own part, translucent per D115) | `.shell.cc-top` covers an app; a lighter "site bar" variant for single-page sites, or a note in the README on using `.shell` for one |
| 2 | A masonry gallery (cards of different heights packed in columns) | `.gs-masonry` with CSS `columns`, cards `break-inside: avoid` | A `.grid.cc-masonry` once `grid-template-rows: masonry` / `display: grid-lanes` ships; CSS columns order top-to-bottom, so alphabetical reads down each column |
| 3 | A full-screen opening on a light ground with a canvas behind the words | `.gs-hero` (own part) | `.cover` assumes dark media (white text, black scrim, words at the end). A `.cover.cc-light` or `--cover-ink` / `--cover-align` variables |
| 4 | An interactive SVG (the tension triangle) whose labels use the label font | `.gs-tri text { font-family: var(--font-mono) }` | Nothing needed yet; a note on type roles inside SVG would help |
| 5 | A grid of cards as the section body | `.section-body > .grid` (wrapped) | When `.section-body` is itself the `.grid`, the outset rule for a stack child steps out each card, so the column gap disappears. The outset rule could skip a `.section-body` that is also a `.cols`/`.grid`/`.split`/`.rail` |

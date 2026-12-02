# Global Spirituality (global-spirituality.info)

Source of truth: `GLOBAL-SPIRITUALITY-BUILD.md`.

This project is built on Trellis. Before writing or changing any CSS, markup or mockup, use the `trellis` skill. Use Trellis primitives and tokens, no raw values, and run `tools/check.js` with the budget before finishing:

```bash
node ../trellis/tools/check.js . --core vendor/trellis/core.css --budget check.budget.json
```

- Statement pages (`statement/`, `statement/<lang>/`), the old WordPress language redirects and `sitemap.xml` are generated: edit `tools/build_statements.py` or `data/statement/*.json`, then `py tools/build_statements.py`. Never hand-edit the output.
- The 2008 statement text is verbatim (British spelling included). Don't "correct" it.
- Copy in James's voice: use the `iris-voice` skill. American English, no em dashes.
- Bump the `?v=` query strings in `index.html` and `VERSION` in the build script on every CSS/JS change.

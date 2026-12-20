# Hive combos

Open `standalone.html` (double-click it). That's it: no server, no Python. Arrange runs inside the page.

| Path | What it is |
|---|---|
| `data/combos.json` | The database: every bee and combo. Update this when the game changes. |
| `src/page.html`, `src/style.css`, `src/js/*.js` | The website, split by job. **Edit these**, not `index.html`. |
| `src/worker.js` | The optimiser (fill, build, reorder). Runs in a Web Worker, so the page stays responsive. |
| `build.py` | Builds `index.html` and `standalone.html` from `src/` and `data/`. Run it after any edit. |
| `scrape.js` + `import_scrape.py` | Console script that collects the live site's data, and the importer that turns it into `data/combos.json`. |
| `tests/smoke.py` | Quick end-to-end check (optional, needs playwright). |

## Workflow
- Changed the website or optimiser: edit the file in `src/`, run `python3 build.py`.
- Game updated: run `scrape.js` on the live site, then `python3 import_scrape.py hive-scrape.json`, then `python3 build.py`.
- Hosting: upload `standalone.html` on its own, or `index.html` + `data/` (needs a web server to read the JSON).

## Notes
- Four copies of the search run in parallel and the best result wins. Settings are fixed, so the same request always gives the same result.
- Combos marked ☢ need every bee in them to be mutated. They're counted by default; untick **Include mutation combos** to ignore them.
- Combos that need gifted bees are treated as if you have them gifted.

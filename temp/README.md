# Hive combos

| Path | What it is |
|---|---|
| `data/combos.json` | The database: every bee and combo. Update this when the game changes. |
| `src/page.html`, `src/style.css`, `src/js/*.js` | The website, split by job. **Edit these**, not `index.html`. |
| `build.py` | Builds `index.html` and `standalone.html` from `src/`. Run it after editing. |
| `optimise.py` | The arranger, and a small server for the website. Python 3.10+, no packages. |
| `scrape.js` + `import_scrape.py` | Console script that collects the live site's data, and the importer that turns it into `data/combos.json`. |
| `tests/smoke.py` | Quick end-to-end check (optional, needs playwright). |

## Running it
`python3 optimise.py serve` serves the website and the optimiser together and opens http://localhost:8765. Nothing else to start.

Hosting the site elsewhere (Vercel, GitHub Pages)? Upload `index.html` and `data/`, or just `standalone.html`. There, Arrange falls back to a file route: download the request, run `python3 optimise.py hive-request.json`, load `hive-result.json` back into the page.

`--steps` (search length) and `--jobs` (parallel workers, default all cores) tune the search. The same request with the same settings always gives the same result.

## Notes
- Combos marked ☢ need every bee in them to be mutated. The site doesn't track mutations, so they're off by default; tick **Include mutation combos** to count and use them.
- Combos that need gifted bees are treated as if you have them gifted.

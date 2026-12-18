# Hive combos

| File | What it is |
|---|---|
| `index.html` | The website. Interface only: no combo data and no algorithm inside. |
| `data/combos.json` | The database: every bee and every combo (shape, effects, requirements). Update this when the game changes. |
| `optimise.py` | The arranger. Runs separately in Python 3.10+, no packages needed. |
| `bundle.py` | Optional. Builds `standalone.html`, a single file with the data built in. |
| `scrape.js` | Console script that collects data from the live Hive Builder site. |
| `import_scrape.py` | Turns the file `scrape.js` downloads into `data/combos.json`: `python3 import_scrape.py hive-scrape.json` |

## Using it
1. Serve the folder: `python3 -m http.server` then open http://localhost:8000
   (or open `standalone.html` after running `python3 bundle.py`).
2. Start the optimiser in another terminal: `python3 optimise.py serve`
3. Place bees, set priorities, press **Arrange**. The site sends your hive to the optimiser and shows the result.

No server running? Arrange shows a file route instead: download the request, run
`python3 optimise.py hive-request.json`, then load `hive-result.json` back into the page.

`--steps` (search length) and `--jobs` (parallel workers, default all cores) tune the search.
The same request with the same settings always gives the same result.

## Notes
- Combos marked ☢ need every bee in them to be mutated. The site doesn't track mutations, so they're off by default; tick **Include mutation combos** to count and use them.
- Combos that need gifted bees are treated as if you have them gifted.

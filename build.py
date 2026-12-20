#!/usr/bin/env python3
"""Builds index.html and standalone.html from the files in src/.
src/worker.js is the optimiser (runs in a Web Worker inside the page).

Edit src/page.html (markup), src/style.css, or one of src/js/*.js (loaded in filename order,
all inside one function), then run:  python3 build.py
standalone.html is index.html with data/combos.json built in, so it works as a single file."""
import glob, json, os

here = os.path.dirname(os.path.abspath(__file__))
read = lambda *p: open(os.path.join(here, *p), encoding="utf-8").read()
js = "".join(open(f, encoding="utf-8").read() for f in sorted(glob.glob(os.path.join(here, "src", "js", "*.js"))))
html = read("src", "page.html").replace("{{STYLE}}", read("src", "style.css")).replace("{{WORKER}}", read("src", "worker.js")).replace("{{SCRIPT}}", js)
open(os.path.join(here, "index.html"), "w", encoding="utf-8").write(html)

db = json.loads(read("data", "combos.json"))
if os.path.exists(os.path.join(here, "data", "rankings.json")):
    db["rankings"] = json.loads(read("data", "rankings.json"))
data = json.dumps(db, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
marker = "<script>\nasync function loadData"
assert marker in html
open(os.path.join(here, "standalone.html"), "w", encoding="utf-8").write(html.replace(marker, "<script>window.HIVE_DATA=" + data + ";</script>\n" + marker, 1))
print("Built index.html and standalone.html")

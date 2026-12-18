#!/usr/bin/env python3
"""Rebuilds data/combos.json from a hive-scrape.json made by scrape.js.

    python3 import_scrape.py hive-scrape.json

Bee ids and the gifted-ability text are kept from the existing combos.json (matched by bee name).
New bees get new ids and an empty gifted-ability text for you to fill in."""
import hashlib, json, os, re, sys

here = os.path.dirname(os.path.abspath(__file__))
db_path = os.path.join(here, "data", "combos.json")
scrape = json.load(open(sys.argv[1] if len(sys.argv) > 1 else "hive-scrape.json", encoding="utf-8"))
G = scrape["globals"]
old = json.load(open(db_path, encoding="utf-8")) if os.path.exists(db_path) else {"bees": {}}
ids = {b["name"]: int(k) for k, b in old["bees"].items()}
RARITY = {"Common": "common", "Rare": "rare", "Epic": "epic", "Legendary": "legendary", "Mythic": "mythic", "Event": "event"}
COLOUR = {"243,73,45": "red", "59,142,209": "blue"}

bees = {}
for name, b in G["BEES"].items():
    k = ids.setdefault(name, max(ids.values(), default=0) + 1)
    keep = old["bees"].get(str(k), {})
    bees[str(k)] = {"name": name, "rarity": RARITY.get(b["rarity"], b["rarity"].lower()), "colour": COLOUR.get(b["fc"], "colourless"),
                    "image": b["url"], "gift": keep.get("gift", "")}

def slot_up(c, r):                       # the site's own geometry: even columns sit half a hex higher
    return 2 * r + 1 if c % 2 == 0 else 2 * r

combos = []
for c in G["COMBOS"]:
    cells = {(21 - slot_up(s["c"], s["r"]), s["c"]): s for s in c["slots"]}      # (half-row from the top, column)
    assert len(cells) == len(c["slots"]), f"{c['id']}: two bees on one slot"
    r0 = min(r for r, _ in cells)
    c0 = min(col for _, col in cells)
    order = sorted(cells)                # row-major
    matrix = [[0] * (max(col for _, col in cells) - c0 + 1) for _ in range(max(r for r, _ in cells) - r0 + 1)]
    for (r, col), s in cells.items():
        matrix[r - r0][col - c0] = int(ids[s["bee"]])
    combos.append({
        "id": c["id"],
        "name": c["name"].strip('"'),
        "effects": [e.strip() for e in c["effect"].split("\n") if e.strip()],
        "matrix": matrix,
        "gifted": [int(bool(cells[k]["gifted"])) for k in order],
        "mutation": c.get("mutation"),
        "color": c.get("color"),
        "reward": c.get("reward"),
    })

db = {"version": "", "source": scrape.get("url", ""), "scrapedAt": scrape.get("scrapedAt", ""),
      "format": {"matrix": "matrix[row][col]; 0 = empty, other numbers are bee ids; cells touch at (row±2,col) and (row±1,col±1)",
                 "gifted": "per hex in row-major order, 1 = that bee must be gifted",
                 "mutation": "null, or the mutation every bee in the combo must have"},
      "bees": bees, "combos": combos}
db["version"] = hashlib.sha1(json.dumps([db["bees"], db["combos"]], sort_keys=True).encode()).hexdigest()[:12]
json.dump(db, open(db_path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"Wrote {db_path}: {len(combos)} combos, {len(bees)} bees, version {db['version']}")

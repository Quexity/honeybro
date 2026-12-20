#!/usr/bin/env python3
"""Turns data/rankings.csv (edit it in Excel or Google Sheets) into data/rankings.json.

    python3 import_rankings.py            # then: python3 build.py

In the red / blue / white columns, 1 = best. Leave a cell empty to leave that combo unranked.
Combos that aren't in the spreadsheet at all (e.g. newly added ones) are simply unranked."""
import csv, json, os, sys

here = os.path.dirname(os.path.abspath(__file__))
rows = list(csv.DictReader(open(os.path.join(here, "data", "rankings.csv"), encoding="utf-8-sig")))
known = {c["id"] for c in json.load(open(os.path.join(here, "data", "combos.json"), encoding="utf-8"))["combos"]}
out, problems = {}, []
for col in ("red", "blue", "white"):
    ranked = []
    for r in rows:
        cell = (r.get(col) or "").strip()
        if not cell:
            continue
        try:
            ranked.append((int(float(cell)), r["id"]))
        except ValueError:
            problems.append(f"{col}: '{cell}' for {r['id']} isn't a number")
    ranks = [n for n, _ in ranked]
    for n in sorted({n for n in ranks if ranks.count(n) > 1}):
        problems.append(f"{col}: rank {n} is used more than once ({', '.join(i for m, i in ranked if m == n)})")
    out[col] = [i for _, i in sorted(ranked)]
    problems += [f"{col}: {i} isn't in combos.json" for i in out[col] if i not in known]
if problems:
    sys.exit("Fix these first:\n  " + "\n  ".join(problems))
json.dump(out, open(os.path.join(here, "data", "rankings.json"), "w", encoding="utf-8"), indent=1)
print("Wrote data/rankings.json:", {k: len(v) for k, v in out.items()}, "| combos not in the sheet:", len(known - {r["id"] for r in rows}))

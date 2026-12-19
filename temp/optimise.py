#!/usr/bin/env python3
"""Hive combo optimiser.

The website (index.html) only handles the interface. This file does the
arranging. Two ways to use it:

  python3 optimise.py serve                 # serves the website AND the optimiser; opens http://localhost:8765
  python3 optimise.py request.json          # one-off: reads the file the website downloads
                                            #   -> writes result.json, load that in the website

Options:  --steps N   search steps per worker (default 20000, 4500 for reorder)
          --jobs N    parallel workers (default: all CPU cores)
          -o FILE     result file (default hive-result.json)
          --port N    port for `serve` (default 8765)

Same request + same --steps/--jobs always gives the same result.
Needs Python 3.10+. No other packages.
"""
import argparse
import json
import mimetypes
import os
import random
import sys
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from multiprocessing import Pool, cpu_count

HERE = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(HERE, "data", "combos.json")
BASE = 0.05          # value of any combo you didn't prioritise
DECAY = 0.7          # each step down your priority list is worth 70% of the one above
NEIGHBOURS = [(-2, 0), (2, 0), (-1, 1), (1, 1), (-1, -1), (1, -1)]


class UserError(Exception):
    pass


# ---------------------------------------------------------------- geometry
def off(c):
    return (c + 1) % 2


def slot(r, c):
    d = r - off(c)
    if d % 2 or not 0 <= c < 5:
        return -1
    level = d // 2
    return level * 5 + c if 0 <= level < 10 else -1


def pos(n):
    return 2 * (n // 5) + off(n % 5), n % 5


ORDER = sorted(range(50), key=lambda n: (-pos(n)[0], n))   # bottom-up fill order


# ---------------------------------------------------------------- database
class Model:
    def __init__(self, db):
        self.version = db.get("version", "")
        self.bees = {int(k): v for k, v in db["bees"].items()}
        self.combos = db["combos"]
        self.events = {k for k, b in self.bees.items() if b.get("rarity") == "event"}
        self.shapes = []
        for c in self.combos:
            cells = [(i, j, k) for i, row in enumerate(c["matrix"]) for j, k in enumerate(row) if k]
            i0, j0, _ = cells[0]
            self.shapes.append([(i - i0, j - j0, k) for i, j, k in cells])
        self.P = []     # every legal placement of every combo
        for i, shape in enumerate(self.shapes):
            for n in range(50):
                r, c = pos(n)
                m = tuple(slot(r + dr, c + dc) for dr, dc, _ in shape)
                if all(x >= 0 for x in m):
                    k = tuple(s[2] for s in shape)
                    self.P.append(Place(self, i, m, k))


class Place:
    __slots__ = ("i", "m", "k", "mask", "evmask", "count")

    def __init__(self, model, i, m, k):
        self.i, self.m, self.k = i, m, k
        self.mask = sum(1 << x for x in m)
        self.evmask = sum(1 << x for x in set(k) if x in model.events)
        self.count = {}
        for x in k:
            self.count[x] = self.count.get(x, 0) + 1


def priority_order(req):
    """The user's priority list. Gifted abilities only count when not reordering."""
    wish = req.get("priorities") or []
    gifted_on = req["mode"] != "reorder" and any(isinstance(t, str) for t in wish)
    order = [t for t in wish if gifted_on or not isinstance(t, str)]
    return order


def mark(hive, need):
    left = dict(need)
    auto = []
    for k in hive:
        if not k:
            auto.append(0)
        elif left.get(k, 0) > 0:
            left[k] -= 1
            auto.append(0)
        else:
            auto.append(1)
    return auto


# ---------------------------------------------------------------- fill / build
def run_fill(M, req, seed, steps):
    rnd = random.Random(seed)
    build_mode = req["mode"] == "build"
    A = req["slots"]
    H = req["hive"]
    F = req["auto"]
    own = set(req.get("ownedEvents") or [])
    bl = {int(k): v for k, v in (req.get("buildList") or {}).items()}
    if build_mode:
        need = {k: v[0] for k, v in bl.items() if v[0]}
    else:
        need = {}
        for n in range(50):
            if H[n] and not F[n]:
                need[H[n]] = need.get(H[n], 0) + 1
    slots = sum(1 for a in A if a)
    wanted = sum(need.values())
    if wanted > slots:
        raise UserError(f"You need {wanted} bees but only have {slots} slots.")

    wish = priority_order(req)
    val = [BASE] * len(M.combos)
    g = {}
    for r, t in enumerate(wish):
        if isinstance(t, str):
            g[int(t[1:])] = DECAY ** r
        else:
            val[t] = BASE + DECAY ** r
    soft = bool(g) and not build_mode
    events = M.events

    by = [[] for _ in M.combos]
    allow_mut = bool(req.get('includeMutation'))
    for p in M.P:
        if not all(A[m] for m in p.m) or (M.combos[p.i].get('mutation') and not allow_mut):
            continue
        if any(k in events and not ((k in own or k in need or (build_mode and k in bl)) and p.k.index(k) == j)
               for j, k in enumerate(p.k)):
            continue
        edge, nbmask = 0, 0
        for m in p.m:
            r, c = pos(m)
            for dr, dc in NEIGHBOURS:
                n = slot(r + dr, c + dc)
                if n < 0 or not A[n]:
                    edge += 1
                elif not (p.mask >> n) & 1:
                    nbmask |= 1 << n
        by[p.i].append((p, edge, nbmask))
    ids2 = [i for i in range(len(M.combos)) if by[i]]
    base = [val[i] / len(M.shapes[i]) ** 0.7 for i in ids2]
    need_items = list(need.items())

    def plan(have, free):                       # gifted abilities, "soft" fill
        extra, items = 0.0, []
        for k, v in g.items():
            if have.get(k):
                extra += v
        for k in set(need) | set(g):
            if k in events and k not in own and k not in need:
                continue
            want = max(0, need.get(k, 0) - have.get(k, 0))
            if k in g and not have.get(k):
                items.append((g[k], k))
                want = max(0, want - 1)
            items.extend((0.002, k) for _ in range(want))
        items.sort(key=lambda a: -a[0])
        chosen = items[:max(0, free)]
        return extra + sum(a[0] for a in chosen), [a[1] for a in chosen]

    def plan_build(have, free):                 # auto build list: required / preferred
        extra, items, hard = 0.0, [], 0
        for k, nd in need.items():
            hard += max(0, nd - have.get(k, 0))
        for k, (R, Pp) in bl.items():
            present = max(have.get(k, 0), R)
            ab = k in g
            if ab:
                if present:
                    extra += g[k]
                else:
                    items.append((g[k], k))
            items.extend((1e-4, k) for _ in range(max(0, Pp - present - (1 if ab and not present else 0))))
        items.sort(key=lambda a: -a[0])
        chosen = items[:max(0, free - hard)]
        return extra + sum(a[0] for a in chosen), [a[1] for a in chosen]

    def build(keep):
        used, have_ev, n, v = 0, 0, 0, 0.0
        have, lst, done = {}, [], set()

        def put(p):
            nonlocal used, have_ev, n, v
            lst.append(p)
            done.add(p.i)
            v += val[p.i]
            n += len(p.m)
            used |= p.mask
            have_ev |= p.evmask
            for k, c in p.count.items():
                have[k] = have.get(k, 0) + c

        for p in keep:
            put(p)
        seq = sorted(((base[x] * (0.4 + rnd.random()), i) for x, i in enumerate(ids2)), reverse=True)
        for _, i in seq:
            if i in done or n > slots - 2:
                continue
            best, top = None, -1.0
            for p, edge, nbmask in by[i]:
                if p.mask & used or p.evmask & have_ev:
                    continue
                if not soft:
                    miss = 0
                    for k, nd in need_items:
                        miss += max(0, nd - have.get(k, 0) - p.count.get(k, 0))
                    if miss > slots - n - len(p.m):
                        continue
                t = edge + rnd.random() * 3 + (nbmask & used).bit_count()
                if t > top:
                    top, best = t, p
            if best:
                put(best)
        if soft:
            v += plan(have, slots - n)[0]
        elif build_mode:
            v += plan_build(have, slots - n)[0]
        return v, lst, have

    cur = build([])
    best = cur
    stale = 0
    for _ in range(steps):
        keep = list(cur[1])
        for _ in range(1 + int(rnd.random() * 4)):
            if keep:
                keep.pop(int(rnd.random() * len(keep)))
        s = build(keep)
        if s[0] >= cur[0]:
            stale = 0 if s[0] > cur[0] else stale + 1
            cur = s
        else:
            stale += 1
        if s[0] > best[0]:
            best = s
        if stale > 2000:
            cur = build([])
            stale = 0
    return best[0], finish_fill(M, req, best, need, soft, build_mode, plan, plan_build, bl)


def finish_fill(M, req, best, need, soft, build_mode, plan, plan_build, bl):
    A = req["slots"]
    _, lst, have = best
    H = [0] * 50
    for p in lst:
        for m, k in zip(p.m, p.k):
            H[m] = k
    free = [n for n in ORDER if A[n] and not H[n]]
    dropped = []
    if soft:
        pl = plan(have, len(free))[1]
        for k in pl:
            H[free.pop(0)] = k
        got = dict(have)
        for k in pl:
            got[k] = got.get(k, 0) + 1
        for k, nd in need.items():
            dropped += [M.bees[k]["name"]] * max(0, nd - got.get(k, 0))
    elif build_mode:
        pl = plan_build(have, len(free))[1]
        for k, nd in need.items():
            for _ in range(max(0, nd - have.get(k, 0))):
                H[free.pop(0)] = k
        for k in pl:
            H[free.pop(0)] = k
    else:
        for k, nd in need.items():
            for _ in range(max(0, nd - have.get(k, 0))):
                if free:
                    H[free.pop(0)] = k
                else:
                    dropped.append(M.bees[k]["name"])
    got_ids = {p.i for p in lst}
    lost = [M.combos[t]["name"] for t in (req.get("priorities") or []) if not isinstance(t, str) and t not in got_ids]
    status = f"Placed {len(lst)} combos, {len(free)} slots free."
    if lost:
        status += " Couldn't fit: " + ", ".join(lost) + "."
    if dropped:
        status += " Left out to make room for combos: " + ", ".join(dropped) + "."
    if build_mode:
        tot = {}
        for k in H:
            if k:
                tot[k] = tot.get(k, 0) + 1
        add, miss = [], []
        for k, (R, Pp) in bl.items():
            t = tot.get(k, 0)
            if t > R:
                add.append(f"{t - R}× {M.bees[k]['name']}")
            if Pp > t:
                miss.append(f"{Pp - t}× {M.bees[k]['name']}")
        if add:
            status += " Extra preferred bees added: " + ", ".join(add) + "."
        if miss:
            status += " Preferred but no room: " + ", ".join(miss) + "."
    return {"hive": H, "auto": mark(H, need), "picked": [{"combo": p.i, "cells": list(p.m)} for p in lst],
            "status": status, "combos": len(lst)}


# ---------------------------------------------------------------- reorder
def run_reorder(M, req, seed, steps):
    rnd = random.Random(seed)
    A, H, F = req["slots"], req["hive"], req["auto"]
    fixed = req.get("active") or []
    locked = {c for f in fixed for c in f["cells"]}
    have = {f["combo"] for f in fixed}
    free = [n for n in ORDER if A[n] and n not in locked]
    pool = {}
    for n in free:
        if H[n]:
            pool[H[n]] = pool.get(H[n], 0) + 1
    unchanged = {"hive": H, "auto": F, "picked": fixed, "combos": 0}
    if not pool:
        unchanged["status"] = "Every placed bee is already in a combo." if locked else "Place your bees in the hive first."
        return 0.0, unchanged
    wish = priority_order(req)
    val = [BASE] * len(M.combos)
    for r, t in enumerate(wish):
        if not isinstance(t, str):
            val[t] = BASE + DECAY ** r
    lockmask = sum(1 << x for x in locked)
    allow_mut = bool(req.get('includeMutation'))
    usable = [p for p in M.P if p.i not in have and all(A[m] for m in p.m) and not p.mask & lockmask
              and (allow_mut or not M.combos[p.i].get('mutation'))
              and all(pool.get(k, 0) >= c for k, c in p.count.items())]

    def build(keep):
        left, used, lst, done, v = dict(pool), 0, [], set(), 0.0

        def add(p):
            nonlocal used, v
            if p.i in done or p.mask & used or any(left.get(k, 0) < c for k, c in p.count.items()):
                return
            lst.append(p)
            done.add(p.i)
            used |= p.mask
            for k, c in p.count.items():
                left[k] -= c
            v += val[p.i]

        for p in keep:
            add(p)
        ranked = sorted(((val[p.i] / len(p.m) ** 0.7 * (0.3 + rnd.random()), idx) for idx, p in enumerate(usable)),
                        reverse=True)
        for _, idx in ranked:
            add(usable[idx])
        return v, lst, left

    cur = build([])
    best = cur
    stale = 0
    for _ in range(steps if usable else 0):
        keep = list(cur[1])
        for _ in range(1 + int(rnd.random() * 3)):
            if keep:
                keep.pop(int(rnd.random() * len(keep)))
        s = build(keep)
        if s[0] >= cur[0]:
            stale = 0 if s[0] > cur[0] else stale + 1
            cur = s
        else:
            stale += 1
        if s[0] > best[0]:
            best = s
        if stale > 400:
            cur = build([])
            stale = 0
    v, lst, left = best
    if not lst:
        unchanged["status"] = "Couldn't make any new combos from your other bees."
        return 0.0, unchanged
    newH = list(H)
    old = list(H)
    for n in free:
        newH[n] = 0
    for p in lst:
        for m, k in zip(p.m, p.k):
            newH[m] = k
    left = dict(left)
    for n in free:
        k = old[n]
        if not newH[n] and left.get(k, 0) > 0:
            newH[n] = k
            left[k] -= 1
    for n in free:
        if not newH[n]:
            k = next((k for k, c in left.items() if c > 0), None)
            if k is None:
                break
            newH[n] = k
            left[k] -= 1
    yours = {}
    for n in range(50):
        if H[n] and not F[n]:
            yours[H[n]] = yours.get(H[n], 0) + 1
    picked = list(fixed) + [{"combo": p.i, "cells": list(p.m)} for p in lst]
    return v, {"hive": newH, "auto": mark(newH, yours), "picked": picked, "combos": len(lst),
               "status": f"Added {len(lst)} new combo{'s' if len(lst) != 1 else ''}."}


# ---------------------------------------------------------------- driver
_M = None


def _init(path):
    global _M
    _M = Model(json.load(open(path, encoding="utf-8")))


def _job(args):
    req, seed, steps = args
    try:
        fn = run_reorder if req["mode"] == "reorder" else run_fill
        return fn(_M, req, seed, steps)
    except UserError as e:
        return None, str(e)


def solve(req, steps=None, jobs=None, db_path=DB_PATH):
    db = json.load(open(db_path, encoding="utf-8"))
    if req.get("dataVersion") and db.get("version") and req["dataVersion"] != db["version"]:
        raise UserError("The website and optimiser are using different combos.json files. Use the same data/ folder for both.")
    if req.get("mode") not in ("fill", "build", "reorder"):
        raise UserError("Unknown mode.")
    if len(req.get("hive", [])) != 50 or len(req.get("slots", [])) != 50:
        raise UserError("Request is malformed.")
    req.setdefault("auto", [0] * 50)
    steps = steps or (4500 if req["mode"] == "reorder" else 20000)
    jobs = max(1, jobs or cpu_count())
    seed0 = int(req.get("seed", 1))
    work = [(req, seed0 + j, steps) for j in range(jobs)]
    if jobs == 1:
        _init(db_path)
        outs = [_job(w) for w in work]
    else:
        with Pool(jobs, initializer=_init, initargs=(db_path,)) as pool:
            outs = pool.map(_job, work)
    for score, res in outs:
        if score is None:
            raise UserError(res)
    score, res = max(outs, key=lambda o: o[0])      # first of equals wins, so it is repeatable
    res["version"] = db.get("version", "")
    res["workers"] = jobs
    return res


def serve(port, steps, jobs, open_browser=True):
    class Handler(BaseHTTPRequestHandler):
        def _send(self, code, obj):
            body = json.dumps(obj).encode()
            self.send_response(code)
            self.send_header("Content-Type", "application/json")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Access-Control-Allow-Headers", "Content-Type")
            self.send_header("Access-Control-Allow-Private-Network", "true")   # lets a hosted page reach localhost
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def do_OPTIONS(self):
            self._send(204, {})

        def do_GET(self):
            path = self.path.split("?")[0].lstrip("/") or "index.html"
            target = os.path.realpath(os.path.join(HERE, path))
            if target.startswith(HERE + os.sep) and os.path.isfile(target):      # serve the website too
                body = open(target, "rb").read()
                self.send_response(200)
                self.send_header("Content-Type", mimetypes.guess_type(target)[0] or "application/octet-stream")
                self.send_header("Content-Length", str(len(body)))
                self.send_header("Cache-Control", "no-store")
                self.end_headers()
                self.wfile.write(body)
            else:
                self._send(404, {"error": "not found"})

        def do_POST(self):
            try:
                req = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))))
                self._send(200, solve(req, steps, jobs))
            except UserError as e:
                self._send(400, {"error": str(e)})
            except Exception as e:                       # noqa: BLE001
                self._send(500, {"error": f"{type(e).__name__}: {e}"})

        def log_message(self, *a):
            pass

    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    print(f"Open http://localhost:{port}  (website and optimiser, Ctrl+C to stop)")
    if open_browser:
        webbrowser.open(f"http://localhost:{port}")
    server.serve_forever()


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("target", help="'serve' or a request.json file")
    ap.add_argument("-o", "--out", default="hive-result.json")
    ap.add_argument("--steps", type=int)
    ap.add_argument("--jobs", type=int)
    ap.add_argument("--port", type=int, default=8765)
    ap.add_argument("--no-browser", action="store_true", help="don't open the website automatically")
    a = ap.parse_args()
    if a.target == "serve":
        serve(a.port, a.steps, a.jobs, not a.no_browser)
        return
    try:
        res = solve(json.load(open(a.target, encoding="utf-8")), a.steps, a.jobs)
    except UserError as e:
        sys.exit(f"Error: {e}")
    json.dump(res, open(a.out, "w"))
    print(res["status"])
    print(f"Wrote {a.out}. Load it in the website with 'Load result'.")


if __name__ == "__main__":
    main()

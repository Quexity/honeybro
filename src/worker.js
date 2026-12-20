// Hive optimiser. Runs in a Web Worker (built into the page by build.py), so the page stays responsive.
// Input  {req, db, seed, steps}   req = what the page sends (mode, slots, hive, priorities, ...)
// Output {score, result} or {error}. Same request + same seed + same steps always gives the same answer.
const BASE = 0.05;     // value of any combo you didn't prioritise
const DECAY = 0.8;     // each step down the list is worth 80% of the one above
const NEI = [[-2, 0], [2, 0], [-1, 1], [1, 1], [-1, -1], [1, -1]];

class UserError extends Error {}

// ---------------------------------------------------------------- geometry
const off = c => (c + 1) % 2;
function slot(r, c) {
  const d = r - off(c);
  if (d % 2 !== 0 || c < 0 || c >= 5) return -1;
  const l = d / 2;
  return l >= 0 && l < 10 ? l * 5 + c : -1;
}
const pos = n => [2 * Math.floor(n / 5) + off(n % 5), n % 5];
const ORDER = [...Array(50).keys()].sort((a, b) => pos(b)[0] - pos(a)[0] || a - b);   // bottom-up fill order

function rng(seed) {   // mulberry32
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- database
let cache = null;
function model(db) {
  if (cache && cache.version === db.version && cache.rk === JSON.stringify(db.rankings)) return cache;
  const bees = {};
  for (const k in db.bees) bees[+k] = db.bees[k];
  const events = new Set(Object.keys(bees).filter(k => bees[k].rarity === 'event').map(Number));
  const shapes = db.combos.map(c => {
    const cells = [];
    c.matrix.forEach((row, i) => row.forEach((k, j) => k && cells.push([i, j, k])));
    const [i0, j0] = cells[0];
    return cells.map(([i, j, k]) => [i - i0, j - j0, k]);
  });
  const P = [];
  shapes.forEach((shape, i) => {
    for (let n = 0; n < 50; n++) {
      const [r, c] = pos(n), m = shape.map(([dr, dc]) => slot(r + dr, c + dc));
      if (!m.every(x => x >= 0)) continue;
      const k = shape.map(s => s[2]), count = {};
      k.forEach(x => count[x] = (count[x] || 0) + 1);
      P.push({ i, m, k, count, evk: [...new Set(k.filter(x => events.has(x)))] });
    }
  });
  return cache = { version: db.version, rk: JSON.stringify(db.rankings), rankings: db.rankings, bees, events, combos: db.combos, shapes, P };
}

function priorityOrder(M, req) {   // your priorities first, then the colour's ranking (db.rankings), then nothing
  const wish = req.priorities || [];
  const gifted = req.mode !== 'reorder' && wish.some(t => typeof t === 'string');
  const mine = wish.filter(t => gifted || typeof t !== 'string');
  const idx = {};
  M.combos.forEach((c, i) => idx[c.id] = i);
  const ranked = ((M.rankings || {})[req.colour] || []).map(id => idx[id]).filter(i => i !== undefined && !mine.includes(i));
  return [...mine, ...ranked];
}

function mark(hive, need) {      // 0 = a bee you placed, 1 = one the optimiser chose
  const left = { ...need };
  return hive.map(k => {
    if (!k) return 0;
    if ((left[k] || 0) > 0) { left[k]--; return 0; }
    return 1;
  });
}

// ---------------------------------------------------------------- fill / build
function runFill(M, req, seed, steps) {
  const rnd = rng(seed), buildMode = req.mode === 'build';
  const A = req.slots, H = req.hive, F = req.auto;
  const own = new Set(req.ownedEvents || []);
  const bl = {};
  for (const k in (req.buildList || {})) bl[+k] = req.buildList[k];
  const need = {};
  if (buildMode) { for (const k in bl) if (bl[k][0]) need[k] = bl[k][0]; }
  else H.forEach((k, n) => { if (k && !F[n]) need[k] = (need[k] || 0) + 1; });
  const slots = A.filter(Boolean).length, wanted = Object.values(need).reduce((a, b) => a + b, 0);
  if (wanted > slots) throw new UserError(`You need ${wanted} bees but only have ${slots} slots.`);

  const val = M.combos.map(() => BASE), g = {};
  priorityOrder(M, req).forEach((t, r) => {
    if (typeof t === 'string') g[+t.slice(1)] = DECAY ** r;
    else val[t] = BASE + DECAY ** r;
  });
  const soft = Object.keys(g).length > 0 && !buildMode, allowMut = !!req.includeMutation;
  const isNeeded = k => own.has(k) || need[k] || (buildMode && bl[k]);

  const by = M.combos.map(() => []);
  for (const p of M.P) {
    if (!p.m.every(m => A[m]) || (M.combos[p.i].mutation && !allowMut)) continue;
    if (p.k.some((k, j) => M.events.has(k) && !(isNeeded(k) && p.k.indexOf(k) === j))) continue;
    let edge = 0;
    const nb = new Set();
    for (const m of p.m) {
      const [r, c] = pos(m);
      for (const [dr, dc] of NEI) {
        const n = slot(r + dr, c + dc);
        if (n < 0 || !A[n]) edge++;
        else if (!p.m.includes(n)) nb.add(n);
      }
    }
    by[p.i].push({ p, edge, nb: [...nb] });
  }
  const ids = M.combos.map((c, i) => i).filter(i => by[i].length);
  const base = ids.map(i => val[i] / M.shapes[i].length ** 0.7);

  const plan = (have, free) => {                      // gifted abilities, soft requirements
    let extra = 0;
    const items = [];
    for (const k in g) if (have[k]) extra += g[k];
    for (const k of new Set([...Object.keys(need), ...Object.keys(g)])) {
      if (M.events.has(+k) && !own.has(+k) && !need[k]) continue;
      let want = Math.max(0, (need[k] || 0) - (have[k] || 0));
      if (g[k] !== undefined && !have[k]) { items.push([g[k], +k]); want = Math.max(0, want - 1); }
      for (let x = 0; x < want; x++) items.push([0.002, +k]);
    }
    items.sort((a, b) => b[0] - a[0]);
    const chosen = items.slice(0, Math.max(0, free));
    return { extra: extra + chosen.reduce((s, a) => s + a[0], 0), list: chosen.map(a => a[1]) };
  };
  const planBuild = (have, free) => {                 // auto build list: required / preferred
    let extra = 0, hard = 0;
    const items = [];
    for (const k in need) hard += Math.max(0, need[k] - (have[k] || 0));
    for (const k in bl) {
      const [R, Pp] = bl[k], present = Math.max(have[k] || 0, R), ab = g[k] !== undefined;
      if (ab) { if (present) extra += g[k]; else items.push([g[k], +k]); }
      for (let x = Math.max(0, Pp - present - (ab && !present ? 1 : 0)); x > 0; x--) items.push([1e-4, +k]);
    }
    items.sort((a, b) => b[0] - a[0]);
    const chosen = items.slice(0, Math.max(0, free - hard));
    return { extra: extra + chosen.reduce((s, a) => s + a[0], 0), list: chosen.map(a => a[1]) };
  };

  const needItems = Object.entries(need).map(([k, v]) => [+k, v]);
  const build = keep => {
    const used = new Uint8Array(50), haveEv = {}, have = {}, list = [], done = new Set();
    let n = 0, v = 0;
    const put = p => {
      list.push(p); done.add(p.i); v += val[p.i]; n += p.m.length;
      p.m.forEach(m => used[m] = 1);
      p.evk.forEach(k => haveEv[k] = 1);
      for (const k in p.count) have[k] = (have[k] || 0) + p.count[k];
    };
    keep.forEach(put);
    const seq = ids.map((i, x) => [base[x] * (0.4 + rnd()), i]).sort((a, b) => b[0] - a[0] || b[1] - a[1]);
    for (const [, i] of seq) {
      if (done.has(i) || n > slots - 2) continue;
      let best = null, top = -1;
      for (const { p, edge, nb } of by[i]) {
        if (p.m.some(m => used[m]) || p.evk.some(k => haveEv[k])) continue;
        if (!soft) {
          let miss = 0;
          for (const [k, nd] of needItems) miss += Math.max(0, nd - (have[k] || 0) - (p.count[k] || 0));
          if (miss > slots - n - p.m.length) continue;
        }
        let t = edge + rnd() * 3;
        for (const m of nb) t += used[m];
        if (t > top) { top = t; best = p; }
      }
      if (best) put(best);
    }
    if (soft) v += plan(have, slots - n).extra;
    else if (buildMode) v += planBuild(have, slots - n).extra;
    return { v, list, have };
  };

  let cur = build([]), best = cur, stale = 0;
  for (let t = 0; t < steps; t++) {
    const keep = cur.list.slice();
    for (let x = 1 + Math.floor(rnd() * 4); x && keep.length; x--) keep.splice(Math.floor(rnd() * keep.length), 1);
    const s = build(keep);
    if (s.v >= cur.v) { stale = s.v > cur.v ? 0 : stale + 1; cur = s; } else stale++;
    if (s.v > best.v) best = s;
    if (stale > 2000) { cur = build([]); stale = 0; }
  }

  // lay the best result out in the hive
  const out = Array(50).fill(0);
  best.list.forEach(p => p.m.forEach((m, j) => out[m] = p.k[j]));
  const free = ORDER.filter(n => A[n] && !out[n]), dropped = [];
  if (soft) {
    const pl = plan(best.have, free.length).list, got = { ...best.have };
    pl.forEach(k => { out[free.shift()] = k; got[k] = (got[k] || 0) + 1; });
    for (const k in need) for (let x = Math.max(0, need[k] - (got[k] || 0)); x > 0; x--) dropped.push(M.bees[k].name);
  } else if (buildMode) {
    const pl = planBuild(best.have, free.length).list;
    for (const k in need) for (let x = Math.max(0, need[k] - (best.have[k] || 0)); x > 0; x--) out[free.shift()] = +k;
    pl.forEach(k => out[free.shift()] = k);
  } else {
    for (const k in need) for (let x = Math.max(0, need[k] - (best.have[k] || 0)); x > 0; x--) {
      if (free.length) out[free.shift()] = +k; else dropped.push(M.bees[k].name);
    }
  }
  const got = new Set(best.list.map(p => p.i));
  const lost = (req.priorities || []).filter(t => typeof t !== 'string' && !got.has(t)).map(t => M.combos[t].name);
  let status = `Placed ${best.list.length} combos, ${free.length} slots free.`;
  if (lost.length) status += ` Couldn't fit: ${lost.join(', ')}.`;
  if (dropped.length) status += ` Left out to make room for combos: ${dropped.join(', ')}.`;
  if (buildMode) {
    const tot = {};
    out.forEach(k => k && (tot[k] = (tot[k] || 0) + 1));
    const add = [], miss = [];
    for (const k in bl) {
      const [R, Pp] = bl[k], t = tot[k] || 0;
      if (t > R) add.push(`${t - R}× ${M.bees[k].name}`);
      if (Pp > t) miss.push(`${Pp - t}× ${M.bees[k].name}`);
    }
    if (add.length) status += ` Extra preferred bees added: ${add.join(', ')}.`;
    if (miss.length) status += ` Preferred but no room: ${miss.join(', ')}.`;
  }
  return { score: best.v, result: { hive: out, auto: mark(out, need), picked: best.list.map(p => ({ combo: p.i, cells: p.m })), status, combos: best.list.length } };
}

// ---------------------------------------------------------------- reorder
function runReorder(M, req, seed, steps) {
  const rnd = rng(seed), A = req.slots, H = req.hive, F = req.auto;
  const fixed = req.active || [], locked = new Set(fixed.flatMap(f => f.cells)), have = new Set(fixed.map(f => f.combo));
  const free = ORDER.filter(n => A[n] && !locked.has(n)), pool = {};
  free.forEach(n => { if (H[n]) pool[H[n]] = (pool[H[n]] || 0) + 1; });
  const unchanged = status => ({ score: 0, result: { hive: H, auto: F, picked: fixed, combos: 0, status } });
  if (!Object.keys(pool).length) return unchanged(locked.size ? 'Every placed bee is already in a combo.' : 'Place your bees in the hive first.');

  const val = M.combos.map(() => BASE);
  priorityOrder(M, req).forEach((t, r) => { if (typeof t !== 'string') val[t] = BASE + DECAY ** r; });
  const allowMut = !!req.includeMutation;
  const usable = M.P.filter(p => !have.has(p.i) && p.m.every(m => A[m] && !locked.has(m)) && (allowMut || !M.combos[p.i].mutation) &&
    Object.entries(p.count).every(([k, c]) => (pool[k] || 0) >= c));

  const build = keep => {
    const left = { ...pool }, used = new Uint8Array(50), list = [], done = new Set();
    let v = 0;
    const add = p => {
      if (done.has(p.i) || p.m.some(m => used[m]) || Object.entries(p.count).some(([k, c]) => (left[k] || 0) < c)) return;
      list.push(p); done.add(p.i); v += val[p.i];
      p.m.forEach(m => used[m] = 1);
      for (const k in p.count) left[k] -= p.count[k];
    };
    keep.forEach(add);
    usable.map((p, idx) => [val[p.i] / p.m.length ** 0.7 * (0.3 + rnd()), idx]).sort((a, b) => b[0] - a[0] || b[1] - a[1]).forEach(([, idx]) => add(usable[idx]));
    return { v, list, left };
  };

  let cur = build([]), best = cur, stale = 0;
  for (let t = 0; usable.length && t < steps; t++) {
    const keep = cur.list.slice();
    for (let x = 1 + Math.floor(rnd() * 3); x && keep.length; x--) keep.splice(Math.floor(rnd() * keep.length), 1);
    const s = build(keep);
    if (s.v >= cur.v) { stale = s.v > cur.v ? 0 : stale + 1; cur = s; } else stale++;
    if (s.v > best.v) best = s;
    if (stale > 400) { cur = build([]); stale = 0; }
  }
  if (!best.list.length) return unchanged("Couldn't make any new combos from your other bees.");

  const out = [...H], left = { ...best.left };
  free.forEach(n => out[n] = 0);
  best.list.forEach(p => p.m.forEach((m, j) => out[m] = p.k[j]));
  for (const n of free) { const k = H[n]; if (!out[n] && (left[k] || 0) > 0) { out[n] = k; left[k]--; } }
  for (const n of free) {
    if (out[n]) continue;
    const k = Object.keys(left).find(k => left[k] > 0);
    if (k === undefined) break;
    out[n] = +k; left[k]--;
  }
  const yours = {};
  H.forEach((k, n) => { if (k && !F[n]) yours[k] = (yours[k] || 0) + 1; });
  const added = best.list.length;
  return { score: best.v, result: { hive: out, auto: mark(out, yours), combos: added,
    picked: [...fixed, ...best.list.map(p => ({ combo: p.i, cells: p.m }))],
    status: `Added ${added} new combo${added !== 1 ? 's' : ''}.` } };
}

// ---------------------------------------------------------------- entry point
function solveJob({ req, db, seed, steps }) {
  try {
    if (!['fill', 'build', 'reorder'].includes(req.mode)) throw new UserError('Unknown mode.');
    return (req.mode === 'reorder' ? runReorder : runFill)(model(db), req, seed, steps);
  } catch (e) {
    return { error: e.message, user: e instanceof UserError };
  }
}
if (typeof self !== 'undefined' && typeof self.postMessage === 'function' && typeof window === 'undefined') self.onmessage = e => self.postMessage(solveJob(e.data));
if (typeof module !== 'undefined') module.exports = { solveJob };

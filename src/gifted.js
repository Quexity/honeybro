// Relative planning preferences. Astra's ability and reference ranks remain independent.
const roundPoints = (v) => Math.round(v * 10) / 10
const capacityGifts = { Buoyant: null, Bumble: null, Bucko: 'Blue', Riley: 'Red', Exhausted: 'White' }
function giftBase(s, b) {
  const row = DATA.giftRatings[b]
  const v = color(s) === 'Mixed' ? sum(Object.values(row)) / 3 : row[color(s)]
  return Object.hasOwn(capacityGifts, b) && !capacityApplies(s, capacityGifts[b]) ? 0 : roundPoints(v)
}
function giftPoints(s, b) {
  return roundPoints((giftBase(s, b) * s.giftWeight) / 100)
}
// This is a search preference only. Never add it to evaluate() or the
// displayed gift/recipe ratings. Scale a long list to keep its total small.
function preferredGifts(s) {
  return s.preferredGifts || []
}
function preferenceScale(s) {
  return Math.min(1, 2 / Math.max(1, preferredGifts(s).length))
}
function giftSearchValue(s, b) {
  return giftPoints(s, b) + (preferredGifts(s).includes(b) ? 3 * preferenceScale(s) : 0)
}
function giftSearchOrder(s) {
  if (!preferredGifts(s).length) return giftOrder(s)
  const values = Object.fromEntries(names.map((b) => [b, giftSearchValue(s, b)]))
  return names.slice().sort((a, b) => values[b] - values[a] || a.localeCompare(b))
}
function preferredMatches(s, d) {
  const combos = new Map()
  for (const h of d.selected) {
    if (h.value <= 0) continue
    for (const i of h.cells) {
      const x = s.cells[i]
      if (x.g === true && !combos.has(x.b)) combos.set(x.b, h.id)
    }
  }
  return combos
}
function giftBias(s, result) {
  const fav = preferredGifts(s)
  if (!fav.length) return 0
  const combos = preferredMatches(s, result.d)
  let value = 0
  for (const b of fav) if (result.gs.includes(b)) value += combos.has(b) ? 4 : 3
  return roundPoints(value * preferenceScale(s))
}
function giftOrder(s) {
  return names.slice().sort((x, y) => giftBase(s, y) - giftBase(s, x) || x.localeCompare(y))
}
function countsAsGift(s, x) {
  return x.g === true
}
function canPlanGift(s, b, pool) {
  return s.mode !== 'Reorder' && (!events.includes(b) || !pool.some((x) => x.b === b))
}
// Screening potential, before geometry and displacement costs. Actual plans always
// score from placed instances alone, so two recipes cannot earn the same gift.
function giftOpportunity(s, c, covered = new Set(gifted(s)), pool = occupied(s)) {
  const giftBees =
    !s.giftWeight || s.mode === 'Reorder'
      ? []
      : Object.keys(c.needs).filter(
          (b) =>
            !covered.has(b) &&
            giftPoints(s, b) > 0 &&
            speciesCapacity(b) >= c.needs[b] &&
            (canPlanGift(s, b, pool) ||
              pool.some(
                (x) => x.b === b && countsAsGift(s, x) && trait(x, { bee: b, gifted: true }, c, true),
              )),
        )
  return { giftBees, giftGain: roundPoints(sum(giftBees.map((b) => giftPoints(s, b)))) }
}
function giftSwaps(s, fixed, accept, limit = Infinity) {
  if (s.mode === 'Reorder' || !(s.giftWeight || preferredGifts(s).length)) return
  const covered = new Set(gifted(s)),
    pool = occupied(s),
    n = counts(s)
  const open = all.filter((i) => !s.closed.includes(i) && !fixed.has(i) && !s.cells[i]?.keep)
  let tried = 0
  for (const b of giftSearchOrder(s)) {
    if (covered.has(b) || !giftSearchValue(s, b)) continue
    if (!canPlanGift(s, b, pool)) continue
    if (++tried > limit) break
    let id = 'gift-' + b
    while (pool.some((x) => x.id === id)) id += 'a'
    const bee = { b, id, g: true, planG: true, auto: true, m: '', level: null }
    for (const i of open) {
      const out = s.cells[i]
      if (out?.b !== b && (n[b] || 0) >= speciesCapacity(b)) continue
      const cells = s.cells.slice()
      cells[i] = bee
      accept({ ...s, cells }, { i, b })
    }
  }
}

function giftTargets(t) {
  return t.requiredGifts || []
}
function missingGifts(t) {
  return giftTargets(t).filter((b) => !t.cells.some((x) => x?.b === b && x.g === true))
}
// A protected bee stays as-is. A planned gift on an editable instance keeps
// its existing level, mutation, equipment and identity.
function planSelectedGifts(t, fixed) {
  if (t.mode === 'Reorder' || !(giftTargets(t).length || preferredGifts(t).length)) return t
  const cells = t.cells.slice()
  for (const b of [...missingGifts(t), ...preferredGifts(t)]) {
    if (cells.some((x) => x?.b === b && x.g === true)) continue
    const i = cells.findIndex((x, j) => x?.b === b && !fixed.has(j) && !x.keep)
    if (i >= 0) cells[i] = { ...cells[i], g: true, planG: true }
  }
  return { ...t, cells }
}
function giftConflict(t) {
  if (!giftTargets(t).length) return
  if (giftTargets(t).length > size(t)) return 'More required gifted species than open slots.'
  const missing = missingGifts(t)
  if (t.mode === 'Reorder' && missing.length)
    return 'Reorder cannot add gifted ' + missing.join(', ') + '. Confirm their traits or switch to Build.'
  const pinned = all.filter(
    (i) =>
      t.cells[i] &&
      (t.locked.includes(i) || t.cells[i].keep || (t.mode === 'Fill' && t.changes < 0 && !t.cells[i].auto)),
  )
  const conflict = missing.find((b) => events.includes(b) && pinned.some((i) => t.cells[i].b === b))
  if (conflict)
    return 'The existing ' + conflict + ' is protected. Gift it first or allow changes to that bee.'
  const uncovered = giftTargets(t).filter(
    (b) => !pinned.some((i) => t.cells[i].b === b && t.cells[i].g === true),
  )
  if (uncovered.length > size(t) - pinned.length - t.locked.filter((i) => !t.cells[i]).length)
    return 'No room for required gifts. Check fixed slots or allow replacements in Fill.'
}

// The constructor is shared by the worker and atomic pattern previews.
function required(s) {
  return Object.keys(s.prefs).filter((k) => s.prefs[k] === 'Require')
}
function speciesCapacity(b) {
  return events.includes(b) ? 1 : 50
}
function preflight(s) {
  const error = invalid(s)
  if (error) return error
  const problem = giftConflict(s) || producerError(s)
  if (problem) return problem
  for (const id of required(s)) {
    if (!places[id].some((p) => p.every((i) => !s.closed.includes(i))))
      return byId[id].name + ' cannot fit the slot mask.'
    if (!s.mut && byId[id].mutation) return 'Enable mutations for ' + byId[id].name
  }
}
function construct(s, groups, fixed, finish = true, planGear = true, planMutations = false) {
  s = planSelectedGifts(s, fixed)
  const reorder = s.mode === 'Reorder'
  const pool = occupied(s),
    cells = all.map(() => null),
    n = {},
    used = new Set(),
    need = []
  const covered = new Set()
  const add = (i, b) => {
    if (!b || used.has(b.id) || (n[b.b] || 0) >= speciesCapacity(b.b)) return false
    cells[i] = b
    used.add(b.id)
    if (countsAsGift(s, b)) covered.add(b.b)
    n[b.b] = (n[b.b] || 0) + 1
    return true
  }
  for (const i of fixed) if (s.cells[i] && !add(i, s.cells[i])) return
  for (const { id, p } of groups) {
    const c = byId[id]
    for (let k = 0; k < p.length; k++) {
      const i = p[k],
        slot = c.slots[k]
      if (fixed.has(i)) {
        if (!meetsRecipe(cells[i], slot, c)) return
      } else need.push({ i, c, slot })
    }
  }
  const make = (b, i, m = '') => {
    let id = 'auto-' + i
    while (pool.some((x) => x.id === id)) id += 'a'
    return { id, b, g: true, planG: true, m, planM: !!m, auto: true, level: null }
  }
  need.sort(
    (a, b) =>
      Number(!!b.c.mutation) * 2 +
      Number(b.slot.gifted) -
      Number(!!a.c.mutation) * 2 -
      Number(a.slot.gifted),
  )
  for (const { i, c, slot } of need) {
    const ok = (b) => b && !used.has(b.id) && meetsRecipe(b, slot, c)
    const requiredGift =
      giftTargets(s).includes(slot.bee) && !cells.some((x) => x?.b === slot.bee && x.g === true)
    const needsGift = Object.keys(s.producers).some(
      (k) => roles[k].includes('*' + slot.bee) || k === 'Inspire',
    )
    const preferGift = needsGift || (!covered.has(slot.bee) && giftSearchValue(s, slot.bee) > 0)
    let b = ok(s.cells[i]) ? s.cells[i] : pool.find(ok)
    if (requiredGift && b?.g !== true) b = pool.find((x) => ok(x) && x.g === true) || (reorder ? b : null)
    if (preferGift && !slot.gifted && b && !countsAsGift(s, b)) {
      b =
        pool.find((x) => ok(x) && countsAsGift(s, x)) ||
        (needsGift && canPlanGift(s, slot.bee, pool) ? null : b)
    }
    // In a fresh formation, also try upgrading an editable existing bee.
    // Never reroll a confirmed mutation, locked bee or incompatible item.
    if (!b && planMutations && c.mutation && !reorder) {
      for (const x of pool) {
        if (x.b !== slot.bee || used.has(x.id) || x.keep || (x.m && !x.planM)) continue
        const changed = { ...x, m: c.mutation, planM: true }
        if (ok(changed) && (!requiredGift || changed.g === true) && !equipError(changed)) {
          b = changed
          break
        }
      }
    }
    if (!b && !reorder) {
      if (events.includes(slot.bee) && pool.some((t) => t.b === slot.bee)) return
      b = make(slot.bee, i, c.mutation || '')
    }
    if (!add(i, b)) return
  }
  let free = all.filter((i) => !fixed.has(i) && !cells[i] && !s.closed.includes(i))
  const one = (name, g = false, strict = false) => {
    if (!free.length || (n[name] || 0) >= speciesCapacity(name)) return false
    const ok = (b) =>
      b && !used.has(b.id) && b.b === name && (strict ? b.g === true : !g || countsAsGift(s, b))
    let j = free.findIndex((i) => ok(s.cells[i])),
      b = j < 0 ? pool.find(ok) : s.cells[free[j]]
    if (j < 0) {
      j = free.findIndex((i) => !s.cells[i] || used.has(s.cells[i].id))
      if (j < 0) j = 0
    }
    if (!b && !reorder && (!events.includes(name) || !pool.some((t) => t.b === name)))
      b = make(name, free[j])
    if (!add(free[j], b)) return false
    free.splice(j, 1)
    return true
  }
  for (const b of pool)
    if (!used.has(b.id) && (reorder || b.keep)) {
      const j = Math.max(0, free.indexOf(s.cells.indexOf(b)))
      if (!free.length || !add(free[j], b)) return
      free.splice(j, 1)
    }
  // Reserve only missing gifts. Their abilities and equipment count toward
  // the remaining targets exactly like existing combo members.
  for (const name of giftTargets(s))
    if (!cells.some((x) => x?.b === name && x.g === true) && !one(name, true, true)) return
  if (Object.keys(s.producers).length && !addProducers(s, cells, n, pool, used, free, make, add, planGear))
    return
  if (!finish) return true
  if (s.mode === 'Fill' && s.changes >= 0)
    for (const b of pool)
      if (!used.has(b.id) && free.length) {
        const j = Math.max(0, free.indexOf(s.cells.indexOf(b)))
        if (add(free[j], b)) free.splice(j, 1)
      }
  if (!reorder && !s.empty) {
    if (s.giftWeight || preferredGifts(s).length)
      for (const b of giftSearchOrder(s)) {
        if (!free.length || !giftSearchValue(s, b)) break
        if (!covered.has(b)) one(b, true)
      }
    for (const b of pool) if (free.length && !used.has(b.id)) one(b.b)
    if (free.length) fillExtraProducers(s, cells, free, one)
    if (free.length) return
  }
  trimEquipment(s, cells, fixed)
  return { ...s, cells }
}
function changeCount(a, b) {
  const ids = new Set(occupied(b).map((x) => x.id))
  return occupied(a).filter((x) => !ids.has(x.id)).length
}
const comparePlans = (a, b) =>
  Math.round(10 * (b.score + (b.bias || 0))) - Math.round(10 * (a.score + (a.bias || 0))) ||
  compareStrength(a, b)
const compareStrength = (a, b) =>
  b.score - a.score ||
  b.preferred - a.preferred ||
  a.traits - b.traits ||
  a.replaced - b.replaced ||
  a.gearCount - b.gearCount ||
  a.moved - b.moved
// Only the best three distinct candidates ever enter the next refinement.
function retainPlan(list, item) {
  const i = list.findIndex((x) => x.key === item.key)
  if (i >= 0) {
    if (comparePlans(item, list[i]) >= 0) return
    list[i] = item
  } else list.push(item)
  list.sort(comparePlans)
  if (list.length > 3) list.pop()
}
// Preserve the normal search at full depth. A bounded second pass tries
// preferred producers, spare gifts and formations, never hard requirements.
// Compare every valid result from both passes and keep a raw-score alternative.
function solve(s, progress = () => {}, substitutions = false, onBest) {
  if (!preferredGifts(s).length) return solvePass(s, progress, substitutions, onBest)
  const picks = []
  let strongest
  function collect(item, result) {
    const state = { ...item.state, preferredGifts: s.preferredGifts, depth: s.depth }
    const candidate = { ...item, state, bias: giftBias(state, result) }
    if (!strongest || compareStrength(candidate, strongest) < 0) strongest = candidate
    const last = picks[0]
    // A different activation can change the score even with the same recipe IDs.
    candidate.key += ':' + candidate.score
    retainPlan(picks, candidate)
    if (!substitutions && last !== picks[0]) onBest?.(picks[0])
  }
  const report = (done, total) => progress(done, total, picks[0]?.score)
  const ordinary = solvePass({ ...s, preferredGifts: [] }, report, substitutions, null, collect)
  if (s.mode !== 'Reorder') {
    progress(0, 0, picks[0]?.score)
    solvePass({ ...s, depth: Math.min(12, s.depth) }, () => {}, substitutions, null, collect)
  }
  if (!picks.length) return ordinary
  if (!picks.some((x) => x.score === strongest.score)) {
    picks.splice(2, 1, strongest)
  }
  return { candidates: picks }
}
function solvePass(s, progress, substitutions, onBest, collect) {
  let best
  const publish = (item, result) => {
    if (collect) return collect(item, result)
    if (!substitutions && (!best || comparePlans(item, best) < 0)) {
      best = item
      onBest?.(item)
    }
  }
  const reason = preflight(s)
  if (reason) return { reason }
  // Equipment expands the feasible set. Also sample the same search with
  // natural producers alone so early item choices can't hide a better plan.
  const compareGear =
    !substitutions &&
    s.mode !== 'Reorder' &&
    abilityGear.some((q) => !s.disabledGear.includes(q) && grants(s, q).some((k) => s.producers[k]))
  if (!compareGear) return searchPlans(s, progress, substitutions, true, publish)
  const gear = searchPlans(s, (done, total, best) => progress(done, total * 2, best), false, true, publish)
  const baseline = searchPlans(
    s,
    (done, total, best) =>
      progress(
        total + done,
        total * 2,
        best == null ? gear.candidates?.[0]?.score : Math.max(best, gear.candidates?.[0]?.score ?? best),
      ),
    false,
    false,
    publish,
  )
  if (!baseline.candidates) return gear
  if (!gear.candidates) return baseline
  const plans = [...gear.candidates, ...baseline.candidates].sort(comparePlans)
  return { candidates: plans.filter((x, i) => plans.findIndex((y) => x.key === y.key) === i).slice(0, 3) }
}
function searchPlans(s, progress, substitutions, planGear, publish) {
  const original = s
  const reorder = s.mode === 'Reorder',
    old = detect(s)
  const fixed = new Set(s.locked)
  if (s.mode === 'Fill' && s.changes < 0)
    for (const i of all) if (s.cells[i] && !s.cells[i].auto) fixed.add(i)
  // Re-evaluate provisional equipment on rebuild. A confirmed or protected
  // item stays attached to its original instance for as long as it is retained.
  if (!reorder && !substitutions)
    s = { ...s, cells: s.cells.map((x, i) => (x?.planQ && !fixed.has(i) && !x.keep ? unequip(x) : x)) }
  const fitsBudget = slotBudget(s)
  const place = (groups, finish = true) =>
    fitsBudget(groups) ? construct(s, groups, fixed, finish, planGear) : undefined
  const pins = new Set(required(s))
  if (reorder) for (const h of old.selected) if (s.prefs[h.id] !== 'Avoid') pins.add(h.id)
  let seed = 473,
    random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const candidates = [],
    priorityPlans = []
  function consider(t, swap, threshold = -Infinity, target = candidates) {
    if (!t || invalid(t) || missingGifts(t).length) return
    // Validate presence independently after filling, including retained identities.
    const retained = new Set(occupied(t).map((b) => b.id))
    if (occupied(s).some((b) => (b.keep || reorder) && !retained.has(b.id))) return
    if (reorder && retained.size !== occupied(s).length) return
    if ([...fixed].some((i) => t.cells[i]?.id !== s.cells[i]?.id)) return
    const result = evaluate(t),
      ids = result.d.selected.map((h) => h.id)
    if (
      [...pins].some((id) => !ids.includes(id)) ||
      result.d.selected.concat(result.d.blocked).some((h) => s.prefs[h.id] === 'Avoid')
    )
      return
    if (shortfalls(t, result.cov).length) return
    const replaced = changeCount(s, t)
    if (s.mode === 'Fill' && s.changes >= 0 && replaced > s.changes) return
    if (result.total <= threshold) return
    const moved = all.filter((i) => t.cells[i]?.id !== s.cells[i]?.id).length
    const key = substitutions
      ? swap.b
      : ids.sort().join() +
        JSON.stringify(Object.entries(result.n).sort()) +
        result.gs.slice().sort().join()
    const item = {
      swap,
      state: t,
      score: result.total,
      bias: giftBias(t, result),
      moved,
      replaced,
      key,
      gearCount: occupied(t).filter((x) => x.planQ).length,
      preferred: ids.filter((id) => s.prefs[id] === 'Prefer').length,
      traits: sum(occupied(t).map((b) => Number(!!b.planM) + Number(!!b.planG))),
    }
    retainPlan(target, item)
    publish(item, result)
  }
  if (substitutions) {
    const current = evaluate(s).total
    giftSwaps(s, fixed, (t, swap) => consider(t, swap, current))
    return candidates.length
      ? { candidates: candidates.slice(0, 3) }
      : {
          reason:
            'No single gifted change improved this hive within your limits. Try Arrange to consider multiple changes together.',
        }
  }
  if (reorder || s.empty || occupied(s).length === size(s)) consider(s)
  consider(place([]))
  const pool = occupied(s)
  const baseline = new Set(gifted(s))
  const possible = combos
    .filter((c) => s.prefs[c.id] !== 'Avoid' && (s.mut || !c.mutation || pins.has(c.id)))
    .map((c) => {
      const ps = places[c.id].filter((p) =>
        p.every(
          (i, k) => !s.closed.includes(i) && (!fixed.has(i) || meetsRecipe(s.cells[i], c.slots[k], c)),
        ),
      )
      const value = ability(c, s) + (s.prefs[c.id] === 'Prefer' ? 0.001 : 0)
      const { giftBees, giftGain } = giftOpportunity(s, c, baseline, pool)
      return { c, ps, value, giftBees, giftGain }
    })
    .filter((x) => x.ps.length && (pins.has(x.c.id) || x.value > 0))
  for (const id of pins)
    if (!possible.some((x) => x.c.id === id))
      return {
        reason: byId[id].name + ' conflicts with fixed slots or traits. Unlock cells or change mode.',
      }
  if (!reorder) {
    // Validate the supplied board before planned equipment is stripped.
    if (
      (s.empty || pool.length === size(s)) &&
      original.cells.some((x) => x?.planQ) &&
      Object.keys(s.producers).length
    )
      consider(original, undefined, -Infinity, priorityPlans)
    const assemble = (groups) => construct(s, groups, fixed, true, planGear, true)
    beamSearch(s, possible, fixed, pins, planGear, assemble, (t) =>
      consider(t, undefined, -Infinity, priorityPlans),
    )
    for (const plan of priorityPlans.slice()) simplify(plan)
  }
  function simplify(plan) {
    const t = plan.state
    const needed = new Set(
      detect(t)
        .selected.filter((h) => byId[h.id].mutation)
        .flatMap((h) => h.cells),
    )
    const cells = t.cells.map((x, i) => {
      if (!x?.planM || needed.has(i) || fixed.has(i) || x.keep) return x
      const clean = { ...x, m: '', planM: false }
      return equipError(clean) ? x : clean
    })
    if (cells.some((x, i) => x !== t.cells[i]))
      consider({ ...t, cells }, undefined, -Infinity, priorityPlans)
  }
  // Keep the original seeded search intact. Add directed starts that give
  // leading recipes first choice of geometry after hard requirements.
  const eligible = new Set(possible.map((x) => x.c.id))
  const leaders = astraLeaders(s)
    .map((c) => c.id)
    .filter((id) => eligible.has(id) && !pins.has(id))
  const attempts = reorder ? [] : leaders.slice(0, s.depth <= 32 ? 5 : 10)
  // Give profitable recipes that contain a preferred bee a chance to
  // claim their shape before high-ranked recipes occupy it.
  if (!reorder && preferredGifts(s).length) {
    const trials = possible
      .filter((x) => x.value > 0 && !pins.has(x.c.id))
      .sort((a, b) => b.value - a.value)
    const starts = new Set()
    for (const b of giftSearchOrder(s)) {
      if (!preferredGifts(s).includes(b)) continue
      const top = trials.find((x) => x.c.needs[b] && !attempts.includes(x.c.id))
      if (top) starts.add(top.c.id)
      if (starts.size === 8) break
    }
    attempts.push(...starts)
  }
  const rounds = s.depth + attempts.length
  for (let iter = 0; iter < rounds; iter++) {
    const lead = attempts[iter - s.depth]
    const used = new Set(),
      groups = []
    // Also sample ability-led placements, then judge them at the full weight.
    const factor = iter % 4 === 3 ? 0 : 1
    const ranked = possible.map((x) => ({
      ...x,
      rank:
        (pins.has(x.c.id) ? 10000 : x.c.id === lead ? 5000 : 0) +
        x.value * (iter ? 0.55 + random() : 1) +
        random() * 10 +
        factor * x.giftGain,
    }))
    ranked.sort((a, b) => b.rank - a.rank)
    // Re-rank after each placement so shared new species help only once.
    const awarded = new Set(baseline)
    while (ranked.length) {
      const { c, ps, giftBees, rank } = ranked.shift()
      if (rank <= 0 || used.size + 3 > size(s)) break
      if (c.id !== lead && !pins.has(c.id) && iter % 4 === 2 && random() < 0.35) continue
      const accepts = (p) => p.every((i) => !used.has(i))
      let p
      if (iter % 3 === 0) {
        let best = -1
        for (const a of ps)
          if (accepts(a)) {
            const points = sum(
              a.map((i, k) => (s.cells[i]?.b === c.slots[k].bee ? 3 : !s.cells[i] ? 1 : 0)),
            )
            if (points > best) {
              best = points
              p = a
            }
          }
      } else {
        const start = Math.floor(random() * ps.length)
        for (let k = 0; k < ps.length; k++) {
          const a = ps[(k + start) % ps.length]
          if (accepts(a)) {
            p = a
            break
          }
        }
      }
      if (!p) {
        if (pins.has(c.id)) break
        continue
      }
      groups.push({ id: c.id, p })
      if (!place(groups, false)) {
        groups.pop()
        if (pins.has(c.id)) break
        continue
      }
      p.forEach((i) => used.add(i))
      for (const b of giftBees) {
        if (awarded.has(b)) continue
        awarded.add(b)
        for (const x of ranked) if (x.giftBees.includes(b)) x.rank -= factor * giftPoints(s, b)
      }
      if (giftBees.length) ranked.sort((a, b) => b.rank - a.rank)
      if (groups.length % 3 === 0 || (s.giftWeight && !reorder)) consider(place(groups))
    }
    consider(place(groups))
    const high = [priorityPlans[0], candidates[0]].filter(Boolean).sort(comparePlans)[0]
    progress(iter + 1, rounds, high?.score)
  }
  // A high-value recipe may have lost its footprint to an earlier choice.
  // Try inserting it directly or replacing a single optional match, then
  // reallocate producers and equipment and judge the whole completed hive.
  if (!reorder && candidates.length) {
    const trials = leaders.slice(0, s.depth <= 32 ? 6 : 12).map((id) => possible.find((x) => x.c.id === id))
    for (let pass = 0; pass < 2; pass++) {
      const previous = candidates[0]
      for (const plan of candidates.slice(0, 3)) {
        const matches = detect(plan.state).selected
        for (const { c, ps } of trials) {
          if (matches.some((h) => h.id === c.id)) continue
          for (const drop of [null, ...matches.filter((h) => !pins.has(h.id))]) {
            const rest = matches.filter((h) => h !== drop)
            const occupiedCells = new Set(rest.flatMap((h) => h.cells))
            const p = ps.find((p) => p.every((i) => !occupiedCells.has(i)))
            if (!p) continue
            const groups = rest.map((h) => ({ id: h.id, p: h.cells }))
            groups.push({ id: c.id, p })
            consider(place(groups))
          }
        }
      }
      if (previous === candidates[0]) break
    }
  }
  // Let a missing bonus displace a weaker match only after re-scoring the
  // full hive, with the original pins, identity rules and replacement budget.
  if (!s.empty && !reorder && (s.giftWeight || preferredGifts(s).length)) {
    // Rebuild without each optional match, so all freed slots can be refilled.
    for (const candidate of candidates.slice(0, 3)) {
      const matches = detect(candidate.state).selected
      for (const match of matches) {
        if (pins.has(match.id)) continue
        const rest = matches.filter((h) => h !== match).map((h) => ({ id: h.id, p: h.cells }))
        consider(place(rest))
      }
    }
    for (let pass = 0; pass < 3 && candidates.length; pass++) {
      const best = candidates[0]
      giftSwaps(
        best.state,
        fixed,
        (t) => consider(t, undefined, preferredGifts(s).length ? -Infinity : best.score),
        10,
      )
      if (candidates[0] === best) break
    }
  }
  if (!reorder) for (const plan of candidates) simplify(plan)
  for (const t of priorityPlans) retainPlan(candidates, t)
  return candidates.length
    ? { candidates: candidates.slice(0, 3) }
    : {
        reason:
          'No feasible plan found in this search. Check required gifts, combinations, traits and locks. Check ability targets, enabled beequips and case size, or allow replacements in Fill.',
      }
}
function workerHandler(e) {
  const { id, state, hash } = e.data
  try {
    if (hash !== DATA.hash) throw Error('Data revision mismatch')
    const result = e.data.compareBalloons
      ? compareBalloons(state, (minimum, done, total, best) =>
          postMessage({ id, minimum, done, total, best }),
        )
      : solve(
          state,
          (done, total, best) => postMessage({ id, done, total, best }),
          e.data.substitutions,
          (champion) => postMessage({ id, champion }),
        )
    postMessage({ id, result })
  } catch (error) {
    postMessage({ id, result: { reason: error.message } })
  }
}

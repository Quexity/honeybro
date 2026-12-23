// A cheap necessary condition for every layout. Allow possible beequip
// grants and ignore locks here so this bound can only underestimate slots.
function slotBudget(s) {
  const floor = Object.fromEntries(giftTargets(s).map((b) => [b, 1]))
  for (const [k, v] of Object.entries(s.producers)) {
    if (roles[k].length !== 1 || roles[k][0] === '*All') continue
    if (
      abilityGear.some((q) => grants(s, q).includes(k)) ||
      occupied(s).some((x) => x.q && itemAbilities(x).includes(k))
    )
      continue
    const b = roles[k][0].replace('*', '')
    floor[b] = Math.max(floor[b] || 0, v)
  }
  const room = size(s) - sum(Object.values(floor))
  return (groups) => {
    let free = room
    const n = {}
    for (const { id } of groups)
      for (const { bee } of byId[id].slots) {
        n[bee] = (n[bee] || 0) + 1
        if (n[bee] > (floor[bee] || 0) && --free < 0) return false
      }
    return true
  }
}
// A second search over recipe *sets*. The estimates below only decide which
// branches to explore. construct + consider enforce constraints and score.
function beamSearch(s, possible, fixed, pins, planGear, place, consider) {
  const N = size(s)
  if (!possible.length || N < 6 || N - fixed.size < 3) return
  const width = s.depth <= 32 ? 14 : 22
  const index = Object.fromEntries(names.map((b, i) => [b, i]))
  const weights = names.map((b) => giftSearchValue(s, b))
  const comboBias = names.map((b) => (preferredGifts(s).includes(b) ? preferenceScale(s) : 0))
  const unique = names.map((b) => events.includes(b))
  const reserved = new Uint8Array(names.length)
  const locked = new Uint8Array(names.length)
  for (const i of fixed) if (s.cells[i]) locked[index[s.cells[i].b]]++
  for (const x of occupied(s)) if (x.keep && !fixed.has(s.cells.indexOf(x))) locked[index[x.b]]++
  reserved.set(locked)
  for (const b of giftTargets(s)) reserved[index[b]] = Math.max(1, reserved[index[b]])
  const extra = []
  for (const [k, target] of Object.entries(s.producers)) {
    if (k === 'Inspire') continue
    const sources = names.flatMap((b, i) => (skillsByBee[b][1].includes(k) ? [i] : []))
    const items = abilityGear.filter(
      (q) => planGear && !s.disabledGear.includes(q) && grants(s, q).includes(k),
    )
    const equipped = occupied(s).filter((x) => x.q && itemAbilities(x).includes(k)).length
    if (sources.length === 1 && !items.length && !equipped) {
      const i = sources[0]
      reserved[i] = Math.max(reserved[i], target)
    } else {
      extra.push({
        target,
        sources,
        equipped,
        items: items.map((q) => ({
          limit: gear[q].limit,
          hosts: names.flatMap((b, i) =>
            !sources.includes(i) && !equipError({ b, g: true, q }) ? [i] : [],
          ),
        })),
      })
    }
  }
  const mandatory = sum([...reserved])
  const room = N - mandatory
  if (room < 0) return
  const ordered = giftSearchOrder(s).map((b) => index[b])
  const recipes = possible
    .map(({ c, ps, value }) => {
      const slots = c.slots.map((x) => index[x.bee])
      const cost = Object.entries(c.needs).reduce((n, [b, v]) => n + Math.max(0, v - reserved[index[b]]), 0)
      const gain = value
      return { id: c.id, slots, ps, gain, priority: gain / (cost + 1) }
    })
    .sort((a, b) => Number(pins.has(b.id)) - Number(pins.has(a.id)) || b.priority - a.priority)
  // Keep the best several competing sets for each slot budget. Reserve bees
  // that are indispensable to a target, charging only for additional copies.
  let buckets = Array.from({ length: room + 1 }, () => [])
  const empty = { counts: new Uint8Array(names.length), set: [], used: 0, raw: 0, value: 0 }
  buckets[0].push(empty)
  for (const recipe of recipes) {
    const must = pins.has(recipe.id)
    const next = buckets.map((list) => (must ? [] : list.slice()))
    for (const list of buckets)
      for (const parent of list) {
        const raw = parent.raw + recipe.slots.length
        if (raw > N) continue
        const n = parent.counts.slice()
        let used = parent.used,
          value = parent.value + recipe.gain
        for (const i of recipe.slots) {
          if (unique[i] && n[i]) {
            used = room + 1
            break
          }
          if (n[i] >= reserved[i]) used++
          if (!n[i]) value += comboBias[i] + (reserved[i] ? 0 : weights[i])
          n[i]++
        }
        if (used > room) continue
        const dest = next[used]
        if (dest.length >= width && dest[dest.length - 1].value >= value) continue
        const node = { counts: n, set: parent.set.concat(recipe), used, raw, value }
        let j = dest.length
        while (j && dest[j - 1].value < value) j--
        dest.splice(j, 0, node)
        if (dest.length > width) dest.pop()
      }
    buckets = next
  }
  // Give compact sets credit for the gifts that still fit. Account for
  // remaining targets and compatible hosts before trying expensive layouts.
  const finalists = []
  for (const list of buckets)
    for (const node of list) {
      if (!node.set.length) continue
      const count = (i) => Math.max(node.counts[i], reserved[i])
      let left = room - node.used,
        cases = s.caseSize
      for (const { sources, items, equipped, target } of extra) {
        let need = target - equipped
        for (const i of sources) need -= count(i)
        for (const item of items) {
          if (need <= 0) break
          let hosts = 0
          for (const i of item.hosts) hosts += count(i)
          const assigned = Math.min(need, cases, hosts, item.limit)
          cases -= assigned
          need -= assigned
        }
        left -= Math.max(need, 0)
      }
      let estimate = node.value + Math.min(left, 0) * 45
      if (!s.empty)
        for (const i of ordered) {
          if (left <= 0) break
          if (!count(i)) {
            estimate += weights[i]
            left--
          }
        }
      finalists.push({ ...node, estimate })
    }
  finalists.sort((a, b) => b.estimate - a.estimate)
  // Constrained formations go first. Prefer edges and fixed matches so that
  // later shapes retain open contiguous space. Backtrack when a shape is boxed in.
  const used = new Uint8Array(50)
  const quality = grid.map(({ r, c }) => Math.abs(r - 5.5) + Math.abs(c - 3) * 2)
  const fits = (p) => p.every((i) => !used[i])
  const layout = (set, variant) => {
    used.fill(0)
    let budget = 120
    const path = []
    function visit() {
      if (path.length === set.length) return true
      if (--budget < 0) return false
      let best, options
      for (const x of set) {
        if (x.taken) continue
        const positions = x.ps.filter(fits)
        if (!positions.length) return false
        if (!options || positions.length < options.length) {
          best = x
          options = positions
        }
      }
      const scored = options.map((p) => ({
        p,
        v: p.reduce(
          (v, i, j) =>
            v + (fixed.has(i) ? 60 : s.cells[i]?.b === names[best.slots[j]] ? 2 : 0) + quality[i],
          0,
        ),
      }))
      scored.sort((a, b) => b.v - a.v)
      best.taken = true
      for (let i = 0; i < scored.length && budget >= 0; i++) {
        const p = scored[(i + variant) % scored.length].p
        path.push({ id: best.id, p })
        for (const cell of p) used[cell] = 1
        if (visit()) {
          best.taken = false
          return true
        }
        for (const cell of p) used[cell] = 0
        path.pop()
      }
      best.taken = false
      return false
    }
    return visit() ? path : null
  }
  for (const [j, node] of finalists.slice(0, width * 5).entries()) {
    for (let v = 0; v < (j < width ? 2 : 1); v++) {
      const groups = layout(node.set, v)
      if (groups) consider(place(groups))
    }
  }
}

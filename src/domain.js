// Shared immutable reference data and coordinate system. Slot 0 is bottom left.
const { bees, combos, ratings, gear, gift } = DATA,
  names = Object.keys(bees).sort(),
  events = names.filter((b) => bees[b].rarity === 'Event')
const mutations = [
  'Ability Rate',
  'Attack',
  'Convert Rate',
  'Critical Chance',
  'Energy',
  'Gather Amount',
  'Instant Conversion',
  'Movespeed',
]
const byId = Object.fromEntries(combos.map((c) => [c.id, c]))
const grid = Array.from({ length: 50 }, (_, i) => ({
  i,
  c: 1 + Math.floor(i / 10),
  r: (i % 10) + 1,
  up: 2 * ((i % 10) + 1) + (Math.floor(i / 10) % 2),
}))
const all = grid.map((p) => p.i),
  coord = (i) => [grid[i].c, grid[i].r].join(','),
  at = (x, u) => grid.find((p) => p.c === x && p.up === u)?.i
const count = (list) => list.reduce((n, k) => ((n[k] = (n[k] || 0) + 1), n), {}),
  occupied = (s) => s.cells.filter(Boolean),
  counts = (s) => count(occupied(s).map((b) => b.b))
const size = (s) => 50 - s.closed.length,
  sum = (a) => a.reduce((t, x) => t + x, 0),
  copy = (a) => structuredClone(a)
function signature(cells) {
  const sorted = cells.map((i) => grid[i]).sort((a, b) => a.i - b.i)
  return sorted.map((p) => [p.c - sorted[0].c, p.up - sorted[0].up].join(',')).join('|')
}
const places = {}
for (const c of combos) {
  const offsets = c.slots.map((s) => [s.c, 2 * s.r + Number(s.c % 2 === 0)])
  places[c.id] = grid
    .map((p) => offsets.map(([x, u]) => at(x + p.c - offsets[0][0], u + p.up - offsets[0][1])))
    .filter((a) => !a.includes(undefined))
  c.shape = signature(places[c.id][0])
  c.needs = count(c.slots.map((a) => a.bee))
}
function mask(n) {
  return all.filter((i) => grid[i].r > Math.floor(n / 5) + Number(grid[i].c <= n % 5))
}
// Suggested producer minimums for a 50-slot hive. Manual targets are independent of profile.
const abilityDefaults = {
  Blue: { 'Inflate Balloons': 18, 'Summon Frog': 10, Melody: 3 },
  Diamond: { 'Inflate Balloons': 14, 'Summon Frog': 9, 'Shimmering Honey': 6, Melody: 3 },
  Red: { Inferno: 13, 'Target Practice': 12, Triangulate: 8, Melody: 3, 'Summon Frog': 3 },
  White: { Triangulate: 18, 'Target Practice': 10, 'Summon Frog': 4, Melody: 3 },
  Mixed: { Melody: 3, 'Baby Love': 3, 'Shimmering Honey': 3 },
}
const maxSearchRounds = 10000
function fresh(profile = 'Blue', n = 50) {
  return {
    schema: 2,
    version: DATA.version,
    name: profile + ' hive',
    profile,
    mode: 'Build',
    producers: {},
    cells: all.map(() => null),
    locked: [],
    closed: mask(n),
    prefs: {},
    overrides: {},
    discovered: [],
    priority: [],
    giftWeight: 100,
    mut: true,
    empty: false,
    changes: -1,
    caseSize: 5,
    disabledGear: [],
    gearRolls: {},
    field: profile === 'White' ? 'Spider' : profile === 'Red' ? 'Pepper' : 'Pine Tree',
    tool:
      profile === 'Red'
        ? 'Dark Scythe'
        : profile === 'White'
          ? 'Gummyballer'
          : profile === 'Mixed'
            ? 'Unknown'
            : 'Tide Popper',
    hat: ['Blue', 'Diamond'].includes(profile) ? 'Diamond Mask' : 'Unknown',
    macro: false,
    rage: 3,
    stack: false,
    full: true,
    goo: true,
    marks: false,
    melody: 90,
    depth: 32,
  }
}
function example() {
  const s = fresh()
  s.producers = { 'Inflate Balloons': 11 }
  const put = (i, b) => (s.cells[i] = { id: 'sample' + i, b, g: true, m: '', level: 18 })
  // Concrete example traits. These are sample bees.
  const parts = [
    ['HC478', 9],
    ['HC388', 5],
    ['HC376', 25],
    ['HC418', 21],
    ['HC366', 17],
    ['HC309', 38],
    ['HC474', 3],
  ]
  for (const [id, i] of parts) {
    const a = places[id].find((p) => p[0] === i)
    if (a && a.every((k) => !s.cells[k])) a.forEach((j, k) => put(j, byId[id].slots[k].bee))
  }
  let more =
    'Bear Fuzzy Buoyant Tadpole Digital Buoyant Festive Diamond Music Tabby Buoyant Tadpole Ninja Basic Buoyant Tadpole Gummy Buoyant Frosty Tadpole Buoyant Baby Tadpole Buoyant Music Tadpole Buoyant Tadpole Buoyant Tadpole Buoyant Buoyant Tadpole Buoyant Buoyant Buoyant'.split(
      ' ',
    )
  for (const i of all) if (!s.cells[i]) put(i, more.shift() || 'Buoyant')
  return s
}
function color(s) {
  return s.profile === 'Diamond' ? 'Blue' : s.profile
}
function rating(c, s) {
  const r = ratings[c.id]
  if (color(s) !== 'Mixed') return r[color(s)]
  return {
    Ability: Math.round(sum(Object.values(r).map((x) => x.Ability)) / 3),
    note: 'Mixed uses the mean of the three colour assessments.',
  }
}
// Overall is a search order, never extra points on top of the ability.
// A Mixed hive has no Astra overall rank, so use its mean ability instead.
function astraLeaders(s) {
  const rows = combos.filter((c) => ability(c, s) > 0)
  if (color(s) === 'Mixed') return rows.sort((a, b) => ability(b, s) - ability(a, s))
  return rows.sort(
    (a, b) => rating(a, s).Overall_rank - rating(b, s).Overall_rank || ability(b, s) - ability(a, s),
  )
}
// A raised ceiling is only useful for stacks the player can actually keep.
const stackCaps = {
  HC309: ['extraBoost', 1],
  HC319: ['extraBoost', 1, 'Red'],
  HC320: ['extraBoost', 1, 'Blue'],
  HC415: ['extraBoost', 1, 'Red'],
  HC445: ['extraBoost', 3],
  HC310: ['extraFocus', 1],
  HC446: ['extraFocus', 2],
}
const fieldColours = {
  'Pine Tree': 'Blue',
  Bamboo: 'Blue',
  Pepper: 'Red',
  Rose: 'Red',
  Coconut: 'White',
  Spider: 'White',
  Sunflower: 'White',
}
function capacityApplies(s, field) {
  return s.full && (!field || fieldColours[s.field] === field)
}
// Astra rates whole recipes. Count only benefit lines when apportioning a
// mixed rating. Never soften a negative rating or reweight a manual override.
const capacityLines = new Map()
for (const c of combos) {
  const lines = c.lines
    .map((l) => l.raw.replace(/^•\s*/, '').trim())
    .filter((l) => l && !/^(?:-|x0\.)/.test(l))
  const caps = lines
    .filter((l) => / Capacity$/.test(l))
    .map((l) => l.match(/(Blue|Red|White) Field Capacity$/)?.[1])
  if (caps.length) capacityLines.set(c.id, { caps, n: lines.length })
}
// Shared planning presets, not measured pickup rates.
const catchRate = (s) => (s.macro ? 5 : 60)
// Estimated component points in Red, White, Blue order. Only the
// conditional portion depends on equipment, catches or coverage.
function component(s, red, white, blue) {
  const hue = color(s)
  if (hue === 'Mixed') return Math.round((red + white + blue) / 3)
  return {Red: red, White: white, Blue: blue}[hue]
}
function ability(c, s, starFactor = catchRate(s) / 100) {
  let v = rating(c, s).Ability
  if (s.overrides[c.id] != null) return s.overrides[c.id]
  const cap = stackCaps[c.id]
  if (cap && v > 0) v *= Math.min(1, (s[cap[0]] || 0) / cap[1])
  const capacity = capacityLines.get(c.id)
  if (capacity && v > 0 && !['HC340','HC366','HC475','HC503'].includes(c.id)) {
    const missing = capacity.caps.filter((field) => !capacityApplies(s, field)).length
    // HC398 is Astra's exact stand-alone +10% Pollen reference.
    if (missing && ['HC389', 'HC397'].includes(c.id)) v = Math.min(v, rating(byId.HC398, s).Ability)
    // Furry Friends is mostly storage according to Astra. Deduct its
    // stand-alone +10% Capacity reference instead of keeping half.
    else if (missing && c.id === 'HC480') v = Math.max(0, v - rating(byId.HC351, s).Ability)
    else v *= 1 - missing / capacity.n
  }
  switch (c.id) {
    case 'HC425':
    case 'HC426':
      v *= s.rage / 3
      break
    case 'HC336':
      v *= (s.melody / 100) * starFactor
      break
    case 'HC337':
    case 'HC338':
    case 'HC356':
    case 'HC386':
    case 'HC402':
    case 'HC460':
      v *= starFactor
      break
    case 'HC341':
    case 'HC470':
    case 'HC481':
      v *= (1 + starFactor) / 2
      break
    case 'HC444':
      v *= (1 + s.rage) / 4
      break
    case 'HC339':
      v = s.tool === 'Dark Scythe' ? v - component(s, 45, 2, 1) * (1 - starFactor) : 0
      break
    case 'HC340':
      v = (s.full ? component(s, 16, 14, 10) : 0) +
        (s.tool === 'Tide Popper' ? component(s, 0, 0, 87) * starFactor : 0)
      break
    case 'HC366':
      v = (s.full ? component(s, 30, 26, 54) : 0) + 3 * catchRate(s) / 100
      break
    case 'HC503':
      if (!s.full) v = component(s, 5, 5, 4)
      break
    case 'HC475':
      if (!s.full) v -= component(s, 25, 22, 42)
      break
    case 'HC438':
      v *= catchRate(s) / 100
      break
    case 'HC391':
      v -= component(s, 1, 1, 18) * (1 - s.melody / 100)
      break
    case 'HC471':
      v -= component(s, 1, 1, 4) * (1 - catchRate(s) / 100)
      break
    case 'HC388':
    case 'HC329':
    case 'HC385':
    case 'HC474':
    case 'HC491':
      v *= s.melody / 100
      break
    case 'HC405':
      v *= (s.melody / 100) * (0.5 + starFactor / 2)
      break
    case 'HC487':
      if (!s.goo) v = 0
      break
    case 'HC318':
    case 'HC396':
    case 'HC431':
      if (!s.goo) v *= 0.5
      break
    case 'HC488':
      v *= s.goo ? 1 : 0.25
      break
    case 'HC330':
      return 0
    case 'HC496':
      return s.stack ? (color(s) === 'Blue' ? 96 : v) : 0
    case 'HC506':
      if (!s.marks) v = Math.min(v, -10)
      break
    case 'HC505':
      v = component(s, 5, 5, 24) + (s.hat === 'Diamond Mask' ? component(s, 0, 0, 52) * catchRate(s) / 100 : 0)
      break
    case 'HC501':
      if (s.field !== 'Coconut') v *= 0.66
      break
  }
  if (v && pollenPools(s)) {
    const adjusted = v + pollenAdjustment(c, s)
    v = v > 0 ? Math.max(0, adjusted) : Math.min(0, adjusted)
  }
  return Math.round(v * 10) / 10
}
function trait(b, slot, c, theory) {
  if (
    !b ||
    b.b !== slot.bee ||
    (slot.gifted && b.g === false) ||
    (c.mutation && b.m !== null && b.m !== c.mutation) ||
    (b.level && b.level < c.level)
  )
    return 0
  const unknown =
    (slot.gifted && (b.g == null || b.planG)) ||
    (c.mutation && (!b.m || b.planM)) ||
    (c.level > 1 && !b.level)
  return unknown ? (theory ? 1 : 0) : 2
}
function meetsRecipe(b, slot, c) {
  return trait(b, slot, c, true) && (!slot.gifted || b.g === true) && (!c.mutation || b.m === c.mutation)
}
// Potential values guide placement. Only the completed hive establishes
// whether the requisite tokens exist, including equipped and rolled abilities.
const triggers = {
  HC327: 'Inflate Balloons',
  HC338: 'Honey Gift',
  HC378: 'Honey Gift',
  HC336: 'Melody',
  HC329: 'Melody',
  HC385: 'Melody',
  HC388: 'Melody',
  HC405: 'Melody',
  HC474: 'Melody',
  HC491: 'Melody',
  HC311: 'Focus',
  HC349: 'Focus',
  HC328: 'Baby Love',
  HC332: 'Blue Boost',
  HC360: 'Blue Boost',
  HC408: 'Blue Boost',
  HC386: 'Inspire',
  HC402: 'Triangulate',
  HC358: 'Bear Morph',
  HC390: 'Bear Morph',
  HC406: 'Baby Love',
  HC387: 'Scratch',
}
function activation(c, s, cov) {
  const value = ability(c, s)
  if (value <= 0 || s.overrides[c.id] != null) return { value }
  const cap = stackCaps[c.id]
  const colour = cap?.[2] || color(s)
  const hasBoost =
    colour === 'Mixed'
      ? cov['Blue Boost'] || cov['White Boost'] || cov['Red Boost']
      : cov[colour + ' Boost']
  if (cap || ['HC448', 'HC490'].includes(c.id)) {
    if (!(cap?.[0] === 'extraFocus' ? cov.Focus : hasBoost))
      return { value: 0, reason: 'Missing boost or Focus producer' }
  }
  if (c.id === 'HC340' && !cov['Inflate Balloons'])
    return { value: s.full ? component(s, 16, 14, 10) : 0, reason: 'Capacity only without balloons' }
  if (c.id === 'HC391' && !cov.Melody)
    return { value: component(s, 2, 2, 40), reason: 'Bubble pollen only without Melody' }
  if (c.id === 'HC471' && !s.cells.some(b => b?.b === 'Tadpole' && b.g))
    return { value: component(s, 5, 4, 54), reason: 'No gifted frog source for Inspire' }
  if (triggers[c.id] && !cov[triggers[c.id]])
    return { value: 0, reason: 'No ' + triggers[c.id] + ' producer' }
  return { value }
}
// Give each attainable extra stack to just one selected recipe, starting
// with the greatest contribution per stack. Identical limits share a budget.
function allocateStacks(hits, s, apply) {
  const left = { extraFocus: s.extraFocus || 0, extraBoost: s.extraBoost || 0 }
  let lost = 0
  const entries = []
  for (const h of hits) {
    const cap = stackCaps[h.id]
    if (!cap || h.value <= 0 || s.overrides[h.id] != null) continue
    const [key, max] = cap,
      amount = Math.min(max, left[key])
    entries.push({ h, key, amount, unit: h.value / amount })
  }
  entries.sort((a, b) => b.unit - a.unit)
  for (const { h, key, amount, unit } of entries) {
    const used = Math.min(amount, left[key])
    left[key] -= used
    if (used === amount) continue
    const value = roundPoints(used * unit)
    lost += h.value - value
    if (apply) {
      h.value = value
      h.reason = 'Extra stacks shared with another combo'
    }
  }
  return lost
}
function detect(s, cov) {
  const hits = [],
    raw = [],
    taken = new Set()
  for (const c of combos) {
    let first = true
    for (const cells of places[c.id]) {
      if (s.cells[cells[0]]?.b !== c.slots[0].bee) continue
      const status = Math.min(...cells.map((i, k) => trait(s.cells[i], c.slots[k], c, true)))
      if (!status || !cells.every((i, k) => meetsRecipe(s.cells[i], c.slots[k], c))) continue
      const h = { id: c.id, cells, status, ...activation(c, s, (cov ??= coverage(s))) }
      hits.push(h)
      if (first && cells.every((i) => !taken.has(i))) {
        raw.push({ ...h })
        cells.forEach((i) => taken.add(i))
        first = false
      }
    }
  }
  const weight = (h) =>
    1e6 * Number(s.prefs[h.id] === 'Require') + 10000 * Number(s.priority.includes(h.id)) + h.value
  const groups = {}
  for (const h of hits) (groups[h.id] ??= []).push(h)
  const list = Object.values(groups).sort((a, b) => weight(b[0]) - weight(a[0]))
  const bound = [0]
  for (let i = list.length - 1; i >= 0; i--) bound.unshift(bound[0] + Math.max(0, ...list[i].map(weight)))
  let best = -Infinity,
    selected = [],
    nodes = 0
  const used = new Set(),
    path = []
  function visit(i, value) {
    if (++nodes > 12000 || value + bound[i] <= best + 1e-6) return
    if (i === list.length) {
      // A disjoint match cannot be suppressed just because its points are negative.
      if (
        list.some(
          (group) =>
            !path.some((h) => h.id === group[0].id) &&
            group.some((h) => h.cells.every((j) => !used.has(j))),
        )
      )
        return
      if (s.extraBoost || s.extraFocus) value -= allocateStacks(path, s, false)
      if (value <= best + 1e-6) return
      best = value
      selected = path.slice()
      return
    }
    for (const h of list[i])
      if (h.cells.every((j) => !used.has(j))) {
        path.push(h)
        h.cells.forEach((j) => used.add(j))
        visit(i + 1, value + weight(h))
        path.pop()
        h.cells.forEach((j) => used.delete(j))
      }
    visit(i + 1, value)
  }
  visit(0, 0)
  if (s.extraBoost || s.extraFocus) {
    allocateStacks(selected, s, true)
    allocateStacks(raw, s, true)
  }
  selected.sort((a, b) => b.value - a.value)
  return {
    selected,
    raw,
    blocked: hits.filter((h) => !selected.includes(h)),
    diff:
      raw.length !== selected.length ||
      raw.some((h) => !selected.some((x) => x.id === h.id && x.cells === h.cells)),
  }
}
const gifted = (s) => [
  ...new Set(
    occupied(s)
      .filter((b) => countsAsGift(s, b))
      .map((b) => b.b),
  ),
]
function evaluate(s, d) {
  const n = counts(s),
    cov = coverage(s),
    gs = gifted(s)
  d ??= detect(s, cov)
  const parts = {
    Abilities: roundPoints(sum(d.selected.map((h) => h.value))),
    Gifted: roundPoints(sum(gs.map((b) => giftPoints(s, b)))),
  }
  return { total: Math.round(sum(Object.values(parts)) * 10) / 10, parts, gs, cov, n, d }
}
function equipError(b, strict = false) {
  if (!b.q) return
  const q = gear[b.q]
  if (!q || (q.types && !q.types.includes(b.b)) || (q.color && q.color !== bees[b.b].color))
    return 'Incompatible beequip for ' + b.b
  if (q.gifted && !b.g) return b.q + ' requires a gifted bee'
  if (
    (q.mut === true && !b.m) ||
    (typeof q.mut === 'string' && q.mut !== b.m) ||
    (q.mutGroup && q.mutGroup !== b.m)
  )
    return b.q + ' requires ' + (q.mutGroup || (q.mut === true ? 'a mutation' : q.mut))
  if ((strict || b.level) && b.level < q.lvl) return b.q + ' needs level ' + q.lvl + ' or higher'
}
function invalid(s) {
  const bs = occupied(s),
    n = counts(s),
    eq = bs.filter((b) => b.q)
  if (new Set(bs.map((b) => b.id)).size !== bs.length) return 'Repeated instance ID'
  if (s.closed.some((i) => s.cells[i] || s.locked.includes(i)))
    return 'Closed slots must be empty and unlocked'
  if (eq.length > s.caseSize) return 'Increase the beequip case size'
  for (const b of bs) {
    if (events.includes(b.b) && n[b.b] > 1) return 'Only one available ' + b.b + ' is allowed'
    if (b.q && s.disabledGear.includes(b.q)) return b.q + ' is disabled in Beequips'
    const err = equipError(b)
    if (err) return err
    if (b.q && eq.filter((x) => x.q === b.q).length > gear[b.q].limit) return b.q + ' exceeds its limit'
  }
}
function fit(c, s) {
  const pool = occupied(s),
    missing = [],
    traits = []
  const slots = [...c.slots].sort((a, b) => b.gifted - a.gifted)
  for (const slot of slots) {
    let i = pool.findIndex((b) => trait(b, slot, c, false))
    if (i < 0) {
      i = pool.findIndex((b) => b.b === slot.bee)
      if (i >= 0) traits.push(slot.bee)
    }
    if (i < 0) missing.push(slot.bee)
    else pool.splice(i, 1)
  }
  const value = ability(c, s)
  const { giftGain, giftBees } = giftOpportunity(s, c)
  return {
    giftGain,
    giftBees,
    c,
    value,
    missing,
    traits,
    fit: Math.round(100 * (1 - missing.length / slots.length)),
    overall: Math.round((value + giftGain - 8 * missing.length - 4 * traits.length) * 10) / 10,
  }
}
function moves(a, b) {
  const list = a.cells.map((x) => x?.id),
    out = []
  for (const i of all) {
    const id = b.cells[i]?.id
    if (!id || id === list[i]) continue
    const j = list.indexOf(id)
    if (j < 0) continue
    out.push(coord(i) + ' ↔ ' + coord(j))
    ;[list[i], list[j]] = [list[j], list[i]]
  }
  return out
}

// Compare only direct additive pollen lines. Do not rescale the whole ability
// (which can also grant capacity, tokens, conversion etc.) or effective multipliers.
const directPollen = Object.fromEntries(
  combos.map((c) => {
    const row = { All: 0, Blue: 0, White: 0, Red: 0 }
    for (const line of c.lines) {
      const match = line.raw.trim().match(/^(?:•\s*)?([+-]\d+(?:\.\d+)?)% (?:(Blue|Red|White) )?Pollen$/)
      if (match) row[match[2] || 'All'] += Number(match[1])
    }
    return [c.id, row]
  }),
)
function pollenPools(t) {
  return t.pollenStats?.[color(t)]
}
function pollenAdjustment(c, t) {
  const pools = pollenPools(t)
  if (!pools || t.overrides[c.id] != null) return 0
  // One planning point per percentage point of relative gain above/below
  // the two-pool mean. Equal pools leave Astra alone.
  const line = directPollen[c.id]
  // Keep a multiplier entered as a percentage (2 instead of 200)
  // from creating hundreds of points. Only the scoring adjustment is bounded.
  return (
    (line.All - line[color(t)]) * 50 * (1 / Math.max(100, pools.total) - 1 / Math.max(100, pools.colour))
  )
}

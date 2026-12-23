function check(ok, message = 'Malformed project data') {
  if (!ok) throw Error(message)
}
function base64(text) {
  const bytes = new TextEncoder().encode(text)
  let v = ''
  for (const b of bytes) v += String.fromCharCode(b)
  return btoa(v)
}
function encode(s, source = false) {
  // Keep the exported snapshot readable in previous planner versions.
  if (!source) {
    const rate = catchRate(s)
    return 'HCP2:' + base64(JSON.stringify({ ...s, catch: rate, lobCatch: rate }))
  }
  const out = {}
  s.cells.forEach((x, i) => {
    if (x)
      out[coord(i)] = { b: x.b, g: x.g ? 1 : undefined, m: x.m || undefined, q: x.q || undefined, qd: x.qd }
  })
  return 'BSS1:' + base64(JSON.stringify(out))
}
function validate(s) {
  const object = (x) => x && typeof x === 'object' && !Array.isArray(x)
  const integer = (x, m = 50) => Number.isInteger(x) && x >= 0 && x <= m
  const entries = (v, fn) => object(v) && Object.entries(v).every(([k, x]) => fn(k, x))
  const list = (a, fn, max = 50) =>
    Array.isArray(a) && a.length <= max && a.every(fn) && new Set(a).size === a.length
  check(object(s) && s.schema === 2 && s.version === DATA.version, 'Unsupported project or dataset version')
  if (!Object.hasOwn(s, 'giftWeight')) s.giftWeight = 100
  if (s.requiredGifts !== undefined)
    check(
      list(s.requiredGifts, (b) => names.includes(b)),
      'Invalid gifted requirements',
    )
  if (s.preferredGifts !== undefined)
    check(
      list(s.preferredGifts, (b) => names.includes(b) && !giftTargets(s).includes(b)),
      'Check preferred gifts for duplicates or required bees',
    )
  if (s.pollenStats !== undefined)
    check(
      entries(
        s.pollenStats,
        (k, v) =>
          ['Blue', 'Red', 'White'].includes(k) &&
          object(v) &&
          [v.total, v.colour].every((z) => Number.isFinite(z) && z >= 1 && z <= 100000),
      ),
      'Invalid pollen stats',
    )
  // Legacy demo assumptions must never enter the observed run log. Preserve
  // explicitly personal records separately, without using their model settings.
  if (s.balloon !== undefined) {
    if (validRange(s.balloon) && !s.balloonRange)
      s.balloonRange = { low: s.balloon.low, high: s.balloon.high }
    const a = s.balloon
    if (
      a?.personal === true &&
      whole(a.reference?.count, 1, 50) &&
      whole(a.bag, 1, 500) &&
      whole(a.shade, 1, 99) &&
      whole(a.fullness, 1, 100)
    )
      s.oldTrip = { buoyant: a.reference.count, bag: a.bag, shade: a.shade, fullness: a.fullness }
    delete s.balloon
  }
  if (s.oldTrip !== undefined)
    check(
      whole(s.oldTrip?.buoyant, 1, 50) &&
        whole(s.oldTrip.bag, 1, 500) &&
        whole(s.oldTrip.shade, 1, 99) &&
        whole(s.oldTrip.fullness, 1, 100),
    )
  if (s.balloonRange !== undefined)
    check(validRange(s.balloonRange), 'Choose one to five consecutive minimums from 1 to 50.')
  if (s.farmRuns !== undefined)
    check(
      Array.isArray(s.farmRuns) && s.farmRuns.length <= 100 && s.farmRuns.every(validRun),
      'Check the run details and bee count. Up to 100 runs fit per hive.',
    )
  check(integer(s.giftWeight, 200), 'Gifted weight must be 0 to 200%')
  check(
    typeof s.name === 'string' &&
      s.name.length <= 80 &&
      typeof s.profile === 'string' &&
      Object.hasOwn(abilityDefaults, s.profile) &&
      ['Build', 'Fill', 'Reorder'].includes(s.mode),
  )
  check(Array.isArray(s.cells) && s.cells.length === 50)
  for (const a of [s.closed, s.locked]) check(list(a, (x) => integer(x, 49)))
  // Earlier HCP2 projects can contain obsolete per-species and inventory settings.
  // Preserve the board and explicit ability goals without inferring new requirements.
  for (const field of ['min', 'max', 'target', 'wantGift', 'owned', 'policy', 'spares']) delete s[field]
  // Older builds had no explicit play mode. Never infer it from a rate.
  if (!Object.hasOwn(s, 'macro')) s.macro = false
  check(typeof s.macro === 'boolean')
  delete s.catch
  delete s.lobCatch
  if (!Object.hasOwn(s, 'disabledGear')) s.disabledGear = []
  if (!Object.hasOwn(s, 'gearRolls')) s.gearRolls = {}
  check(
    list(s.disabledGear, (q) => abilityGear.includes(q)),
    'Invalid disabled beequips',
  )
  check(
    entries(s.gearRolls, (q, k) => Object.hasOwn(rollOptions, q) && rollOptions[q].includes(k)),
    'Invalid ability roll',
  )
  if (!Object.hasOwn(s, 'producers')) s.producers = {}
  check(
    entries(s.producers, (k, v) => skillNames.includes(k) && integer(v) && v > 0),
    'Invalid producer requirements',
  )
  check(entries(s.prefs, (k, x) => Object.hasOwn(byId, k) && ['Require', 'Prefer', 'Avoid'].includes(x)))
  check(entries(s.overrides, (k, x) => Object.hasOwn(byId, k) && Number.isFinite(x) && Math.abs(x) <= 100))
  check(
    list(s.priority, (k) => typeof k === 'string' && Object.hasOwn(byId, k), 300) &&
      list(s.discovered, (k) => typeof k === 'string' && /^HC\d+$/.test(k), 500),
  )
  if (s.extraBoost !== undefined) check(integer(s.extraBoost, 5))
  if (s.extraFocus !== undefined) check(integer(s.extraFocus, 3))
  check(
    integer(s.depth, maxSearchRounds) && s.depth > 0,
    'Enter a whole number of searches from 1 to 10,000.',
  )
  check(
    integer(s.caseSize, 15) &&
      s.caseSize > 0 &&
      integer(s.changes + 1, 51) &&
      integer(s.rage, 3) &&
      integer(s.melody, 100),
  )
  for (const k of ['stack', 'empty', 'mut', 'goo', 'full', 'marks']) check(typeof s[k] === 'boolean')
  for (const k of ['tool', 'field', 'hat']) check(typeof s[k] === 'string' && s[k].length < 64)
  for (const b of s.cells) {
    if (b === null) continue
    check(
      object(b) && names.includes(b.b) && typeof b.id === 'string' && /^[\w-]{1,80}$/.test(b.id),
      'Invalid bee record',
    )
    check(
      [true, false, null].includes(b.g) &&
        [null, '', ...mutations].includes(b.m) &&
        (b.level === null || (integer(b.level, 25) && b.level > 0)),
      'Invalid traits for ' + b.b,
    )
    for (const k of ['planM', 'planG', 'planQ', 'keep', 'auto'])
      check(b[k] === undefined || typeof b[k] === 'boolean')
    if (b.q != null) check(typeof b.q === 'string' && Object.hasOwn(gear, b.q), 'Unknown beequip')
    if (b.planQ)
      check(
        b.q &&
          !b.qd &&
          (!b.rollAbilities || (b.rollAbilities.length === 1 && b.rollAbilities[0] === s.gearRolls[b.q])),
        'Check planned beequip',
      )
    if (b.rollAbilities !== undefined)
      check(b.q && list(b.rollAbilities, (k) => rollOptions[b.q]?.includes(k)), 'Unknown beequip ability')
    if (b.qd !== undefined)
      check(
        b.q &&
          object(b.qd) &&
          integer(b.qd.p, 5) &&
          Array.isArray(b.qd.s) &&
          b.qd.s.length === gear[b.q].stats.length &&
          b.qd.s.every((v) => v === null || (Number.isFinite(v) && Math.abs(v) < 1e9)),
        'Check beequip stat order and potential',
      )
  }
  const error = invalid(s)
  check(!error, error)
  return s
}
function decode(input) {
  const str = input.trim()
  check(str.length > 0 && str.length <= 500000, 'Empty or oversized code')
  const prefix = str.match(/^(HCP2|BSS1):/)?.[1],
    raw = prefix ? str.slice(5) : str
  let x
  try {
    x = JSON.parse(
      /^[{[]/.test(raw)
        ? raw
        : new TextDecoder('utf-8', { fatal: true }).decode(
            Uint8Array.from(atob(raw), (c) => c.charCodeAt(0)),
          ),
      (k, v) => {
        check(!['__proto__', 'constructor', 'prototype'].includes(k))
        return v
      },
    )
  } catch {
    throw Error('Invalid code. Paste a complete BSS1, HCP2, JSON or legacy export.')
  }
  if (prefix === 'HCP2' || (!prefix && x?.schema)) return validate(x)
  const s = fresh()
  s.name = 'Imported hive'
  s.mode = 'Fill'
  function add(i, b, g, m, q, qd, extra) {
    check(all.includes(i) && !s.cells[i] && names.includes(b), 'Unknown bee or invalid position')
    s.cells[i] = { id: 'in' + i, b, g, m, level: null, q, qd, extra }
  }
  if (Array.isArray(x) && !prefix) {
    check(x.length === 50)
    x.forEach((item, i) => {
      if (item === 0) return
      const [k, m] = Array.isArray(item) ? item : [item, null]
      check(Number.isInteger(k) && (!Array.isArray(item) || item.length === 2))
      add(i, DATA.legacy[k - 1], null, m)
    })
  } else {
    check(x && typeof x === 'object' && !Array.isArray(x) && (prefix || Object.keys(x).length > 0))
    for (const [key, t] of Object.entries(x)) {
      check(/^[1-5],([1-9]|10)$/.test(key) && t && typeof t === 'object', 'Invalid BSS1 coordinate')
      const { b, g, m, q, qd, ...extra } = t
      check(
        [0, 1, undefined].includes(g) &&
          (m === undefined || mutations.includes(m)) &&
          (q === undefined || typeof q === 'string'),
      )
      add(
        all.find((i) => coord(i) === key),
        b,
        g === 1,
        m ?? '',
        q,
        qd,
        Object.keys(extra).length ? extra : undefined,
      )
    }
  }
  s.caseSize = Math.max(5, occupied(s).filter((b) => b.q).length)
  return validate(s)
}
function legacyState(x) {
  const s = fresh(),
    old = JSON.parse(x)
  check(old.hive)
  s.name = 'Restored hive'
  s.mode = 'Fill'
  for (const p of grid) {
    const k = p.c + ',' + p.up,
      b = old.hive[k]
    if (b)
      s.cells[p.i] = { b: b.bee, id: 'old' + p.i, g: b.gifted ?? null, m: b.mutation ?? null, level: null }
    if (old.closed?.includes(k)) s.closed.push(p.i)
  }
  return validate(s)
}

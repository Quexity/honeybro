const assert = require('node:assert/strict')
const core = require('node:child_process').execFileSync('python3', ['tools/build.py', '--test'], {
  encoding: 'utf8',
})
const {
  fresh,
  example,
  encode,
  decode,
  validate,
  compareBalloons,
  counts,
  shortfalls,
  missingGifts,
  solve,
  construct,
  places,
  byId,
  ability,
  evaluate,
  pollenAdjustment,
  giftPoints,
} = new Function(
  core +
    ';return {fresh,example,encode,decode,validate,compareBalloons,counts,shortfalls,missingGifts,solve,construct,places,byId,ability,evaluate,pollenAdjustment,giftPoints}',
)()
const t = example()
const old = { ...t, balloon: { personal: false, low: 16, high: 18 } }
const migrated = decode(encode(old))
assert(!migrated.balloon && !migrated.farmRuns && !migrated.oldTrip)
assert.deepEqual(migrated.balloonRange, { low: 16, high: 18 })
const run = {
  buoyant: 19,
  tadpole: 11,
  level: null,
  minutes: null,
  field: '',
  bag: null,
  outcome: 'Well below full',
  note: '',
}
t.farmRuns = [run]
t.pollenStats = { Blue: { total: 200, colour: 430 } }
t.requiredGifts = ['Basic', 'Tadpole', 'Buoyant']
t.producers = { 'Inflate Balloons': 18, 'Summon Frog': 8, Melody: 3 }
const before = encode(t)
assert.deepEqual(decode(before), t)
for (const overrides of [
  { requiredGifts: ['Basic', 'Basic'] },
  { requiredGifts: ['Fake'] },
  { preferredGifts: ['Fake'] },
  { preferredGifts: ['Cool', 'Cool'] },
  { preferredGifts: ['Basic'] },
  { preferredGifts: 'Cool' },
  { pollenStats: { Red: { total: 0, colour: 430 } } },
  { farmRuns: [{ ...run, bag: 140 }] },
  { balloonRange: { low: 10, high: 19 } },
])
  assert.throws(() => validate({ ...t, ...overrides }))
// A three-slot contest isolates the combo preference from gifted ratings.
const shape = places.HC376[0]
const contest = {
  ...fresh(),
  closed: fresh()
    .cells.map((_, i) => i)
    .filter((i) => !shape.includes(i)),
  depth: 1,
  giftWeight: 0,
  overrides: Object.fromEntries(
    Object.keys(byId).map((id) => [id, id === 'HC376' ? 60 : id === 'HC307' ? 57 : 0]),
  ),
}
const fav = { ...contest, preferredGifts: ['Frosty'] }
const plain = solve(contest).candidates[0]
assert.equal(plain.score, 60)
const snapshotsFav = []
const choices = solve(fav, undefined, false, (x) => snapshotsFav.push(x)).candidates
assert.equal(choices[0].score, 57)
assert.equal(choices[0].bias, 4)
assert.equal(choices[1].score, 60)
assert.deepEqual(snapshotsFav.at(-1), choices[0])
assert.equal(evaluate(choices[0].state).d.selected[0].id, 'HC307')
for (const x of choices) {
  assert.deepEqual(x.state.preferredGifts, ['Frosty'])
  assert.equal(x.score, evaluate({ ...x.state, preferredGifts: [] }).total)
  assert.deepEqual(decode(encode(x.state)), x.state)
}
for (const settings of [
  { prefs: { HC376: 'Require' } },
  { prefs: { HC307: 'Avoid' } },
  { requiredGifts: ['Cool'] },
]) {
  const c = solve({ ...fav, ...settings }).candidates[0]
  assert.equal(c.score, 60)
  assert(!c.state.cells.some((b) => b?.b === 'Frosty'))
}
const single = { ...fresh('Blue', 1), depth: 1, preferredGifts: ['Buoyant'] }
assert.equal(solve(single).candidates[0].state.cells[0].b, 'Basic')
assert.equal(solve({ ...single, giftWeight: 25 }).candidates[0].state.cells[0].b, 'Buoyant')
const hasteOnly = solve({ ...single, producers: { Haste: 1 } }).candidates[0]
assert(!shortfalls(hasteOnly.state).length)
assert.equal(hasteOnly.bias, 0)
const pinned = { ...single, locked: [0], cells: single.cells.slice() }
pinned.cells[0] = { id: 'stay', b: 'Buoyant', m: '', g: false, level: 19 }
for (const mode of ['Build', 'Fill', 'Reorder']) {
  const a = solve({ ...pinned, mode }).candidates[0]
  assert.deepEqual(a.state.cells[0], pinned.cells[0])
  assert.equal(a.bias, 0)
}
const repeats = {
  ...fresh('Blue', 3),
  depth: 1,
  producers: { 'Inflate Balloons': 3 },
  preferredGifts: ['Buoyant'],
}
assert.equal(solve(repeats).candidates[0].bias, 3)
const many = { ...fresh('Blue', 4), depth: 1, preferredGifts: ['Basic', 'Buoyant', 'Bubble', 'Bear'] }
assert(solve(many).candidates.every((x) => x.bias <= 8))
console.log(
  'PASS preferred combos and standalone gifts, no score inflation, baseline alternative, early finish, hard targets, locks, duplicates and HCP2',
)
const neutral = example()
const equal = { ...t, pollenStats: { Blue: { total: 200, colour: 200 } } }
const reverse = { ...t, pollenStats: { Blue: { total: 430, colour: 200 } } }
for (const id of ['HC398', 'HC376', 'HC340', 'HC428'])
  assert.equal(ability(byId[id], neutral), ability(byId[id], equal))
assert(ability(byId.HC398, t) > ability(byId.HC398, neutral))
assert(ability(byId.HC376, t) < ability(byId.HC376, neutral))
assert(ability(byId.HC376, reverse) > ability(byId.HC376, neutral))
assert.equal(ability(byId.HC340, t), ability(byId.HC340, neutral))
assert.equal(ability(byId.HC376, { ...t, overrides: { HC376: 80 } }), 80)
assert.equal(ability(byId.HC376, { ...t, profile: 'Red' }), 0)
assert.equal(giftPoints(t, 'Basic'), giftPoints(neutral, 'Basic'))
assert.equal(pollenAdjustment(byId.HC428, t), 0)
for (const [profile, id] of [
  ['White', 'HC377'],
  ['Red', 'HC375'],
  ['Diamond', 'HC376'],
]) {
  const a = fresh(profile)
  const b = {
    ...a,
    pollenStats: { [profile === 'Diamond' ? 'Blue' : profile]: { total: 200, colour: 430 } },
  }
  assert(ability(byId[id], b) < ability(byId[id], a))
}
const tiny = fresh()
tiny.empty = true
tiny.giftWeight = 0
tiny.requiredGifts = ['Basic', 'Buoyant']
tiny.producers = { 'Inflate Balloons': 1 }
const x = construct(tiny, [], new Set())
assert.deepEqual(counts(x), { Basic: 1, Buoyant: 1 })
assert.deepEqual(missingGifts(x), [])
assert.deepEqual(shortfalls(x), [])
const recipe = 'HC340'
const combo = construct(tiny, [{ id: recipe, p: places[recipe][0] }], new Set())
assert.equal(counts(combo).Buoyant, 1)
assert.equal(counts(combo).Basic, 1)
assert(!missingGifts(combo).length)
const bear = { ...fresh(), requiredGifts: ['Bear'], empty: true }
bear.cells[0] = { b: 'Bear', id: 'bear', g: false, level: 17, m: '' }
const planned = construct(bear, [], new Set())
assert(planned.cells[0].g && planned.cells[0].planG)
assert.equal(planned.cells[0].id, 'bear')
assert.equal(bear.cells[0].g, false)
assert.match(solve({ ...bear, mode: 'Reorder' }).reason, /Reorder/)
assert.match(solve({ ...bear, locked: [0] }).reason, /protected/)
assert.match(solve({ ...bear, mode: 'Fill' }).reason, /protected/)
bear.cells[0].g = null
assert.deepEqual(missingGifts(bear), ['Bear'])
assert.match(solve({ ...bear, mode: 'Reorder' }).reason, /Reorder/)
const report = compareBalloons(t)
assert.deepEqual(
  report.candidates.map((x) => x.minimum),
  [16, 17, 18, 19],
)
for (const x of report.candidates) {
  validate(x.state)
  assert(!shortfalls(x.state).length)
  assert(!missingGifts(x.state).length)
  assert(!('forecast' in x))
  assert.equal(x.buoyant, counts(x.state).Buoyant)
  assert.equal(x.tadpole, counts(x.state).Tadpole)
  assert(x.buoyant >= x.minimum)
  assert.equal(x.score, evaluate(x.state).total)
  console.log(
    'PASS',
    x.minimum,
    'minimum',
    x.buoyant,
    'actual',
    x.tadpole,
    'Tadpoles, required gifts and unchanged targets',
  )
}
assert.equal(report.candidates[report.selected].score, Math.max(...report.candidates.map((x) => x.score)))
assert.equal(encode(t), before)
assert(compareBalloons({ ...t, mode: 'Reorder' }).reason)
assert(compareBalloons(fresh('Red')).reason)
console.log(
  'PASS without simulated farming data, per-colour stats, hard gifted requirements, event constraints, migration and validation',
)

// Rebuilding an already equipped board must preserve a valid incumbent.
// Clearing a provisional mutation must leave locks and confirmed traits intact.
const saved = structuredClone(report.candidates[0].state)
saved.depth = 1
const savedScore = evaluate(saved).total
const snapshots = []
const rebuilt = solve(saved, undefined, false, (candidate) => {
  assert(!missingGifts(candidate.state).length)
  assert(!shortfalls(candidate.state).length)
  assert.equal(evaluate(candidate.state).total, candidate.score)
  assert(candidate.score >= (snapshots.at(-1) ?? -Infinity))
  snapshots.push(candidate.score)
})
assert.equal(snapshots.at(-1), rebuilt.candidates[0].score)
assert(snapshots.at(-1) >= savedScore)
const spare = fresh('Blue', 3)
spare.depth = 1
spare.producers = { 'Inflate Balloons': 3 }
spare.locked = [0]
for (const [j, i] of [0, 10, 20].entries())
  spare.cells[i] = {
    id: 'bee' + i,
    b: 'Buoyant',
    g: true,
    level: 18,
    m: 'Attack',
    planM: j !== 1,
    keep: j === 1,
  }
const improved = solve(spare).candidates[0]
assert.deepEqual(improved.state.cells[0], spare.cells[0])
assert.equal(improved.state.cells.find((x) => x?.id === 'bee10').m, 'Attack')
assert.equal(improved.score, evaluate(spare).total)
assert.equal(improved.state.cells[20].m, '')
assert(!improved.state.cells[20].planM)
assert.equal(spare.cells[20].m, 'Attack')
console.log('PASS best-so-far validity, equipped rebuild, provisional cleanup and fixed traits')

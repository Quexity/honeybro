const assert = require('node:assert/strict'),
  fs = require('node:fs')
const core = require('node:child_process').execFileSync('python3', ['tools/build.py', '--test'], {
  encoding: 'utf8',
})
const {
  fresh,
  example,
  places,
  detect,
  solve,
  byId,
  validate,
  encode,
  decode,
  grid,
  coord,
  combos,
  ratings,
  all,
  activation, ability,
  evaluate,
  construct,
  trait,
  base64,
  profileNames,
  invalid,
  signature,
  mask,
  coverage,
  skillNames,
  suggestedProducers,
  shortfalls,
  fit,
  giftPoints,
  gearSkills,
  abilityGear,
} = new Function(
  core +
    ';return {fresh,example,places,detect,solve,byId,validate,encode,decode,grid,coord,combos,ratings,all,activation,ability,evaluate,construct,trait,base64,profileNames:Object.keys(abilityDefaults),invalid,signature,mask,coverage,skillNames,suggestedProducers,shortfalls,fit,giftPoints,gearSkills,abilityGear}',
)()
assert.equal(Object.values(places).flat().length, 6211)
assert.equal(combos.length, 204)
assert.equal(Object.values(ratings).flatMap(Object.keys).length, 612)
assert.equal(new Set(combos.map(c=>c.id)).size, combos.length, 'Match recipes by ID even when display names change')
for (const c of combos) {
  for (const p of places[c.id]) {
    assert.equal(signature(p), c.shape)
    assert.equal(new Set(p).size, c.slots.length)
  }
  const s = fresh(),
    p = places[c.id][0]
  p.forEach(
    (i, k) => (s.cells[i] = { id: 'b' + i, b: c.slots[k].bee, g: true, m: c.mutation || '', level: 1 }),
  )
  assert.deepEqual(
    detect(s).selected.map((h) => h.id),
    [c.id],
  )
  const t = s.cells[p[0]]
  t.b = 'none'
  assert(!detect(s).selected.length)
}
console.log('PASS 204 isolated recipes, 6,211 shapes, 612 assessments')
function scoringBoard(...ids) {
  const a = fresh()
  for (const id of ids) {
    const recipe = byId[id]
    const shape = places[id].find((p) => p.every((i) => !a.cells[i]))
    shape.forEach(
      (i, j) =>
        (a.cells[i] = {
          b: recipe.slots[j].bee,
          id: 'b' + i,
          m: recipe.mutation || '',
          g: true,
          level: 18,
        }),
    )
  }
  return a
}
{
  const a = scoringBoard('HC340')
  const before = evaluate(a)
  for (const b of a.cells.filter(Boolean)) Object.assign(b, { planM: true, planG: true })
  a.prefs.HC340 = 'Prefer'
  assert.equal(evaluate(a).total, before.total)
  assert.equal(evaluate(a).total, before.parts.Abilities + before.parts.Gifted)
  const x = a.cells.find((b) => b?.b === 'Tadpole')
  x.g = null
  assert(!evaluate(a).gs.includes('Tadpole'))
  assert(!coverage(a)['Baby Love'])
  assert(!detect(a).selected.length)
  x.g = true
  x.m = null
  assert(!detect(a).selected.length)
  const support = fresh()
  support.giftWeight = 0
  support.cells[0] = { id: 'music', b: 'Music', m: '', g: true, level: 18 }
  assert(coverage(support).Melody)
  assert.equal(evaluate(support).total, 0)
  const dry = { ...fresh(), full: false }
  for (const id of [342, 351, 352, 361, 364, 388, 418]) assert.equal(ability(byId['HC' + id], dry), 0)
  for (const b of ['Bucko', 'Bumble', 'Buoyant']) assert.equal(giftPoints(dry, b), 0)
  assert.equal(ability(byId.HC389, dry), ability(byId.HC398, dry))
  assert.equal(ability(byId.HC480, dry), 3)
  assert(ability(byId.HC478, dry) > 0)
  assert(ability(byId.HC478, dry) < ability(byId.HC478, fresh()))
  assert.equal(ability(byId.HC498, dry), ratings.HC498.Blue.Ability)
  const wrong = { ...fresh(), field: 'Pepper' }
  assert.equal(giftPoints(wrong, 'Bucko'), 0)
  assert.equal(ability(byId.HC361, wrong), 0)
  assert(ability(byId.HC361, fresh()) > 0)
  const quiet = { ...fresh(), melody: 0, rage: 0, goo: false }
  for (const id of [425, 426, 405, 336, 337, 338, 388, 487, 491, 460, 310, 320])
    assert.equal(ability(byId['HC' + id], quiet, 0), 0)
  assert.equal(ability(byId.HC391, quiet), 40)
  assert.equal(ability(byId.HC366, dry), 1.8)
  assert.equal(ability(byId.HC503, dry), 4)
  assert.equal(ability(byId.HC482, dry), 2)
  assert.equal(ability(byId.HC438, {...fresh('Red'), macro: true}), 1.7)
  assert.equal(ability(byId.HC339, fresh('Red'), 0), 24)
  assert.equal(ability(byId.HC340, dry, 0), 0)
  assert.equal(ability(byId.HC340, fresh(), 0), 10)
  assert.equal(activation(byId.HC471, fresh(), {}).value, 54)
  const stacks = scoringBoard('HC320', 'HC309')
  for (const n of [0, 1, 2]) {
    stacks.extraBoost = n
    const result = evaluate(stacks)
    assert.equal(result.parts.Abilities, 70 * n)
    assert.equal(
      result.d.raw.reduce((v, h) => v + h.value, 0),
      70 * n,
    )
    assert.equal(result.d.selected.length, 2)
    assert.equal(evaluate(decode(encode(stacks))).total, result.total)
  }
  assert.throws(() => validate({ ...stacks, extraBoost: 6 }))
  assert.throws(() => validate({ ...stacks, extraFocus: 1.5 }))
  const tinyPools = { ...fresh(), pollenStats: { Blue: { total: 1, colour: 430 } } }
  assert(ability(byId.HC398, tinyPools) <= ratings.HC398.Blue.Ability + 5)
  console.log(
    'PASS completed traits, preference neutrality, support goals, gift evidence, field, capacity, shared stacks, stars, rage, goo and pollen units',
  )
}
let s = example()
console.log(
  'Sample',
  detect(s).selected.map((h) => h.id),
)
assert.deepEqual(decode(encode(s)), s)
const src = encode(s, true)
assert.equal(encode(decode(src), true), src)
fs.writeFileSync('examples/source.bss1.txt', src)
for (const bad of [
  'BSS1:???',
  'HCP2:' + base64('{}'),
  '{"1,1":{"b":"Bear"},"2,2":{"b":"Bear"}}',
  '{"1,11":{"b":"Basic"}}',
  '{"2,1":{"b":"<img>"}}',
  'x'.repeat(500001),
])
  assert.throws(() => decode(bad))
assert.equal(decode(base64(JSON.stringify([1, ...Array(49).fill(0)]))).cells[0].b, 'Bucko')
const c = byId.HC444
s = fresh()
s.mode = 'Reorder'
s.prefs.HC444 = 'Require'
const fixedRecipe = places.HC444[0]
fixedRecipe.forEach(
  (i, j) => (s.cells[i] = { id: 'locked' + j, b: c.slots[j].bee, g: j !== 0, m: c.mutation, level: 18 }),
)
s.locked = fixedRecipe.slice()
assert(solve(s).reason)
fs.writeFileSync('examples/trait-conflict.txt', encode(validate(s)))
s.cells[fixedRecipe[0]].g = true
assert(solve(s).candidates.length)
assert.equal(trait({ b: 'Spicy', g: null, m: null }, c.slots[0], c, false), 0)
assert.equal(trait({ b: 'Spicy', g: null, m: null }, c.slots[0], c, true), 1)
s = fresh()
assert.equal(ability(byId.HC496, s), 0)
assert.equal(s.macro, false)
for (const [macro, rate, star, lob] of [
  [false, 60, 62.2, 55.2],
  [true, 5, 14.4, 26.6],
]) {
  const saved = encode({ ...s, macro })
  const data = JSON.parse(Buffer.from(saved.slice(5), 'base64').toString())
  assert.equal(data.catch, rate)
  assert.equal(data.lobCatch, rate)
  const t = decode(saved)
  assert.equal(t.macro, macro)
  assert.equal(ability(byId.HC340, t), star)
  assert.equal(ability(byId.HC505, t), lob)
  assert.equal(ability(byId.HC340, { ...t, overrides: { HC340: 16 } }), 16)
  assert.equal(ability(byId.HC340, { ...t, tool: 'Unknown' }), 10)
  assert.equal(ability(byId.HC505, { ...t, hat: 'Unknown' }), 24)
}
for (const old of [{ catch: 35 }, { catch: null, lobCatch: 85 }, { catch: 5, lobCatch: 5 }]) {
  const t = { ...s, ...old }
  delete t.macro
  assert.deepEqual(decode('HCP2:' + base64(JSON.stringify(t))), s)
}
assert.throws(() => validate({ ...s, macro: 'false' }))
s.tool = 'Unknown'
assert.equal(ability(byId.HC340, s), 10)
s.hat = 'Unknown'
assert.equal(ability(byId.HC505, s), 24)
console.log('PASS Reorder, joint traits, hard limits, scenario gates, imports and export')
for (const p of profileNames) {
  const n = p === 'Mixed' ? 30 : 50
  for (const mode of ['Build', 'Fill', 'Reorder']) {
    const a = mode === 'Build' ? fresh(p, n) : example()
    a.profile = p
    if (mode === 'Build') a.producers = suggestedProducers(p, n)
    a.mode = mode
    if (mode === 'Fill') {
      a.cells[0] = null
      a.locked = [1]
    }
    const start = performance.now(),
      res = solve(a),
      ms = Math.round(performance.now() - start)
    assert(res.candidates?.length, res.reason)
    assert.deepEqual(res, solve(a))
    for (const { state: t, score } of res.candidates) {
      validate(t)
      assert.equal(evaluate(t).total, score)
      assert.deepEqual(shortfalls(t), [])
      assert.equal(t.cells.filter(Boolean).length, n === 30 && mode === 'Build' ? 30 : 50)
      assert(!('Composition' in evaluate(t).parts))
      if (mode === 'Fill') assert.deepEqual(t.cells.slice(1), a.cells.slice(1))
      if (mode === 'Reorder') {
        const bag = (x) => x.cells.map((b) => JSON.stringify(b)).sort()
        assert.deepEqual(bag(t), bag(a))
        assert(detect(a).selected.every((h) => detect(t).selected.some((j) => j.id === h.id)))
      }
    }
    if (mode === 'Build' && p !== 'Mixed') {
      const leader = combos.find((c) => ratings[c.id][p === 'Diamond' ? 'Blue' : p].Overall_rank === 1)
      // Diamond can now gain more by exchanging Floating Wish for another combo.
      const best =
        p === 'Diamond'
          ? res.candidates.find((x) => detect(x.state).selected.some((h) => h.id === leader.id))?.state
          : res.candidates[0].state
      assert(best)
      const hit = detect(best).selected.find((h) => h.id === leader.id)
      assert(hit, p + ' top overall combo ' + leader.name)
      if (p === 'Blue' || p === 'Diamond') {
        const ranks = detect(best).selected.map((h) => ratings[h.id].Blue.Overall_rank)
        // A higher-scoring Blue set can displace Puddle Buddies. Keep a
        // top-three alternative and require an actual improvement over v3.
        assert(ranks.includes(1) && ranks.includes(2))
        assert(
          res.candidates.some((x) =>
            [1, 2, 3].every((rank) =>
              detect(x.state).selected.some((h) => ratings[h.id].Blue.Overall_rank === rank),
            ),
          ),
        )
        assert(res.candidates[0].score >= (p === 'Blue' ? 826.4 : 896.4))
        assert.equal(hit.value, 62.2)
        assert.equal(hit.cells.length, 4)
        for (const i of hit.cells) {
          assert.equal(best.cells[i].m, 'Ability Rate')
          assert(best.cells[i].g)
        }
      }
      console.log('PASS', p, '#1', leader.name, 'in top plans at', hit.value, 'ability points')
    }
    if (mode === 'Build' && ['White', 'Red', 'Diamond'].includes(p)) {
      const natural = solve({ ...a, disabledGear: abilityGear }).candidates
      const noGear = natural[0]
      assert(!noGear.state.cells.some((x) => x?.q))
      assert(res.candidates[0].score >= noGear.score)
      const before = detect(noGear.state).selected.length
      const best = res.candidates[0]
      const hits = detect(best.state).selected
      assert(best.state.cells.some((x) => x?.planQ))
      assert(best.score > noGear.score)
      if (p === 'Diamond') {
        // Both searches can now fit nine combos. Check the stronger selection.
        assert(hits.length >= before && hits.length >= 9)
        for (const rank of [2, 3]) assert(hits.some((h) => ratings[h.id].Blue.Overall_rank === rank))
      } else {
        assert(hits.length >= before)
        assert(best.score >= (p === 'Red' ? 765 : 763))
        assert(natural.some((x) => evaluate(x.state).gs.includes('Basic')))
      }
      console.log(
        'PASS',
        p,
        'equipment comparison',
        before,
        'combos at',
        noGear.score,
        'without gear,',
        hits.length,
        'at',
        best.score,
        'with gear',
      )
    }
    if (mode === 'Build' && ['White', 'Red'].includes(p)) {
      const giftedPlan =
        res.candidates.find((x) => evaluate(x.state).gs.includes('Basic')) ||
        solve({ ...a, requiredGifts: ['Basic'] }).candidates[0]
      assert(evaluate(giftedPlan.state).gs.includes('Basic'))
      const best = res.candidates[0]
      assert(best.score >= giftedPlan.score)
      if (best !== giftedPlan) {
        assert(best.state.cells.some((x) => x?.planQ))
        // The White candidates can have the same count but different recipe values.
        // Dropping Basic must pay for itself in the actual full-hive score.
        assert(best.score > giftedPlan.score)
        assert(evaluate(best.state).parts.Abilities > evaluate(giftedPlan.state).parts.Abilities)
        assert(detect(best.state).selected.length >= detect(giftedPlan.state).selected.length)
      }
    }
    console.log('PASS', p, mode, ms + 'ms', res.candidates[0].score, 'pts')
    if (mode === 'Build' && process.env.REFRESH_EXAMPLES)
      fs.writeFileSync('examples/' + p + n + '.txt', encode(res.candidates[0].state))
  }
}
for (const n of [25, 35, 50]) {
  const a = fresh('Blue', n)
  if (n === 35) a.closed[0] = 0
  const res = solve(a)
  assert.equal(res.candidates[0].state.cells.filter(Boolean).length, n)
  console.log('PASS mask', n)
}

// Reorder must retain the exact attributed bee and respect a pinned position.
let pinned = example()
pinned.mode = 'Reorder'
pinned.locked = [0]
pinned.cells[0].q = 'Pinecone'
pinned.cells[0].level = 20
const testResult = solve(validate(pinned))
for (const { state: t } of testResult.candidates) {
  assert.deepEqual(t.cells[0], pinned.cells[0])
  assert.equal(t.cells[0].q, 'Pinecone')
}
const small = fresh()
small.closed = all.filter((i) => ![0, 10, 20].includes(i))
small.prefs.HC376 = 'Require'
assert(solve(small).candidates.every((x) => detect(x.state).selected[0].id === 'HC376'))
small.prefs.HC418 = 'Require'
assert(solve(small).reason)
const joint = fresh()
joint.cells[0] = { id: 'excluded', b: 'Bear', g: false, level: null, m: null }
joint.cells[1] = { ...joint.cells[0], id: 'second' }
assert(invalid(joint))
console.log('PASS attributed locked Reorder, tiny mask, conflicting pins, event limits')

// Exhaust the six permutations of a tiny hive independently of the search.
const tiny = fresh('Blue')
tiny.mode = 'Reorder'
tiny.closed = all.filter((i) => ![0, 10, 20].includes(i))
const bag = ['Cool', 'Bucko', 'Bumble'].map((b) => ({ b, g: true, m: '', level: 12, id: b }))
const values = []
for (const first of bag)
  for (const second of bag.filter((x) => x !== first)) {
    const third = bag.find((x) => x !== first && x !== second)
    tiny.cells[0] = first
    tiny.cells[10] = second
    tiny.cells[20] = third
    values.push(evaluate(tiny).total)
  }
tiny.cells[0] = bag[0]
tiny.cells[10] = bag[1]
tiny.cells[20] = bag[2]
const best = solve(tiny).candidates[0].score
assert.equal(best, Math.max(...values))
console.log('PASS tiny Reorder', best, 'pts, matched exhaustive enumeration of six permutations')

// Source and priority regressions. Tiny masks isolate free choices from recipe scoring.
const bee = (b, g = true, id = b) => ({ id, b, g, m: '', level: 20 })
const fixture = (slots, producers) => {
  const t = fresh()
  t.closed = all.filter((i) => !slots.includes(i))
  t.producers = producers
  t.empty = true
  return t
}
const buildOne = (t) => construct(validate(t), [], new Set(t.locked))
assert.equal(skillNames.length, 67)
for (const k of skillNames) {
  const task = fixture([0], { [k]: 1 })
  const t = buildOne(task)
  assert.equal(coverage(t)[k], 1, k)
}
const footprint = fixture(places.HC340[0], { 'Inflate Balloons': 1, 'Summon Frog': 1, Haste: 1 })
const wishPlan = solve(footprint).candidates[0].state
assert(detect(wishPlan).selected.some((h) => h.id === 'HC340'))
for (const settings of [
  { mut: false },
  { prefs: { HC340: 'Avoid' } },
  { tool: 'Unknown', full: false },
  { overrides: { HC340: 0 } },
]) {
  const result = solve({ ...footprint, ...settings })
  assert(result.candidates.length)
  for (const { state: t } of result.candidates) assert(!detect(t).selected.some((h) => h.id === 'HC340'))
}
console.log(
  'PASS Floating Wish activation, default migration, rate override, mutations, equipment and Avoid',
)
const haste = fixture([0, 1], { Haste: 1, 'Token Link': 1 })
assert.deepEqual(evaluate(buildOne(haste)).n, { Shocked: 1 })
const song = fixture([0], { Melody: 1, Focus: 1, 'Token Link': 1 })
assert.deepEqual(evaluate(buildOne(song)).n, { Music: 1 })
const frog = fixture([0, 1, 2], { 'Baby Love': 2, 'Summon Frog': 2, 'Blue Boost': 2 })
const frogs = buildOne(frog)
assert.deepEqual(evaluate(frogs).n, { Tadpole: 2 })
assert.equal(evaluate(frogs).parts.Gifted, giftPoints(frogs, 'Tadpole'))
assert.equal(coverage(frogs).Inspire, 2)
frogs.cells[0].g = false
assert.equal(coverage(frogs)['Baby Love'], 1)
assert.equal(coverage(frogs)['Summon Frog'], 2)
assert.equal(coverage(frogs).Inspire, 1)
const balloon = fixture([0, 1, 2], { 'Inflate Balloons': 3, 'Surprise Party': 2 })
assert.deepEqual(evaluate(buildOne(balloon)).n, { Buoyant: 3 })
const viaCombo = fixture([0, 10, 20], { 'Blue Boost': 2, 'Blue Bomb': 1 })
viaCombo.prefs.HC376 = 'Require'
const comboPlan = solve(viaCombo).candidates[0].state
assert.deepEqual(shortfalls(comboPlan), [])
assert.equal(evaluate(comboPlan).n.Cool, 1)
assert.equal(fit(byId.HC376, comboPlan).giftGain, 0)
assert(fit(byId.HC376, viaCombo).giftGain > 0)
assert(solve({ ...viaCombo, producers: { 'Blue Boost': 3 } }).reason)
const gearTask = fixture([0], { 'Festive Mark': 1 })
gearTask.cells[0] = { ...bee('Festive'), q: 'Festive Wreath' }
assert.equal(coverage(buildOne(gearTask))['Festive Mark'], 1)
assert(solve(fixture([0, 1], { Tornado: 2 })).reason)
const legacy = fresh()
delete legacy.producers
delete legacy.giftWeight
legacy.spares = [bee('Music')]
legacy.policy = 'Owned'
legacy.owned = { Windy: 'No' }
const migrated = decode(encode(legacy))
assert(!('spares' in migrated) && !('policy' in migrated))
assert(!('max' in migrated))
const oldPlan = {
  ...haste,
  min: { Hasty: 30 },
  target: { Music: 45 },
  max: { Shocked: 0 },
  wantGift: ['Basic'],
}
const restored = decode(encode(oldPlan))
assert.deepEqual(restored, haste)
assert.deepEqual(evaluate(buildOne(restored)).n, { Shocked: 1 })
assert.equal(evaluate(oldPlan).total, evaluate(haste).total)
assert.deepEqual(solve(restored), solve(haste))
for (const field of ['min', 'max', 'target', 'wantGift']) assert(!Object.hasOwn(fresh(), field))
console.log('PASS old species settings discarded, ability targets and manual board preserved')
assert.equal(migrated.giftWeight, 100)
for (const v of [-1, 201, null, '100']) assert.throws(() => validate({ ...fresh(), giftWeight: v }))
for (const producers of [{ Missing: 2 }, { Focus: 2.2 }, { Focus: 51 }])
  assert.throws(() => validate({ ...fresh(), producers }))
const giftTest = fixture([0, 1], {})
giftTest.cells[0] = bee('Basic')
giftTest.cells[1] = bee('Basic', true, 'another')
assert.equal(evaluate(giftTest).parts.Gifted, 36)
giftTest.giftWeight = 0
assert.equal(evaluate(giftTest).parts.Gifted, 0)
const fullCredit = fit(byId.HC376, viaCombo)
const noCredit = fit(byId.HC376, { ...viaCombo, giftWeight: 0 })
assert.equal(noCredit.giftGain, 0)
assert.equal(fullCredit.overall - noCredit.overall, fullCredit.giftGain)
assert.equal(evaluate(comboPlan).parts.Gifted, fullCredit.giftGain)
assert.equal(evaluate({ ...comboPlan, giftWeight: 0 }).parts.Gifted, 0)
const additional = fixture([0, 1, 2, 3], { Haste: 1, 'Token Link': 1 })
additional.empty = false
additional.giftWeight = 0
const filled = buildOne(additional)
assert.deepEqual(shortfalls(filled), [])
assert.equal(filled.cells.filter(Boolean).length, 4)
console.log('PASS gifted bonuses affect combo fit and score once in the final hive')
assert(giftPoints(fresh('Blue'), 'Cool') > giftPoints(fresh('Red'), 'Cool'))
const improvement = fixture([0, 1], { Haste: 1 })
improvement.cells[0] = bee('Hasty')
improvement.cells[1] = bee('Puppy')
const suggestion = solve(improvement, undefined, true).candidates[0]
assert.equal(suggestion.swap.b, 'Basic')
assert.equal(suggestion.swap.i, 1)
assert.deepEqual(shortfalls(suggestion.state), [])
assert(suggestion.score > evaluate(improvement).total)
improvement.locked = [1]
for (const plan of solve(improvement, undefined, true).candidates || []) {
  assert.equal(plan.swap.i, 0)
  assert.deepEqual(shortfalls(plan.state), [])
}
improvement.locked = []
improvement.mode = 'Fill'
assert(solve(improvement, undefined, true).reason)
improvement.mode = 'Reorder'
assert(solve(improvement, undefined, true).reason)
console.log(
  'PASS all 67 producer targets, multi-ability priority, combo and gift credits, equipment, impossible targets, legacy projects, gift weighting and protected swaps',
)

const rolled = fixture([0], { Focus: 1 })
rolled.cells[0] = { ...bee('Basic'), q: 'Pink Shades' }
assert(!coverage(rolled).Focus)
rolled.cells[0].rollAbilities = ['Focus']
assert.equal(coverage(validate(rolled)).Focus, 1)
assert.equal(buildOne(rolled).cells[0].b, 'Basic')
rolled.cells[0].rollAbilities = ['Melody']
assert.throws(() => validate(rolled))
console.log('PASS optional beequip abilities are checked and counted only when selected')

const geared = fixture([0, 10, 20], { Haste: 1, Melody: 1 })
geared.prefs.HC376 = 'Require'
geared.caseSize = 2
const input = encode(geared)
const packed = solve(geared).candidates[0].state
assert.equal(input, encode(geared))
assert.deepEqual(shortfalls(packed), [])
assert.equal(detect(packed).selected[0].id, 'HC376')
assert.equal(packed.cells[10].q, 'Kazoo')
assert.equal(packed.cells.filter((x) => x?.planQ).length, 2)
assert.deepEqual(decode(encode(packed)), packed)
assert(solve({ ...geared, caseSize: 1 }).reason)
assert(solve({ ...geared, disabledGear: ['Kazoo'] }).reason)
const alternate = solve({ ...geared, disabledGear: ['Toy Drum'] }).candidates[0].state
assert.equal(alternate.cells[20].q, 'Whistle')
assert(!alternate.cells.some((x) => x?.q === 'Toy Drum'))
assert(!solve({ ...packed, producers: {} }).candidates[0].state.cells.some((x) => x?.q))
const limited = structuredClone(geared)
limited.cells[10] = { ...bee('Bumble'), level: 8 }
assert(!buildOne({ ...fixture([0], { 'Snowglobe Shake': 1 }), disabledGear: ['Snowglobe'] }))
assert(solve(limited).reason)
limited.cells[10].level = 9
assert(solve(limited).candidates.length)
limited.locked = [10]
assert(solve(limited).reason)
limited.locked = []
limited.cells[10].keep = true
assert(solve(limited).reason)
limited.cells[10].keep = false
limited.mode = 'Fill'
assert(solve(limited).reason)
limited.cells[10].q = 'Kazoo'
assert(solve(limited).candidates.length)
assert(solve({ ...limited, mode: 'Reorder' }).reason)
const withRoll = { ...geared, disabledGear: ['Toy Drum'], gearRolls: { Whistle: 'Melody' } }
const rolledPlan = solve(withRoll).candidates[0].state
assert.equal(rolledPlan.cells[20].q, 'Whistle')
assert.equal(rolledPlan.cells.filter((x) => x?.q).length, 1)
assert.equal(coverage(rolledPlan).Melody, 1)
const twins = fixture([0, 1], { 'Snowglobe Shake': 2 })
assert.equal(buildOne(twins).cells.filter((x) => x?.q === 'Snowglobe').length, 2)
assert(solve({ ...twins, producers: { 'Snowglobe Shake': 3 }, closed: all.slice(3) }).reason)
const dual = fixture([0], { Melody: 1, 'Inflate Balloons': 1 })
assert.equal(buildOne(dual).cells[0].q, 'Kazoo')
assert.equal(buildOne(dual).cells[0].b, 'Buoyant')
assert(!buildOne({ ...dual, disabledGear: ['Kazoo'] }))
assert(!buildOne(fixture([0, 1], { Melody: 2, 'Inflate Balloons': 2 })))
const pair = fixture([0], { 'Baby Love': 1, 'Reindeer Fetch': 1, Focus: 1 })
assert(!buildOne(pair))
pair.gearRolls = { 'Reindeer Antlers': 'Baby Love' }
const puppy = buildOne(pair)
assert.equal(puppy.cells[0].b, 'Puppy')
assert.deepEqual(puppy.cells[0].rollAbilities, ['Baby Love'])
assert.deepEqual(shortfalls(decode(encode(puppy))), [])
const onlyOne = fixture([0, 1], { 'Inflate Balloons': 2, 'Token Link': 2 })
onlyOne.gearRolls = { Paperclip: 'Token Link' }
assert(!buildOne(onlyOne))
const same = fixture([0], { 'Token Link': 1 })
same.cells[0] = { ...bee('Music'), q: 'Paperclip', rollAbilities: ['Token Link'] }
assert.equal(coverage(validate(same))['Token Link'], 1)
const oldEquipment = fresh()
delete oldEquipment.gearRolls
delete oldEquipment.disabledGear
assert.deepEqual(decode(encode(oldEquipment)), fresh())
for (const disabledGear of [['missing'], ['Kazoo', 'Kazoo'], null])
  assert.throws(() => validate({ ...fresh(), disabledGear }))
assert.throws(() => validate({ ...packed, disabledGear: ['Kazoo'] }))
assert.throws(() => validate({ ...fresh(), gearRolls: { Whistle: 'Token Link' } }))
console.log(
  'PASS automatic equipment on a full combo, multi-role and item-only producers, case and per-item limits, alternative gear, confirmed rolls, locks, levels, Fill, Reorder, migration and rebuild',
)

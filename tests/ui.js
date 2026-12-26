// Optional DOM integration checks. Install jsdom 26 in a development environment.
const { JSDOM } = require('jsdom'),
  fs = require('fs'),
  assert = require('node:assert/strict')
const html = fs.readFileSync('index.html', 'utf8')
const dom = new JSDOM(html, { url: 'https://test.invalid/', runScripts: 'outside-only' })
const w = dom.window,
  d = w.document
Object.assign(w, { structuredClone, TextDecoder, TextEncoder, matchMedia: () => ({ matches: false }) })
w.Element.prototype.scrollTo = function () {}
w.HTMLDialogElement.prototype.showModal = function () {
  this.open = true
}
w.HTMLDialogElement.prototype.close = function () {
  this.open = false
}
const code = d.getElementById('appcode').textContent
const view = w.eval(
  code +
    '\n;({get state(){return state},get current(){return s},boardSVG,detect,reorganiseHive,evaluate,act,boardClick,encode,decode,render,modal,commit,applyPlan,closeModal})',
)
const click = (key) => {
  const b = d.querySelector('[data-act="' + key + '"]')
  assert(b, key)
  b.dispatchEvent(new w.MouseEvent('click', { bubbles: true }))
}
const submit = () => {
  const parent = d.getElementById('modal').open ? '#form' : '#detailForm'
  d.querySelector(parent + ' button[type=submit]').click()
  assert.equal(d.querySelector('#detailError')?.textContent || '', '')
  assert.equal(d.querySelector('#error')?.textContent || '', '')
}
const start = view.encode(view.state)
{
  const before = view.state
  const signature = (hive) => {
    const {selected, raw, blocked} = view.detect(hive)
    return JSON.stringify([[selected, raw, blocked].map(list =>
      list.map(h => [h.id, h.cells.map(i => hive.cells[i].id)])), view.evaluate(hive).total])
  }
  const inventory = (hive) => JSON.stringify(hive.cells.map((b) => JSON.stringify(b)).sort())
  click('reorganise')
  assert.notEqual(view.encode(view.state), start)
  assert.equal(inventory(view.state), inventory(before))
  assert.equal(signature(view.state), signature(before))
  const rows = hive => view.detect(hive).selected.flatMap(h => h.cells.map(i => i % 10))
  assert(Math.max(...rows(view.state)) < Math.max(...rows(before)))
  const pinned = structuredClone(before)
  const lock = view.detect(pinned).selected[0].cells[0]
  pinned.locked = [lock]
  const partial = view.reorganiseHive(pinned)
  assert.equal(partial.cells[lock].id, pinned.cells[lock].id)
  assert.equal(signature(partial), signature(pinned))
  assert.equal(inventory(partial), inventory(pinned))
  click('undo')
  assert.equal(view.encode(view.state), start)
  const sparse = structuredClone(before)
  sparse.cells.fill(null)
  sparse.closed = [19]
  sparse.locked = [29]
  for (const [i,b] of [[9,'Basic'], [29,'Cool'], [39,'Bear'], [49,'Fuzzy']])
    sparse.cells[i] = { b, id: 'test-' + i, g: true, m: '', level: 18 }
  const tidy = view.reorganiseHive(sparse)
  assert.deepEqual([9,19,29,39,49].map((i) => tidy.cells[i]?.b), ['Fuzzy',undefined,'Cool','Bear','Basic'])
  assert.equal(view.reorganiseHive(tidy), null)
  console.log('PASS combo packing, rarity order, exact combo members, inventory, locks, gaps and undo')
}
assert.equal(d.querySelectorAll('#hive .cell').length, 50)
assert.equal(
  d.querySelector('[data-act="nav:Planner"][aria-pressed="true"]').textContent.trim(),
  'Build for me',
)
assert(d.querySelector('.guided .primary[data-act="arrange"]'))
assert(!d.querySelector('.toolbox'))
assert.equal(d.querySelectorAll('.chosenGoal').length, 3)
const change = (id, value) => {
  const el = d.getElementById(id)
  assert(el, id)
  el.value = value
  el.dispatchEvent(new w.Event('change', { bubbles: true }))
}
const type = (id, value) => {
  const el = d.getElementById(id)
  assert(el, id)
  el.value = value
  el.dispatchEvent(new w.Event('input', { bubbles: true }))
}
assert.equal(d.querySelectorAll('.giftPick').length, 46)
assert.doesNotMatch(d.getElementById('app').textContent, /Demo data|Est. bag|Stress test/i)
click('toggleGift:Basic')
assert.equal(d.querySelector('[data-act="toggleGift:Basic"]').getAttribute('aria-pressed'), 'true')
assert.deepEqual([...view.state.requiredGifts], ['Basic'])
click('toggleGift:Basic')
assert.equal(view.state.requiredGifts.length, 0)
assert.deepEqual([...view.state.preferredGifts], ['Basic'])
assert.equal(d.querySelector('[data-act="toggleGift:Basic"]').getAttribute('aria-pressed'), 'mixed')
assert.match(d.getElementById('giftHint').textContent, /Preferred/)
assert.match(d.querySelector('.giftLegend').textContent, /Prefer 1/)
assert.deepEqual([...view.decode(view.encode(view.state)).preferredGifts], ['Basic'])
click('toggleGift:Basic')
assert.equal(view.state.preferredGifts.length, 0)
assert.equal(d.querySelector('[data-act="toggleGift:Basic"]').getAttribute('aria-pressed'), 'false')
click('undo')
click('toggleGift:Cool')
click('clearGifts')
assert.equal(view.state.preferredGifts.length + view.state.requiredGifts.length, 0)
click('undo')
assert.deepEqual([...view.state.preferredGifts], ['Basic'])
assert.deepEqual([...view.state.requiredGifts], ['Cool'])
click('undo')
click('undo')
click('undo')
assert.equal(view.encode(view.state), start)
click('pollenSetup')
d.getElementById('poolAll').value = 200
d.getElementById('poolColor').value = 430
d.getElementById('form').oninput()
assert.match(d.getElementById('pollenGain').textContent, /5%.*2.33%/)
submit()
assert.equal(view.state.pollenStats.Blue.colour, 430)
click('logRun:new')
assert.equal(d.getElementById('runBag').value, '')
d.getElementById('runB').value = 19
d.getElementById('runT').value = 11
d.getElementById('runOutcome').value = 'Well below full'
submit()
assert.equal(view.state.farmRuns[0].bag, null)
assert.equal(view.state.farmRuns[0].level, null)
assert.match(d.querySelector('.runLog').textContent, /19 Buoyant · 11 Tadpole.*Well below full/)
click('logRun:0')
d.getElementById('deleteRun').click()
submit()
assert.equal(view.state.farmRuns.length, 0)
click('undo')
assert.equal(view.encode(view.decode(view.encode(view.state))), view.encode(view.state))
click('undo')
click('undo')
assert.equal(view.encode(view.state), start)
click('gearSetup')
const gearRow = (q) => d.querySelector('[data-equipment="' + q + '"]')
assert.equal(d.querySelectorAll('#gearOptions .equipRow').length, 17)
assert.match(d.getElementById('gearCount').textContent, /^8 /)
type('gearTerm', 'Melody')
assert.equal(d.querySelectorAll('.equipRow:not([hidden])').length, 4)
d.getElementById('gearOff').click()
assert.match(d.getElementById('gearCount').textContent, /^0 /)
d.getElementById('gearOn').click()
gearRow('Kazoo').querySelector('input').click()
change(gearRow('Whistle').querySelector('select').id, 'Melody')
change('gearCase', '3')
submit()
assert.equal(view.state.caseSize, 3)
assert(view.state.disabledGear.includes('Kazoo'))
assert.equal(view.state.gearRolls.Whistle, 'Melody')
const savedGear = view.encode(view.state)
assert.equal(view.encode(view.decode(savedGear)), savedGear)
click('gearSetup')
assert.equal(gearRow('Kazoo').querySelector('input').checked, false)
assert.equal(gearRow('Whistle').querySelector('select').value, 'Melody')
click('close')
click('buildmenu')
click('blank')
submit()
assert(view.state.disabledGear.includes('Kazoo'))
assert.equal(view.state.caseSize, 3)
click('undo')
assert.equal(view.encode(view.state), savedGear)
click('undo')
assert.equal(view.encode(view.state), start)
console.log(
  'PASS equipment search, bulk toggles, opt-out, optional roll, case size, project persistence and new hive',
)
click('preferCombos')
assert.match(d.querySelector('.pickCombo').textContent, /#1 · Floating Wish/)
assert.match(d.querySelector('.pickCombo').textContent, /62\.2 pts/)
click('close')
click('setup')
assert(!d.getElementById('catch') && !d.getElementById('lobCatch'))
assert.equal(d.getElementById('extraBoost').value, '0')
assert(!d.getElementById('macro').checked)
d.getElementById('macro').click()
assert.match(d.getElementById('macroHint').textContent, /5%/)
change('extraBoost', '1')
change('extraFocus', '2')
submit()
assert.equal(view.state.extraBoost, 1)
assert.equal(view.decode(view.encode(view.state)).extraFocus, 2)
click('preferCombos')
assert.match(d.querySelector('.pickCombo').textContent, /4\.4 pts/)
click('close')
click('undo')
assert.equal(view.encode(view.state), start)
assert.match(d.getElementById('guidedMacroHint').textContent, /60%/)
d.getElementById('guidedMacro').click()
assert(view.state.macro)
assert(view.decode(view.encode(view.state)).macro)
assert.match(d.getElementById('guidedMacroHint').textContent, /5%/)
click('setup')
assert(d.getElementById('macro').checked)
d.getElementById('macro').click()
click('close')
assert(view.state.macro)
click('profile:Red')
assert(view.state.macro)
click('undo')
click('undo')
assert.equal(view.encode(view.state), start)
click('profile:Red')
assert.equal(view.state.profile, 'Red')
assert.equal(view.state.producers.Inferno, 13)
click('chooseGoals')
assert.equal(d.querySelectorAll('.pickGoal').length, 67)
type('abilityTerm', 'haste')
assert.equal(d.querySelectorAll('.pickGoal').length, 1)
d.querySelector('.pickGoal input').click()
type('abilityTerm', 'gifted')
assert(d.querySelectorAll('.pickGoal').length >= 6)
change('abilityFamily', 'Gifted abilities')
assert(d.querySelector('.pickGoal'))
submit()
assert.equal(view.state.producers.Haste, 1)
type('goal0', '')
type('goal0', '5')
assert.equal(view.state.producers.Haste, 5)
click('profile:White')
assert.equal(view.state.producers.Haste, 5)
click('dropTarget:0')
assert(!view.state.producers.Haste)
click('preferCombos')
type('comboTerm', 'HC376')
assert.equal(d.querySelectorAll('.pickCombo').length, 1)
change('pickHC376', 'Require')
submit()
assert.equal(view.state.prefs.HC376, 'Require')
change('guidedMode', 'Fill')
assert.equal(view.state.mode, 'Fill')
change('guidedSize', '40')
submit()
assert.equal(view.state.closed.length, 10)
click('setup')
assert(d.querySelector('#giftWeight'))
submit()
click('inspector:Stats')
assert(d.querySelector('#modal .stats'))
click('close')
click('inspector:Gifted')
click('giftView:All')
assert.equal(d.querySelectorAll('#modal .giftRow').length, 46)
click('close')
click('previewSwitch')
assert(d.querySelector('.guided.previewOnly'))
view.boardClick(0)
assert(d.querySelector('#modal').open)
click('close')
click('previewSwitch')
click('buildmenu')
click('example')
assert.equal(view.encode(view.state), start)
console.log(
  'PASS automatic setup, profile defaults, custom goals, combo priorities, slots, summaries and mobile preview',
)
click('nav:Manual')
assert(d.querySelector('.bh [data-act=reorganise]'))
assert.equal(d.querySelectorAll('.activeCard').length, 6)
assert.match(d.querySelector('#readout .sectionTitle').textContent, /Hive combos.*6/)
assert(!d.querySelector('#readout .activeCard small'))
assert.equal(d.querySelectorAll('.beebtn').length, 46)
click('bee:Fuzzy')
assert(!d.querySelector('[data-act="more"],[data-act="less"]'))
view.boardClick(0)
submit()
assert.equal(view.state.cells[0].b, 'Fuzzy')
click('undo')
assert.equal(view.encode(view.state), start)
assert(!d.querySelector('[data-act="counts"]'))
assert(!('min' in view.state || 'max' in view.state || 'target' in view.state || 'wantGift' in view.state))
click('palette:Abilities')
assert(d.querySelector('.producer'))
assert(!d.querySelector('[data-act="counts"]'))
click('palette:Bees')
click('setup')
submit()
click('undo')
click('recipe:HC478')
click('place:HC478')
view.boardClick(9)
submit()
click('undo')
click('tool:erase')
view.boardClick(2)
assert.equal(view.state.cells[2], null)
assert(!('spares' in view.state))
click('undo')
click('import')
d.getElementById('code').value = start
submit()
submit()
click('nav:Builds')
click('snapshot')
submit()
click('compare:0')
assert.match(d.querySelector('#modal').textContent, /Both layouts use your current/)
click('close')
click('nav:Rankings')
assert.equal(d.querySelectorAll('.rankTable tbody tr').length, 204)
assert.match(d.querySelector('.rankTable tbody').textContent, /Honeybro estimate/)
assert(d.querySelector('[data-act=reviewedCSV]') && d.querySelector('[data-act=rawCSV]'))
assert.equal(d.querySelector('.rankTable tbody tr td').textContent, '1')
click('nav:Manual')
assert(!d.querySelector('[data-act="palette:My bees"]'))
click('palette:Abilities')
assert.equal(d.querySelectorAll('.producer').length, 67)
click('adjustGoal:0')
assert.equal(view.state.producers.Haste, 1)
const field = d.querySelector('#goal0')
field.value = '12'
field.dispatchEvent(new w.Event('input', { bubbles: true }))
assert.equal(view.state.producers.Haste, 12)
click('reduceGoal:0')
assert.equal(view.state.producers.Haste, 11)
click('resetGoals')
assert.equal(Object.keys(view.state.producers).length, 0)
click('profileGoals')
assert.equal(view.state.producers['Inflate Balloons'], 18)
for (let j = 0; j < 5; j++) click('undo')
click('palette:Bees')
click('tool:mutation')
view.boardClick(0)
submit()
click('inspector:Discoveries')
assert(d.querySelector('#hive'))
const id = d.querySelector('#discoveries [data-act^="discover:"]').dataset.act.split(':')[1]
click('discover:' + id)
assert(view.state.discovered.includes(id))
click('inspector:Runes')
click('runeCell:0')
click('runeCell:10')
click('runeCell:20')
assert(d.querySelector('#readout .card[draggable=true]'))
assert(d.querySelector('#hive'))
click('inspector:Active')
click('palette:Combos')
assert.equal(d.querySelectorAll('.placeRow').length, 32)
const filter = d.getElementById('query')
filter.value = 'HC478'
filter.dispatchEvent(new w.Event('input', { bubbles: true }))
assert.equal(d.querySelectorAll('.placeRow').length, 1)
const drag = (el, type) =>
  el.dispatchEvent(
    Object.assign(new w.Event(type, { bubbles: true, cancelable: true }), {
      dataTransfer: { setData() {} },
    }),
  )
const boardNow = view.encode(view.state)
drag(d.querySelector('.placeRow'), 'dragstart')
drag(d.querySelector('[data-i="9"]'), 'dragover')
assert.equal(d.querySelectorAll('.cell.ghost').length, 4)
drag(d.querySelector('[data-i="9"]'), 'drop')
assert(d.querySelector('#detailForm') && d.querySelector('#hive'))
assert.equal(d.querySelectorAll('#proposed use').length, 4)
assert.equal(boardNow, view.encode(view.state))
submit()
assert(!d.querySelector('#modal').open)
click('undo')
assert.equal(boardNow, view.encode(view.state))
click('palette:Bees')
const stored = JSON.parse(fs.readFileSync('data/snapshot.json', 'utf8')).globals
assert.equal(d.querySelectorAll('#symbols [data-art=BEES]').length, 46)
for (const [b, info] of Object.entries(stored.BEES)) {
  const face = d.querySelector('#bee-' + b + ' image')
  assert.equal(face.getAttribute('href'), info.url)
}
const face = d.querySelector('#bee-Buoyant image')
face.dispatchEvent(new w.Event('error'))
assert(face.getAttribute('href').startsWith('data:image/png;base64,'))
const cells = () => Array.from(d.querySelectorAll('#hive .base'), (cell) => cell.getAttribute('fill'))
const colors = cells(),
  byRarity = {
    Mythic: '#bda4ff',
    Event: '#9eea6a',
    Legendary: '#4bf6e0',
    Epic: '#f5d010',
    Rare: '#dcdde4',
    Common: '#ae792f',
  }
assert.deepEqual(
  colors,
  Array.from(view.state.cells, (b) => byRarity[stored.BEES[b.b].rarity]),
)
function hoverSlot(i) {
  const el = d.querySelector('#hive [data-i="' + i + '"]')
  el.dispatchEvent(new w.MouseEvent('mouseover', { bubbles: true, clientX: 70, clientY: 90 }))
  return d.getElementById('tip')
}
const firstCombo = d.querySelector('.activeCard[data-highlight]')
const comboSlot = firstCombo.dataset.highlight.split(',')[0]
const name = firstCombo.querySelector('strong').textContent
assert.equal(hoverSlot(comboSlot).firstChild.textContent, name)
assert.equal(firstCombo.querySelector('.comboTag').textContent, 'A')
assert.equal(d.querySelectorAll('#hive .comboGroup.inCombo').length, 1)
assert.equal(
  d.querySelectorAll('#hive .cell.inCombo').length,
  firstCombo.dataset.highlight.split(',').length,
)
assert.equal(d.querySelector('#hive .comboGroup.inCombo text').textContent, 'A')
assert.equal(d.querySelectorAll('#hive .effectBox').length, 6)
assert.equal(d.querySelectorAll('#hive .leader').length, 6)
assert(d.querySelector('.effectBox.inCombo').textContent.includes(name))
for (const box of d.querySelectorAll('.effectBox')) {
  const stripe = d.querySelector('.comboGroup[data-group="' + box.dataset.group + '"] .combo-border')
  assert.equal(box.querySelector('.effectTitle').getAttribute('fill'), stripe.getAttribute('stroke'))
}
const matched = new Set(
  Array.from(d.querySelectorAll('.activeCard[data-highlight]')).flatMap((card) =>
    card.dataset.highlight.split(','),
  ),
)
const freeSlot = view.state.cells.findIndex((x, i) => x && !matched.has(String(i)))
assert(!hoverSlot(freeSlot).querySelector('strong'))
click('effects')
assert(!d.querySelector('.effectBox'))
assert.equal(d.querySelectorAll('#hive .combo-border').length, 6)
click('effects')
assert.equal(d.querySelectorAll('#hive .effectBox').length, 6)
console.log('PASS colour-matched combo labels, leaders, hover and independent toggle')
click('lines')
assert.deepEqual(cells(), colors)
assert(!d.querySelector('#hive .combo-border'))
assert(!d.querySelector('#hive .comboMark'))
assert(!d.querySelector('#hive .leader'))
assert.equal(hoverSlot(comboSlot).firstChild.textContent, name)
click('lines')
assert.deepEqual(cells(), colors)
click('setup')
assert(d.querySelector('#detailForm') && d.querySelector('#hive'))
submit()
let plan
const run = new Function(
  'postMessage',
  code.split('\n// PORTABLE\n')[0] + '\nworkerHandler({data:{id:1,hash:DATA.hash,state:example()}})',
)
run((x) => {
  if (x.result) plan = x.result
})
assert(plan.candidates.length > 0)
let job
w.Worker = class {
  constructor() {
    job = this
  }
  postMessage(e) {
    this.request = e
  }
  terminate() {
    this.stopped = true
  }
}
w.URL.createObjectURL = () => 'blob:simulated'
w.URL.revokeObjectURL = () => {}
click('inspector:Gifted')
click('giftView:All')
assert(!d.querySelector('[data-act="counts"]'))
assert(!d.body.textContent.includes('Require gifts'))
assert.equal(d.querySelectorAll('.giftRow').length, 46)
assert.equal(d.querySelectorAll('.giftTable tbody tr').length, 46)
click('setup')
type('depth', '73')
d.querySelector('#giftWeight').value = 150
submit()
assert.equal(view.state.depth, 73)
assert.equal(view.decode(view.encode(view.state)).depth, 73)
assert.equal(view.state.giftWeight, 150)
click('undo')
// This fixture exercises single-slot improvements on a hive already meeting its goals.
click('palette:Abilities')
click('resetGoals')
const original = view.encode(view.state)
click('inspector:Gifted')
click('substitutions')
assert(job.request.substitutions)
const execute = new Function(
  'postMessage',
  'request',
  code.split('\n// PORTABLE\n')[0] + '\nworkerHandler({data:request})',
)
execute((m) => job.onmessage({ data: m }), job.request)
assert(d.querySelector('#detailForm .giftChanges'))
assert(d.querySelector('#detailForm').textContent.includes('Review gifted swap'))
assert.equal(view.encode(view.state), original)
click('discard')
click('arrange')
assert(d.getElementById('running'))
job.onmessage({ data: { id: job.request.id, result: plan } })
assert(d.querySelector('#detailForm') && d.querySelector('.review'))
assert.equal(view.encode(view.state), original)
click('discard')
assert.equal(view.encode(view.state), original)
click('nav:Planner')
click('profileGoals')
const beforeAuto = view.encode(view.state)
click('arrange')
assert(d.getElementById('finishSearch').hidden)
const runningJob = job
job.onmessage({ data: { id: job.request.id, champion: plan.candidates[0] } })
assert(!d.getElementById('finishSearch').hidden)
click('finishSearch')
assert(runningJob.stopped)
assert.equal(view.encode(view.state), beforeAuto)
assert.equal(view.encode(view.current), view.encode(plan.candidates[0].state))
click('discard')
runningJob.onmessage({ data: { id: runningJob.request.id, result: plan } })
assert(!d.querySelector('.guidedResult'))
console.log('PASS early finish previews a valid build without applying or accepting stale replies')
click('arrange')
assert(d.querySelector('#running'))
assert(job.request.state.producers['Inflate Balloons'] === 18)
execute((m) => job.onmessage({ data: m }), job.request)
assert(d.querySelector('.guidedResult .planChoices'))
assert.equal(
  d.querySelectorAll('#hive .comboMark').length,
  d.querySelectorAll('#hive .cell:not([data-member="-1"])').length,
)
const wishText = [...d.querySelectorAll('#hive #callouts .effectBox')]
  .map(card => [...card.querySelectorAll('text')].map(line => line.textContent).join(' '))
  .find(text => text.includes('Floating Wish'))
assert.match(wishText, /\+10% Capacity.*Shooting Star/)
const bestPick = d.querySelector('.guidedResult .rankedPick')
assert.match(d.querySelector('.pointsDetail').textContent, /combo pts .* gifted pts/)
assert.match(d.querySelector('.pointsDetail').textContent, /shooting stars/)
assert.equal(bestPick.dataset.pick, 'HC340')
assert.match(bestPick.textContent, /Floating Wish/)
assert.match(bestPick.textContent, /Ability Rate/)
assert.match(bestPick.textContent, /62\.2 pts/)
assert.equal(bestPick.dataset.highlight.split(',').length, 4)
for (const i of bestPick.dataset.highlight.split(',')) {
  const tip = hoverSlot(i)
  assert.equal(tip.firstChild.textContent, 'Floating Wish')
  assert(tip.lastChild.textContent.includes(view.current.cells[i].b))
}
view.boardClick(+bestPick.dataset.highlight.split(',')[0])
assert.match(d.getElementById('modal').textContent, /Floating Wish/)
click('close')
console.log('PASS combo name above bee details, free slots, hidden outlines and tap preview')
click('inspector:Active')
const report = d.querySelector('#modal')
assert(!/Possible combos|Active combos/.test(report.textContent))
const wishCard = report.querySelector('[data-combo="HC340"]')
assert.match(wishCard.querySelector('small').textContent, /Ability Rate mutation/)
const wishBees = bestPick.dataset.highlight.split(',').map((i) => view.current.cells[+i])
assert(wishBees.every((x) => x.g === true))
assert.equal(
  wishCard.querySelector('small').textContent.includes('gifted'),
  wishBees.some((x) => !!x.planG),
)
assert([...report.querySelectorAll('[data-combo] small')].some((x) => x.textContent.includes('gifted')))
assert.equal(
  report.querySelectorAll('.sectionTitle')[0].querySelector('span').textContent,
  d.querySelectorAll('.rankedPick').length.toString(),
)
click('close')
console.log('PASS unified Hive combos list, planned traits and confirmed matches')
console.log('PASS Astra score controls, top Blue recipe and preview of all four mutations')
assert(d.querySelector('.guidedResult .gearSummary .equipMatch'))
assert.match(d.querySelector('.guidedResult .gearSummary').textContent, /Melody/)
assert.match(d.querySelector('.guidedResult .gearSummary').textContent, /Planned/)
assert.equal(view.encode(view.state), beforeAuto)
assert.equal(d.querySelectorAll('.goalResult').length, 3)
if (d.querySelector('[data-act="candidate:1"]')) click('candidate:1')
click('review')
assert(d.querySelector('#modal .giftChanges'))
click('close')
const candidate = view.encode(view.current)
click('apply')
assert.equal(view.encode(view.state), candidate)
if (view.state.cells.filter((x) => x?.q).length > 1) {
  click('gearSetup')
  type('gearCase', '1')
  assert.match(d.getElementById('gearWarning').textContent, /unequip/)
  submit()
  assert.equal(view.state.cells.filter((x) => x?.q).length, 1)
  click('undo')
  assert.equal(view.encode(view.state), candidate)
}
click('gearSetup')
d.getElementById('gearOff').click()
assert.match(d.getElementById('gearWarning').textContent, /unequip/)
submit()
assert(!view.state.cells.some((x) => x?.q))
assert.equal(view.state.disabledGear.length, 17)
click('undo')
assert.equal(view.encode(view.state), candidate)
click('undo')
assert.equal(view.encode(view.state), beforeAuto)
click('undo')
assert.equal(view.encode(view.state), original)
click('toggleGift:Basic')
click('toggleGift:Buoyant')
click('toggleGift:Buoyant')
click('labSettings')
type('lab_high', '17')
submit()
const tripStart = view.encode(view.state)
click('compareBalloons')
assert(job.request.compareBalloons)
click('stop')
assert.equal(view.encode(view.state), tripStart)
click('compareBalloons')
execute((m) => job.onmessage({ data: m }), job.request)
assert.equal(d.querySelectorAll('button.labRow').length, 2)
assert.equal(view.encode(view.state), tripStart)
click('candidate:1')
assert.equal(view.current.producers['Inflate Balloons'], 17)
assert(d.querySelector('.labReport'))
assert.match(d.querySelector('.requiredReport').textContent, /Basic/)
assert.match(d.querySelector('.preferredReport').textContent, /Buoyant/)
assert.match(d.querySelector('.preferredReport').textContent, /1 \/ 1/)
assert.deepEqual([...view.current.preferredGifts], ['Buoyant'])
assert(view.current.cells.some((x) => x?.b === 'Basic' && x.g === true))
click('apply')
assert.equal(view.state.producers['Inflate Balloons'], 17)
click('undo')
assert.equal(view.encode(view.state), tripStart)
click('undo')
click('undo')
click('undo')
click('undo')
assert.equal(view.encode(view.state), original)
console.log(
  'PASS Balloon Lab observation log, stats, required Basic, comparison, cancel, preview, apply and undo',
)
click('nav:Manual')
console.log('PASS automatic build, candidate selection, comparison, apply and undo')
w.matchMedia = () => ({ matches: true })
click('sheet:Combos')
assert(d.querySelector('.work.Combos #beelist'))
click('palette:Abilities')
assert(d.querySelector('.work.Bees .producer'))
click('tool:mutation')
view.boardClick(0)
assert(d.querySelector('.work.Active #detailForm'))
click('closeDetail')
click('sheet:Active')
click('inspector:Discoveries')
assert(d.querySelector('.work.Active #discoveries'))
assert.equal(view.encode(view.state), original)
console.log('PASS simulated worker candidate review and discard, small-screen panel switching')
console.log(
  'PASS bundled script, palette, ability-only setup, pattern, undo, project import, saved comparison, abilities, catalogue, rune, worker messages',
)
console.log(
  'PASS face URLs and cached fallback, rarity fills, outline toggle, drag and drop, in-page ability targets, optimiser and discovery, raw rankings',
)
w.close()

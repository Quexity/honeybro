const $ = (id) => document.getElementById(id),
  esc = (v) =>
    String(v ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    )
const btn = (act, label = '', ic = '', cls = '', title = '', extra = '') =>
  `<button type="button" class="${cls}" data-act="${esc(act)}" ${title ? `aria-label="${esc(title)}" title="${esc(title)}"` : ''} ${extra}>${ic ? icon(ic) : ''}${label}</button>`
const ib = (act, ic, title, cls = '', disabled = false) =>
  btn(act, '', ic, 'icon ' + cls, title, disabled ? 'disabled' : '')
const opts = (items, v) =>
  items.map((k) => `<option ${k === v ? 'selected' : ''}>${esc(k)}</option>`).join('')
const select = (id, items, v, title = '') =>
  `<select aria-label="${esc(title || id)}" id="${id}">${opts(items, v)}</select>`
const label = (text, field) => `<label>${text}${field}</label>`
const num = (id, v, min = 0, max = 50) =>
  `<input type="number" id="${id}" min="${min}" max="${max}" value="${v ?? ''}">`
const toggle = (id, v, text) =>
  `<label class="line"><input type="checkbox" id="${id}" ${v ? 'checked' : ''}>${text}</label>`
const search = (id, value, ph) =>
  `<div class="search">${icon('search', 17)}<input type="search" id="${id}" placeholder="${ph}" aria-label="${ph}" value="${esc(value)}"></div>`
const summary = (n) =>
  Object.entries(n)
    .filter(([b, k]) => k)
    .map(([b, k]) => (k > 1 ? k + '× ' + b : b))
    .join(', ')
const effect = (c) => c.effect.replaceAll('\n', ' · ')
const reward = (c) => c.reward.Amount + '× ' + c.reward.Type.replace(/([a-z])([A-Z])/g, '$1 $2')
const sign = (n) => (n > 0 ? '+' + n : String(n))
const tab = (act, title, flag, ic = '') =>
  btn(act, title, ic, flag ? 'on' : '', '', `aria-pressed="${flag}"`)
function starter() {
  const t = example()
  t.producers = suggestedProducers(t.profile, size(t))
  return t
}
let state = starter(),
  s = state,
  archive = [],
  back = [],
  ahead = [],
  persist = true,
  savedBefore = null
let guided = true,
  previewOnly = false,
  guidedZoom = 1
let page = 'Planner',
  palette = 'Bees',
  inspector = 'Active',
  query = '',
  cq = '',
  filter = 'All colours',
  sort = 'Best fit',
  facet = 'All combos',
  sheet = '',
  tool = 'move',
  paint = '',
  from = null,
  pattern = '',
  zoom = 1,
  lines = true,
  focus = 0,
  full = false,
  individual = false
let result = null,
  option = 0,
  worker = null,
  request = 0,
  revision = 0,
  notice,
  modalAction,
  drag = null,
  sourceView = false,
  rune = [],
  inspect,
  suggestedLimit = 24
const navs = { Planner: 'wand-sparkles', Manual: 'paintbrush', Builds: 'folder-open', Rankings: 'trophy' }
const navLabels = {
  Planner: 'Build for me',
  Manual: 'Manual builder',
  Builds: 'Builds',
  Rankings: 'Rankings',
}
const autoView = () => page === 'Planner' && guided
try {
  const old = localStorage.getItem('hcp2'),
    legacy = localStorage.getItem('hive')
  if (old) state = validate(JSON.parse(old))
  else if (legacy) state = legacyState(legacy)
  archive = JSON.parse(localStorage.getItem('hcp-builds') || '[]').map(validate)
  savedBefore = JSON.parse(localStorage.getItem('hcp-backup') || 'null')
} catch {
  persist = false
}
function save() {
  try {
    localStorage.setItem('hcp2', JSON.stringify(state))
    localStorage.setItem('hcp-builds', JSON.stringify(archive))
    if (savedBefore) localStorage.setItem('hcp-backup', JSON.stringify(savedBefore))
    persist = true
  } catch {
    persist = false
  }
}
function toast(msg) {
  clearTimeout(notice)
  $('toast').textContent = msg
  $('toast').classList.add('show')
  notice = setTimeout(() => $('toast').classList.remove('show'), 3800)
}
function closeModal() {
  if ($('modal').open) $('modal').close()
  $('modal').replaceChildren()
  modalAction = null
}
function modal(title, html, action, ok = 'Save', wide = false) {
  $('modal').className = wide ? 'wide' : ''
  $('modal').innerHTML =
    `<form id="form"><div class="row mh"><h2>${esc(title)}</h2>${ib('close', 'x', 'Close')}</div><section>${html}</section>${action ? `<div class="mf">${btn('close', 'Cancel', '', 'outline')}<button class="primary" type="submit">${ok}</button></div>` : ''}<div role="alert" id="error"></div></form>`
  modalAction = action
  if (!$('modal').open) $('modal').showModal()
  $('modal').scrollTop = 0
}
function resetSelection() {
  tool = 'move'
  paint = ''
  from = null
  pattern = ''
  drag = null
}
function commit(next, msg, reset = true) {
  validate(next)
  if (worker || result) {
    stop()
    toast('Previous search discarded because the hive changed.')
  }
  savedBefore = state
  back.push(state)
  if (back.length > 80) back.shift()
  state = next
  ahead = []
  revision++
  if (reset) resetSelection()
  closeModal()
  save()
  render()
  if (msg) toast(msg)
}
function edit(fn, msg, reset) {
  const next = copy(state)
  fn(next)
  commit(next, msg, reset)
}
function header() {
  return `<header><div class="frame head"><button class="brand" data-act="nav:Planner">${logo}Honeybro</button><nav>${Object.entries(
    navs,
  )
    .map(([p, ic]) =>
      tab('nav:' + p, navLabels[p], (page === 'Planner' && !guided ? 'Manual' : page) === p, ic),
    )
    .join(
      '',
    )}</nav><div class="right line"><span class="saveMsg">${icon(persist ? 'circle-check' : 'triangle-alert', 16)}${persist ? 'Saved locally' : 'Export to keep'}</span>${ib('settings', 'settings', 'Settings and data')}${ib('menu', 'menu', 'Navigation', 'mobile')}</div></div></header>`
}
function toolbar() {
  return `<div class="toolbar line"><button data-act="buildmenu" class="project"><span class="hue ${color(s)}">${icon('hexagon', 21)}</span><span>${esc(s.name)}</span>${icon('chevron-down', 16)}</button>
 <div class="seg">${['Build', 'Fill', 'Reorder'].map((v, j) => tab('mode:' + v, v, v === s.mode, ['hammer', 'paintbrush', 'shuffle'][j])).join('')}</div>
 <button data-act="slots" class="line slots">${icon('layers')}${size(s)} slots ${icon('chevron-down', 15)}</button>
 <div class="right line tools"><span class="io line">${btn('import', 'Import', 'upload')}${btn('export', 'Export', 'download')}</span>${btn('setup', '<span>Optimiser</span>', 'sliders-horizontal', 'outline optBtn', 'Optimiser settings')}${btn(worker ? 'stop' : 'arrange', worker ? 'Cancel' : 'Arrange', worker ? 'x' : 'wand-sparkles', 'primary')}</div></div>`
}
function paletteBody() {
  if (palette === 'Combos') return placementList()
  if (palette === 'Abilities') return abilitiesPanel()
  let n = counts(s)
  return (
    Object.keys(rarity)
      .map((k) => {
        const a = names.filter(
          (b) =>
            bees[b].rarity === k &&
            (filter === 'All colours' || bees[b].color === filter || (filter === 'In hive' && n[b])) &&
            (b + ' ' + k + ' ' + bees[b].color).toLowerCase().includes(query.toLowerCase().trim()),
        )
        return !a.length
          ? ''
          : `<div class="group" style="--rar:${rarity[k]}"><h4><i></i>${k} <span>${a.length}</span></h4><div class="tiles">${a.map((b) => btn('bee:' + b, `<span class="tile">${avatar(b)}${n[b] ? `<small>${n[b]}</small>` : ''}</span>${b}`, '', 'beebtn ' + (paint === b ? 'selected' : ''), b + ' · ' + (n[b] || 0) + ' in hive · ' + gift[b], `draggable="true" data-bee="${b}"`)).join('')}</div></div>`
      })
      .join('') || '<p class="muted pad">No matching bees.</p>'
  )
}
function card(c, h = null, col = '', details = '', action = 'recipe') {
  return `<button class="card ${h ? 'activeCard' : ''}" style="--accent:${col || '#9b9282'}" data-act="${action}:${c.id}" data-highlight="${h ? h.cells.join(',') : ''}" data-combo="${c.id}" draggable="true">
 ${thumb(c, col || '#a68c61')}<span class="grow">${h ? comboTag(active().indexOf(h)) : ''}<strong>${esc(c.name)}${s.prefs[c.id] ? icon(s.prefs[c.id] === 'Avoid' ? 'lock' : 'pin', 14) : ''}</strong><span class="effect">${esc(effect(c))}</span>${details ? `<small>${details}</small>` : ''}</span>${icon('chevron-right', 16)}</button>`
}
function matchQuery(c, q) {
  let text = [c.id, c.name, c.effect, c.mutation, ...Object.keys(c.needs), reward(c)]
    .join(' ')
    .toLowerCase()
  const mult = q.match(/^(\d+)\s+([a-z]+)$/i)
  return mult
    ? Object.entries(c.needs).some(
        ([b, n]) => n >= +mult[1] && b.toLowerCase().startsWith(mult[2].toLowerCase()),
      )
    : q
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .every((k) => text.includes(k))
}
function recommendations() {
  const list = combos
    .filter(
      (c) =>
        (s.mut || !c.mutation) &&
        !inspect.d.selected.some((h) => h.id === c.id) &&
        s.prefs[c.id] !== 'Avoid',
    )
    .map((c) => fit(c, s))
    .filter((f) => f.value > 0)
    .sort((a, b) => b.overall - a.overall)
  const cards = list
    .slice(0, suggestedLimit)
    .map((f) =>
      card(
        f.c,
        null,
        '',
        f.fit +
          '% fit · ' +
          f.missing.length +
          ' missing · ' +
          f.traits.length +
          ' traits' +
          (f.giftGain ? ' · +' + f.giftGain + ' gifted' : ''),
      ),
    )
    .join('')
  return (
    '<div class="stack">' +
    (cards || 'No matching suggestions.') +
    (list.length > suggestedLimit ? btn('suggestMore', 'More suggestions', 'plus', 'outline') : '') +
    '</div>'
  )
}
function stats() {
  return `<div class="stack stats">${giftSummaryRequired(s)}${labSummary(s, inspect.d)}<h3>Plan score <strong>${inspect.total}</strong></h3>${Object.entries(
    inspect.parts,
  )
    .map(([k, v]) => `<div class="row">${k}<b>${sign(+v.toFixed(1))}</b></div>`)
    .join(
      '',
    )}<p class="muted">Points assume planned traits are complete. Producer targets set minimums. Gifted preferences guide close choices without adding points. These estimates do not predict honey per hour.</p>
 ${btn('setup', 'Edit assumptions', 'sliders-horizontal', 'outline')}<h3>Combo effects</h3>
 ${
   active()
     .map(
       (h) =>
         `<div><b>${esc(byId[h.id].name)} · ${sign(h.value)} pts</b>${h.reason ? `<small> · ${esc(h.reason)}</small>` : ''}${byId[h.id].lines.map((r) => `<p>${esc(r.raw)} <small>· ${r.op === 'unknown' ? 'Unmodelled' : r.op === 'trigger' ? 'Conditional' : r.op === 'capDelta' ? 'Cap' : r.op === 'multiply' ? 'Multiplier' : 'Additive'}</small></p>`).join('')}</div>`,
     )
     .join('') || 'No matched effects.'
 }
 ${btn('estimate', 'Explore a stat change', 'chart-column', 'outline')}<h3>Ability producers</h3>
 ${btn('palette:Abilities', goalSummary(s, inspect.cov), 'zap', 'outline')}
 ${skillNames
   .filter((k) => inspect.cov[k] || s.producers[k])
   .map(
     (k) =>
       `<div class="row">${k}<b>${inspect.cov[k] || 0}${s.producers[k] ? ' / ' + s.producers[k] : ''}</b></div>`,
   )
   .join('')}
 <p class="muted">Counts include equipped abilities. Uptime varies.</p>
 ${btn('inspector:Gifted', 'Check gifted coverage', 'star', 'outline')}<h3>Gifted bonuses · ${inspect.gs.length}</h3>${inspect.gs
   .sort()
   .map((b) => `<div><b>${b} · ${sign(giftPoints(s, b))} pts</b> · ${esc(gift[b])}</div>`)
   .join('')}
 ${gearSummary(s)}<h3>Beequip rolls</h3>${
   occupied(s)
     .filter((x) => x.q)
     .map(
       (b) =>
         `<p><b>${gearImage(b.q)} ${b.b} · ${esc(b.q)}</b><br>${gear[b.q].stats.map((r, j) => esc(r.kind + ' · ' + r.stat + (r.fixed ? '' : ' ' + (b.qd?.s[j] ?? '?') + (r.pct ? '%' : '')))).join('<br>')}</p>`,
     )
     .join('') || 'No beequips assigned.'
 }</div>`
}
const active = () => (sourceView ? inspect.d.raw : inspect.d.selected)
function comboChecks(t, h) {
  const c = byId[h.id],
    groups = new Map()
  h.cells.forEach((i, k) => {
    const bee = t.cells[i],
      needs = []
    if (c.slots[k].gifted && (bee.g == null || bee.planG)) needs.push('gifted')
    if (c.mutation && (!bee.m || bee.planM)) needs.push(c.mutation + ' mutation')
    if (c.level > 1 && !bee.level) needs.push('level ' + c.level + '+')
    if (!needs.length) return
    const key = needs.join(' + ')
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(bee.b)
  })
  return Array.from(groups, ([traits, bees]) => summary(count(bees)) + ' · ' + traits)
}
function comboCheckText(t, h) {
  const checks = comboChecks(t, h)
  return checks.length ? 'Check ' + checks.join(' / ') : ''
}
function activeList() {
  const list = active(),
    blocked = [...inspect.d.selected, ...inspect.d.blocked].filter(
      (h) => !list.some((x) => x.id === h.id && x.cells === h.cells),
    )
  const section = (label, hits) =>
    !hits.length
      ? ''
      : `<div class="sectionTitle">${label}<span>${hits.length}</span></div>${hits.map((h) => card(byId[h.id], h, accents[list.indexOf(h) % accents.length], label === 'Conflicts' ? h.cells.map(coord).join('  ') : esc(comboCheckText(s, h)))).join('')}`
  return `<div class="stack">${inspect.d.diff ? btn('arbitrate', sourceView ? 'Source order · Show plan' : 'Plan differs · Show source order', 'info', 'soft') : ''}
 ${section('Hive combos', list)}
 ${!list.length ? `<div class="empty">${icon('boxes', 36)}<h3>No combos in this hive</h3><p>Place bees in a matching pattern or arrange your hive.</p>${btn('inspector:Suggested', 'Find combos', 'search', 'outline')}</div>` : ''}
 ${section('Conflicts', blocked)}</div>`
}
function outlines() {
  if (!lines) return ''
  return active()
    .map((h, k) => {
      const d = h.cells
        .map((i) => {
          const [x, y] = xy(i)
          const shared = hexPoints.map(([u, v], j) => {
            const [a, b] = hexPoints[(j + 1) % 6]
            return h.cells.some((l) => {
              const [cx, cy] = xy(l)
              return Math.hypot(cx - x - 32 * (u + a), cy - y - 32 * (v + b)) < 0.1
            })
          })
          // Extend inset edges to meet at the inside corners of a group.
          return hexPoints
            .map(([u, v], j) => {
              if (shared[j]) return ''
              const [a, b] = hexPoints[(j + 1) % 6]
              const start = shared[(j + 5) % 6] ? 1.8 : 0,
                end = shared[(j + 1) % 6] ? 1.8 : 0
              return `M${x + u * 28.4 + (u - a) * start} ${y + v * 28.4 + (v - b) * start}L${x + a * 28.4 + (a - u) * end} ${y + b * 28.4 + (b - v) * end}`
            })
            .join('')
        })
        .join('')
      const stripe = accents[k]
      const tags = h.cells
        .map((i) => {
          const [x, y] = xy(i)
          return `<g class="comboMark" transform="translate(${x + 11} ${y - 15})"><circle r="7.3" fill="#111827" stroke="${stripe}" stroke-width="1.5"/><text fill="white" font-family="Arial,sans-serif" font-size="10" font-weight="bold" text-anchor="middle" y="3.4">${comboLetter(k)}</text></g>`
        })
        .join('')
      return `<g class="comboGroup" data-group="${k}" stroke-linecap="round"><path d="${d}" fill="none" stroke="#111827" stroke-width="6.6"/><path class="combo-border" d="${d}" stroke="${stripe}" stroke-width="3.3" fill="none" />${tags}</g>`
    })
    .join('')
}
function slotCombo(i) {
  const hit = active().find((h) => h.cells.includes(i))
  return hit ? byId[hit.id].name : ''
}
function boardSVG() {
  const map = comboMap()
  return `<svg id="hive" viewBox="${map.view}" aria-label="Hive slots">${grid
    .map(({ i, c, r }) => {
      const b = s.cells[i],
        off = s.closed.includes(i),
        lock = s.locked.includes(i),
        [x, y] = xy(i)
      const fill = off ? '#eeeee9' : b ? rarity[bees[b.b].rarity] : '#fffae8'
      const combo = b ? slotCombo(i) : ''
      const marked = lines && combo
      const tip = `${c},${r} · ${off ? 'Closed' : b ? b.b + (b.g ? ' ★' : '') + (b.m ? ' · ' + b.m : '') + (b.level ? ' · Lv ' + b.level : '') + (b.q ? ' · ' + b.q : '') : 'Empty'}${lock ? ' · Locked' : ''}`
      return `<g data-i="${i}" role="button" tabindex="${i === focus ? 0 : -1}" data-member="${marked ? active().findIndex((h) => h.cells.includes(i)) : -1}" data-slot-label="${esc(tip)}" aria-label="${esc(combo ? combo + ' · ' + tip : tip)}" class="cell ${from === i ? 'sel' : ''} ${off ? 'off' : ''}" transform="translate(${x} ${y})">
  <polygon class="base" points="${points(0, 0, 30.7)}" fill="${fill}" stroke="${off ? '#d4d5d3' : '#ac8a48'}" stroke-width="1.6"/>
  ${
    b
      ? `<use href="#bee-${b.b}" x="-18" y="-18" width="36" height="36" ${marked ? 'transform="translate(0 1) scale(.9)"' : ''}/>${b.g ? `<path transform="translate(${marked ? -19 : -21} ${marked ? -22 : -26.5}) scale(.65)" d="${star}" stroke="#925a0e" stroke-width="1.5" fill="${b.planG || b.g === null ? 'white' : '#ffc928'}"/>` : ''}
  ${
    b.m
      ? `<rect x="0" y="11" width="16" height="12" rx="3" fill="#564284"/><text x="8" y="20" fill="white" text-anchor="middle" font-size="8" font-weight="800">${b.m
          .split(' ')
          .map((w) => w[0])
          .join('')}</text>`
      : ''
  }${b.q ? `<circle cx="-10" cy="14" r="7.5" fill="#fff" stroke="#514238"/><use href="#gear-${itemNames.indexOf(b.q)}" x="-17" y="7" height="14" width="14"/>` : ''}`
      : `<text y="6" text-anchor="middle" fill="#a49979" font-size="18">${off ? '×' : '+'}</text>`
  }
 ${lock ? '<g transform="translate(-7 -25) scale(.55)"><circle cx="12" cy="12" r="13" fill="#293043"/><g fill="none" stroke="white" stroke-width="2">' + icons.lock + '</g></g>' : ''}</g>`
    })
    .join('')}<g pointer-events="none">${outlines()}</g><g id="callouts">${map.html}</g></svg>`
}
function reorganiseButton() {
  if (result || worker) return ''
  return btn('reorganise', 'Reorganise', '', 'outline tidyHive',
    'Reorganise by packing combos below free bees grouped by rarity. Locked slots stay put.')
}

// Translate connected matches as rigid pieces, including any shared bees.
function packCombos(hive) {
  const d = detect(hive)
  const groups = []
  for (const hit of [...d.selected, ...d.blocked]) {
    const group = new Set(hit.cells)
    for (let j = groups.length - 1; j >= 0; j--) {
      if (groups[j].some(i => group.has(i))) {
        groups[j].forEach(i => group.add(i))
        groups.splice(j, 1)
      }
    }
    groups.push([...group])
  }
  if (!groups.length) return hive
  const locked = new Set(hive.locked)
  const unavailable = new Set([...hive.closed, ...hive.locked])
  const members = new Set(groups.flat())
  const bits = all.map(i => 1n << BigInt(i))
  const maskOf = cells => cells.reduce((m, i) => m | bits[i], 0n)
  // Low rows first. Penalise protruding cells that split the free-bee section.
  const height = cells => sum(cells.map(i => grid[i].r ** 2))
  const pieces = groups.map(from => {
    const anchor = grid[from[0]]
    const targets = from.some(i => locked.has(i)) ? [from] : grid.map(p =>
      from.map(i => at(grid[i].c + p.c - anchor.c, grid[i].up + p.up - anchor.up)))
      .filter(to => to.every(i => i !== undefined && !unavailable.has(i)))
    return targets.map(to => ({ from, to, mask: maskOf(to), cost: height(to) }))
  }).sort((a,b) => a.length - b.length || b[0].from.length - a[0].from.length)
  // Keep several hundred distinct partial boards so later shapes can fill gaps.
  let beam = [{ mask: 0n, cost: 0 }]
  for (const choices of pieces) {
    const boards = new Map()
    for (const parent of beam) {
      for (const move of choices) {
        if (parent.mask & move.mask) continue
        const mask = parent.mask | move.mask
        if (!boards.has(mask)) boards.set(mask, { mask, parent, move, cost: parent.cost + move.cost })
      }
    }
    beam = [...boards.values()].sort((a,b) => a.cost - b.cost).slice(0, 600)
  }

  // Check identity, not just recipe count. A new neighbour can trigger a recipe.
  const signature = (layout, detected) => JSON.stringify(
    [detected.selected, detected.raw, detected.blocked].map(list =>
      list.map(h => JSON.stringify([h.id, h.cells.map(i => layout.cells[i].id)])).sort()))
  const expected = signature(hive, d)
  const free = all.filter(i => !unavailable.has(i) && !members.has(i) && hive.cells[i])
    .map(i => hive.cells[i]).sort(compareFreeBees)
  const space = all.filter(i => !unavailable.has(i)).sort((a,b) => grid[a].r - grid[b].r || b - a)
  const originalCost = height([...members])
  for (const board of beam.slice(0, 60)) {
    if (board.cost >= originalCost) break
    const cells = hive.cells.slice()
    for (const i of space) cells[i] = null
    for (let node = board; node.move; node = node.parent) {
      const { from, to } = node.move
      to.forEach((i,j) => { cells[i] = hive.cells[from[j]] })
    }
    let n = free.length
    for (const i of space) if (!cells[i] && n) cells[i] = free[--n]
    const layout = { ...hive, cells }
    if (signature(layout, detect(layout)) === expected) return layout
  }
  return hive
}

function compareFreeBees(a, b) {
  const order = Object.keys(rarity)
  return order.indexOf(bees[a.b].rarity) - order.indexOf(bees[b.b].rarity) || a.b.localeCompare(b.b)
}

function reorganiseHive(hive) {
  const packed = packCombos(hive)
  if (packed !== hive) return packed
  const matches = (d) => [...d.selected, ...d.blocked]
  const original = matches(detect(hive))
  const fixed = new Set([...hive.locked, ...hive.closed, ...original.flatMap((h) => h.cells)])
  const slots = grid.filter(({ i }) => hive.cells[i] && !fixed.has(i))
    .sort((a, b) => b.r - a.r || a.c - b.c).map(({ i }) => i)
  const compare = compareFreeBees
  const next = { ...hive, cells: hive.cells.slice() }
  const sorted = slots.map((i) => hive.cells[i]).sort(compare)
  slots.forEach((i, j) => { next.cells[i] = sorted[j] })
  // All original matches are pinned, so only additional recipes can change the set.
  const safe = () => matches(detect(next)).length === original.length
  if (!safe()) {
    next.cells = hive.cells.slice()
    // If sorting formed a recipe, take only swaps that improve order safely.
    for (const [index, i] of slots.entries()) {
      const options = slots.slice(index + 1).filter((j) => compare(next.cells[j], next.cells[i]) < 0)
        .sort((a, b) => compare(next.cells[a], next.cells[b]))
      for (const j of options) {
        const old = next.cells[i]
        next.cells[i] = next.cells[j]
        next.cells[j] = old
        if (safe()) break
        next.cells[j] = next.cells[i]
        next.cells[i] = old
      }
    }
  }
  return slots.some((i) => hive.cells[i] !== next.cells[i]) ? next : null
}

function board() {
  const tools = [
    ['move', 'mouse-pointer-2', 'Select or move'],
    ['paint', 'paintbrush', 'Paint bee'],
    ['erase', 'eraser', 'Erase bee'],
    ['gift', 'star', 'Toggle gifted'],
    ['mutation', 'dna', 'Edit traits and equipment'],
    ['lock', 'lock-keyhole', 'Lock slot'],
    ['mask', 'hexagon', 'Edit slot mask'],
  ]
  return `<main class="pane board"><div class="bh row"><h2>Hive layout</h2><span class="pill">${occupied(s).length} / ${size(s)} bees</span><div class="right line">${reorganiseButton()}${ib('undo', 'undo-2', 'Undo', '', !back.length)}${ib('redo', 'redo-2', 'Redo', '', !ahead.length)}<i></i>${ib('expand', full ? 'minimize' : 'maximize', 'Toggle full board')}</div></div>
 <div class="canvas"><div class="pan" id="pan"><div class="scale" style="--z:${zoom}">${boardSVG()}</div></div>
 <div class="toolbox">${tools.map(([k, ic, t]) => ib('tool:' + k, ic, t, tool === k ? 'on' : '')).join('')}</div>
 <div class="zoom">${labelToggle()}${ib('zoomin', 'plus', 'Zoom in')}${ib('fit', 'scan', 'Fit board')}${ib('zoomout', 'minus', 'Zoom out')}</div></div>
 ${worker ? '<div class="run" role="status" id="running">Checking constraints…</div>' : result ? reviewBar() : pattern || paint || from !== null || tool !== 'move' ? `<div class="run">${pattern ? 'Place ' + esc(byId[pattern].name) : paint ? 'Paint ' + paint : from !== null ? esc(s.cells[from]?.b) + ' · Choose destination' : tools.find((k) => k[0] === tool)?.[2]} ${ib('deselect', 'x', 'Cancel tool')}</div>` : ''}
 <div class="legend line"><span><svg width="17" height="17" viewBox="0 0 24 24"><path d="${star}" fill="#ffc637" stroke="#9e6914"/></svg>Gifted</span><span>${icon('lock-keyhole', 15)}Locked</span><button class="right" data-act="lines">${icon(lines ? 'eye' : 'eye-off', 16)}Combo outlines <i class="switch ${lines ? 'checked' : ''}"></i></button></div></main>`
}
function reviewBar() {
  return `<div class="run review">${ib('discard', 'x', 'Discard preview')}<b>${option === -1 ? 'Original' : 'Preview ' + (option + 1)}</b>${btn('review', 'Compare', '', 'outline')}${btn('apply', 'Apply', 'check', 'primary', '', '' + (option === -1 ? 'disabled' : ''))}</div>`
}
function planner() {
  return (
    toolbar() +
    `<div class="work ${full ? 'full' : ''} ${sheet ? 'open ' + sheet : ''}">${leftPanel()}${board()}${rightPanel()}</div>
 <footer class="row"><span>${icon('database', 15)} Mixante · ${DATA.reviewDate}</span>${btn('settings', 'Rules & sources', 'circle-help')}</footer>
 <div class="dock">${['Bees', 'Combos', 'Active', 'Setup'].map((v, j) => tab('sheet:' + v, v === 'Active' ? 'Hive' : v, sheet === v, ['hexagon', 'boxes', 'zap', 'sliders-horizontal'][j])).join('')}</div>`
  )
}
function render() {
  sideAction = null
  const pos = ['beelist', 'readout', 'pan', 'biglist', 'buildScroll'].map((id) => [
    $(id)?.scrollTop || 0,
    $(id)?.scrollLeft || 0,
  ])
  s = result && option >= 0 ? result[option].state : state
  inspect = evaluate(s)
  $('app').innerHTML =
    header() +
    `<div class="frame layout">${autoView() ? guidedPlanner() : page === 'Planner' ? planner() : subpage()}</div>`
  ;['beelist', 'readout', 'pan', 'biglist', 'buildScroll'].forEach((id, i) =>
    $(id)?.scrollTo(pos[i][1], pos[i][0]),
  )
  labelObserver?.disconnect()
  if ($('pan') && $('hive')) {
    fitLabels()
    labelObserver?.observe($('pan'))
  }
  $('tip').style.display = 'none'
}

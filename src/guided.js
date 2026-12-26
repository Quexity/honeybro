// The automatic and manual views share a single hive, history and solver.
const guidedProfiles = {
  Blue: ['Buoyant', '#cfe5ff', '#2464bf'],
  Red: ['Spicy', '#ffdbd7', '#c8342c'],
  White: ['Vector', '#fff', '#635d76'],
  Diamond: ['Diamond', '#c4f5f5', '#117881'],
  Mixed: ['Music', '#ede1ff', '#7947b5'],
}
const modes = { Build: 'Build from scratch', Fill: 'Fill my hive', Reorder: 'Reorder only' }
function modeHint() {
  if (s.mode === 'Fill')
    return s.changes < 0
      ? 'Hand-placed bees stay in their slots.'
      : 'Move bees and replace up to ' + s.changes + ' existing bees.'
  if (s.mode === 'Reorder') return 'Keep the same bees and rearrange them around active combos.'
  return 'Rebuild unlocked slots. Locked and kept bees stay in your hive.'
}
function profileFace(key) {
  const [b, bg, ink] = guidedProfiles[key]
  return `<button type="button" data-act="profile:${key}" class="profileChoice" aria-pressed="${key === s.profile}" style="--tint:${bg};--profile:${ink}">
 <svg aria-hidden="true" width="46" height="46" viewBox="0 0 54 54">
 <path d="M27 2 49 14.5v25L27 52 5 39.5v-25Z" fill="${bg}" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/>
 <use href="#bee-${b}" x="9" y="9" width="36" height="36"/></svg>
 ${key}${key === s.profile ? '<i>' + icon('check', 13) + '</i>' : ''}</button>`
}
function usesDefaults(t) {
  const defaults = suggestedProducers(t.profile, size(t))
  return (
    Object.keys(defaults).length === Object.keys(t.producers).length &&
    Object.keys(defaults).every((k) => defaults[k] === t.producers[k])
  )
}
function changeProfile(t, profile) {
  if (profile === t.profile) return
  const auto = usesDefaults(t)
  const old = fresh(t.profile),
    next = fresh(profile)
  for (const k of ['field', 'tool', 'hat']) if (t[k] === old[k]) t[k] = next[k]
  if (t.name === old.name) t.name = next.name
  t.profile = profile
  if (auto) t.producers = suggestedProducers(profile, size(t))
}
function guidedSize(n) {
  if (!Number.isInteger(n) || n < 25 || n > 50) return
  const closed = mask(n)
  const affected = closed.filter((i) => state.cells[i])
  const apply = () =>
    edit((t) => {
      const auto = usesDefaults(t)
      nextMask(t, closed)
      if (auto) t.producers = suggestedProducers(t.profile, n)
    })
  $('guidedSize').value = size(state)
  if (affected.length)
    modal(
      'Change hive size',
      `<p>Closing these slots removes ${affected.length} placed bees and their equipment. You can undo this change.</p>`,
      apply,
      'Use ' + n + ' slots',
    )
  else apply()
}
function goalArt(k) {
  const b = roles[k][0]?.replace('*', '')
  if (b && b !== 'All') return avatar(b)
  if (b === 'All') return icon('star', 24)
  return gearImage(skillGear(k)[0])
}
function goalRow(k) {
  const j = skillNames.indexOf(k),
    v = s.producers[k] || 0,
    current = inspect.cov[k] || 0
  const suppliers = all.filter((i) => s.cells[i] && beeSkills(s.cells[i]).includes(k))
  return `<div class="chosenGoal" data-highlight="${suppliers.join(',')}">
 <div class="goalFace">${goalArt(k)}</div>
 <div class="targetInfo"><b>${k}</b><small title="${esc(sourceLabel(k))}">${esc(sourceLabel(k))}</small></div>
 <span class="currentSources ${current >= v ? 'enough' : ''}">${current} in hive</span>
 <div class="stepper">${ib('reduceGoal:' + j, 'minus', 'Decrease ' + k, '', v === 0)}
 <input id="goal${j}" data-goal="${j}" type="text" inputmode="numeric" maxlength="2" aria-label="Minimum ${k} producers" value="${v || ''}" placeholder="0">
 ${ib('adjustGoal:' + j, 'plus', 'Increase ' + k, '', v >= 50)}</div>
 ${ib('dropTarget:' + j, 'x', 'Remove ' + k)}</div>`
}
let draftingGoal = null
function goalEditor() {
  const selected = Object.keys(s.producers)
  if (draftingGoal && !selected.includes(draftingGoal)) selected.push(draftingGoal)
  return `<section class="targetBlock" id="targets">
 <div class="row"><h2>Ability targets</h2>
 <div class="line">${btn('profileGoals', s.profile + ' defaults', 'rotate-ccw', 'plain', 'Use ' + s.profile + ' defaults')}${selected.length ? btn('resetGoals', 'Clear', '', 'plain') : ''}</div></div>
 <p>Set the minimum number of bees for each ability. One bee can cover several targets.</p>
 <div class="chosenList">${selected.map(goalRow).join('')}</div>
 ${btn('chooseGoals', 'Add abilities', 'plus', 'addTargets')}
 </section>`
}
function macroSwitch(id, t) {
  return `<label class="macroSetting">
  <span>Macro <small id="${id}Hint">Assume ${catchRate(t)}% of stars and lobs caught</small></span>
  <input type="checkbox" role="switch" aria-label="Macro" aria-describedby="${id}Hint" id="${id}" ${t.macro ? 'checked' : ''}>
  </label>`
}
function setupFields() {
  const n = size(s)
  const sizes = Array.from({ length: 26 }, (_, i) => 50 - i)
  if (n < 25) sizes.unshift(n)
  const custom = JSON.stringify([...s.closed].sort((a, b) => a - b)) !== JSON.stringify(mask(n))
  return `<section class="buildIntro">
 <div class="row buildHeading"><h1>Hive setup</h1><div class="line">${ib('undo', 'undo-2', 'Undo', '', !back.length)}${ib('redo', 'redo-2', 'Redo', '', !ahead.length)}${btn('setup', 'Advanced', 'sliders-horizontal', 'plain')}</div></div>
 <div role="group" aria-label="Hive profile" class="profileChoices">${Object.keys(guidedProfiles).map(profileFace).join('')}</div>
 <div class="buildFields">
 ${label('Hive size', `<select id="guidedSize">${sizes.map((v) => `<option value="${v}" ${v === n ? 'selected' : ''}>${v} slots${v === n && custom ? ' · Custom' : ''}</option>`).join('')}</select>`)}
 ${label(
   'Build mode',
   `<select id="guidedMode">${Object.entries(modes)
     .map(([k, name]) => `<option value="${k}" ${s.mode === k ? 'selected' : ''}>${name}</option>`)
     .join('')}</select>`,
 )}
 </div><p class="modeHint">${icon('info', 16)}${modeHint()}</p>${macroSwitch('guidedMacro', s)}${gearButton(s)}</section>
 ${goalEditor()}
 ${requiredGiftPanel(s)}
 ${pollenPanel(s)}
 ${labPanel(s)}
 <div class="guidedTools">${btn('preferCombos', 'Combo priorities' + (Object.keys(s.prefs).length ? ' · ' + Object.keys(s.prefs).length : ''), 'puzzle', 'plain')}
 ${btn('inspector:Gifted', 'Gifted bonuses · ' + s.giftWeight + '%', 'star', 'plain')}</div>`
}
function goalPicker() {
  const draft = new Set(Object.keys(state.producers))
  modal(
    'Choose abilities',
    `<div class="pickerTools">${search('abilityTerm', '', 'Search abilities or bees')}${select('abilityFamily', ['All groups', ...Object.keys(DATA.producers)], 'All groups', 'Filter by group')}</div>
 <p class="pickerHelp">★ Gifted only · ◆ Equipped item. The base ability includes its + variant.</p>
 <div id="abilityOptions" class="optionList"></div>`,
    () => {
      const firstNew = [...draft].find((k) => !state.producers[k])
      edit((t) => {
        t.producers = Object.fromEntries([...draft].map((k) => [k, t.producers[k] || 1]))
      })
      const focusEl = firstNew ? $('goal' + skillNames.indexOf(firstNew)) : $('targets')
      focusEl?.scrollIntoView?.({ block: 'nearest' })
    },
    'Update targets',
    true,
  )
  const refresh = () => {
    const term = $('abilityTerm').value.toLowerCase().trim().replace('gifted', '★')
    const family = $('abilityFamily').value
    $('abilityOptions').innerHTML =
      Object.entries(DATA.producers)
        .map(([group, items]) => {
          if (family !== 'All groups' && group !== family) return ''
          const list = Object.keys(items).filter((k) =>
            (k + ' ' + sourceLabel(k) + ' ' + group).toLowerCase().includes(term),
          )
          return !list.length
            ? ''
            : `<h3>${group}</h3>${list
                .map(
                  (
                    k,
                  ) => `<label class="pickGoal"><input type="checkbox" value="${k}" ${draft.has(k) ? 'checked' : ''}>
      <span class="goalFace">${goalArt(k)}</span><span><b>${k}</b><small>${esc(sourceLabel(k))}</small></span>
      <small>${inspect.cov[k] || 0} in hive</small></label>`,
                )
                .join('')}`
        })
        .join('') || '<p class="pad">No matching abilities. Try another name or group.</p>'
    $('abilityOptions').scrollTop = 0
  }
  const countPicked = () => {
    $('form').querySelector('[type=submit]').textContent = 'Update targets (' + draft.size + ')'
  }
  $('abilityTerm').oninput = refresh
  $('abilityFamily').onchange = refresh
  $('abilityOptions').onchange = (e) => {
    if (e.target.checked) draft.add(e.target.value)
    else draft.delete(e.target.value)
    countPicked()
  }
  $('abilityTerm').onkeydown = (e) => {
    if (e.key === 'Enter') e.preventDefault()
  }
  refresh()
  countPicked()
  $('abilityTerm').focus()
}
function comboPicker() {
  const draft = { ...state.prefs }
  modal(
    'Combo priorities',
    `<div class="pickerTools">${search('comboTerm', '', 'Search combos, bees or effects')}${select('comboView', ['All combos', 'Custom priorities'], 'All combos', 'Filter priorities')}</div>
 <p class="pickerHelp">${color(state) === 'Mixed' ? 'Mixed uses mean Ability scores.' : '# shows the updated ' + color(state) + ' overall rank.'} Points reflect your settings. Require and Avoid are strict. Prefer breaks ties. These estimates assume the hive can trigger the effect.</p>
 <div id="comboOptions" class="optionList"></div>`,
    () =>
      edit((t) => {
        t.prefs = draft
      }),
    'Save priorities',
    true,
  )
  const refresh = () => {
    const list = combos
      .filter(
        (c) =>
          ($('comboView').value === 'All combos' || draft[c.id]) && matchQuery(c, $('comboTerm').value),
      )
      .sort(
        (a, b) =>
          Number(!!state.prefs[b.id]) - Number(!!state.prefs[a.id]) ||
          (color(state) === 'Mixed' ? 0 : rating(a, state).Overall_rank - rating(b, state).Overall_rank) ||
          ability(b, state) - ability(a, state),
      )
    $('comboOptions').innerHTML =
      list
        .map(
          (c) =>
            `<div class="pickCombo">${thumb(c)}<div><b>${color(state) === 'Mixed' ? '' : '#' + rating(c, state).Overall_rank + ' · '}${esc(c.name)}</b><small>${esc(summary(c.needs))} · ${c.id}</small><small>${ability(c, state)} pts${c.mutation && !state.mut ? ' · Mutations off' : comboContext(c, state) ? ' · ' + esc(comboContext(c, state)) : ''}</small></div>${select('pick' + c.id, ['Normal', 'Prefer', 'Require', 'Avoid'], draft[c.id] || 'Normal', c.name + ' priority')}</div>`,
        )
        .join('') || '<p class="pad">No matching combos.</p>'
    $('comboOptions').scrollTop = 0
  }
  $('comboTerm').onkeydown = (e) => {
    if (e.key === 'Enter') e.preventDefault()
  }
  $('comboTerm').oninput = refresh
  $('comboView').onchange = refresh
  $('comboOptions').onchange = (e) => {
    const id = e.target.id.slice(4)
    if (e.target.value === 'Normal') delete draft[id]
    else draft[id] = e.target.value
  }
  refresh()
}

function comboContext(c, t) {
  const value = ability(c, t)
  if (t.overrides[c.id] != null) return 'Custom ability score'
  if (stackCaps[c.id] && !t[stackCaps[c.id][0]]) return 'No sustained extra stacks set'
  const capacity = capacityLines.get(c.id)
  if (capacity?.caps.some((field) => !capacityApplies(t, field)))
    return t.full ? 'Field capacity excluded for this field' : 'Capacity excluded'
  if (c.id === 'HC340') {
    if (t.tool !== 'Tide Popper') return 'Only capacity applies without Tide Popper'
    return `Tide Popper · ${catchRate(t)}% star catch`
  }
  if (c.id === 'HC339' && t.tool !== 'Dark Scythe') return 'Needs Dark Scythe'
  if (c.id === 'HC505' && t.hat !== 'Diamond Mask') return 'Only conversion applies without Diamond Mask'
  if (c.id === 'HC488' && !t.goo) return 'Needs goo'
  if (value !== rating(c, t).Ability) return `Adjusted from ${rating(c, t).Ability} by farming settings`
  return ''
}
function comboPicks(t, d) {
  const hasRank = color(t) !== 'Mixed'
  const rank = (id) => ratings[id][color(t)]?.Overall_rank
  const list = d.selected.slice().sort((a, b) => (hasRank ? rank(a.id) - rank(b.id) : b.value - a.value))
  const top = hasRank && combos.find((c) => rank(c.id) === 1)
  let hint = ''
  if (top && !list.some((h) => h.id === top.id)) {
    const reason =
      t.prefs[top.id] === 'Avoid'
        ? 'Set to Avoid'
        : top.mutation && !t.mut
          ? 'Mutations are off'
          : ability(top, t) <= 0
            ? comboContext(top, t) || 'No positive ability score'
            : t.mode === 'Reorder'
              ? 'Reorder keeps existing bees and traits'
              : !places[top.id].some((p) => p.every((i) => !t.closed.includes(i)))
                ? 'No open pattern fits'
                : 'Try Require in Combo priorities to compare'
    hint = `<p class="missedLeader">#1 ${esc(top.name)} is missing. ${esc(reason)}.</p>`
  }
  if (!list.length && !hint) return ''
  function row(h) {
    const c = byId[h.id]
    const notes = [h.reason || comboContext(c, t), comboCheckText(t, h)].filter(Boolean)
    return `<div class="rankedPick" data-highlight="${h.cells.join(',')}" data-pick="${h.id}">
  ${hasRank ? `<span class="astraRank">#${rank(h.id)}</span>` : ''}<div><b>${comboTag(active().findIndex((x) => x.id === h.id && x.cells === h.cells))}${esc(c.name)}</b>${notes.length ? '<small>' + esc(notes.join(' · ')) + '</small>' : ''}</div>
  <span>${h.value} pts</span></div>`
  }
  return `<div class="rankedPicks"><div class="row"><h3>Combo picks</h3><small>${hasRank ? 'Updated · ' + color(t) + ' rank' : 'Mixed'} · Ability pts</small></div>
 ${hint}${list.slice(0, 2).map(row).join('')}
 ${list.length > 2 ? `<details><summary>Show ${list.length - 2} more</summary>${list.slice(2).map(row).join('')}</details>` : ''}</div>`
}

function pointsDetail(t, now, old) {
  const change = (k) => sign(roundPoints(now.parts[k] - old.parts[k]))
  const stars = roundPoints(
    sum(
      now.d.selected.map((h) => {
        const c = byId[h.id]
        return h.value > 0 && c.lines.some((l) => l.raw.includes('Shooting Star'))
          ? Math.max(0, h.value - ability(c, t, 0))
          : 0
      }),
    ),
  )
  const custom = now.d.selected.filter((h) => t.overrides[h.id] != null)
  const issues = shortfalls(state, old.cov).length + missingGifts(state).length
  return `<details class="pointsDetail">
 <summary>${now.parts.Abilities} combo pts · ${now.parts.Gifted} gifted pts</summary>
 <p>${t.macro ? 'Macro on' : 'Macro off'} · ${catchRate(t)}% assumed catch rate for stars and lobs</p>
 <p>Combos ${change('Abilities')} · Unique gifts ${change('Gifted')} at ${t.giftWeight}% weight</p>
 ${issues ? '<p>The starting hive misses one or more producer or gift requirements.</p>' : ''}
 <p>${t.full ? 'Capacity counts for the selected field.' : 'Capacity earns no points.'} Extra stacks allowed · ${t.extraBoost || 0} colour boost, ${t.extraFocus || 0} Focus.</p>
 ${stars ? `<p>${stars} pts depend on shooting stars (${catchRate(t)}% catch). With no stars caught, these same combos score ${roundPoints(now.total - stars)} including gifts.</p>` : ''}
 ${custom.length ? `<p>Custom scores replace farming checks for ${custom.map((h) => esc(byId[h.id].name)).join(', ')}.</p>` : ''}
 ${now.d.diff ? '<p>Source order gives a different set of combos. Check overlaps in the hive viewer.</p>' : ''}
 <p>Assumes ${occupied(t).filter((x) => x.planG).length} planned gifts and ${occupied(t).filter((x) => x.planM).length} planned mutations are complete. Gifted preferences can change the order of close plans. Scores exclude preferences and setup work. Points estimate relative value, not honey per hour.</p>
 </details>`
}
function planChoices() {
  const previous = evaluate(state)
  const rows = Object.keys(s.producers)
  const added = inspect.gs.filter((b) => !previous.gs.includes(b))
  const lost = previous.gs.filter((b) => !inspect.gs.includes(b))
  const delta = roundPoints(inspect.total - previous.total)
  const swap = result[option].swap
  const strongest = result.reduce((best, x) => (x.score > best.score ? x : best))
  const gap = roundPoints(strongest.score - result[0].score)
  return `<section class="buildIntro">
 <div class="row buildHeading"><h1 tabindex="-1">${swap ? 'Gifted swaps' : 'Choose a build'}</h1>${btn('discard', 'Back to setup', 'sliders-horizontal', 'plain')}</div>
 ${result[0]?.minimum ? labTable() : `<div class="planChoices">${result.map((x, j) => tab('candidate:' + j, `<b>${x.swap ? x.swap.b : 'Plan ' + (j + 1)}</b><span>${x.score} pts</span>`, j === option)).join('')}</div>`}
 ${preferredGifts(s).length && gap > 0 && !result[0].minimum && !swap ? `<p class="preferenceNote">★ Plan 1 fits your preferences better. Plan ${result.indexOf(strongest) + 1} scores ${gap} pts higher.</p>` : ''}
 <p class="modeHint">${icon('eye', 16)}Preview only. Apply a plan to update your hive.</p>
 </section>
 <section class="targetBlock"><h2>${swap ? esc(changesList(state, s)[0]) : 'Plan summary'}</h2>
 <div class="planFacts">
 <div><strong>${sign(delta)}</strong>Score change</div><div><strong>${changeCount(state, s)}</strong>Bees replaced</div><div><strong>${inspect.d.selected.length}</strong>Combos</div></div>
 ${pointsDetail(s, inspect, previous)}
 ${giftSummaryRequired(s)}
 ${swap ? '' : labSummary(s, inspect.d) + comboPicks(s, inspect.d)}
 ${
   rows.length
     ? `<div class="row"><h3>Ability targets</h3><span class="allMet">${icon('circle-check', 16)}${goalSummary(s, inspect.cov)}</span></div>
 ${rows.map((k) => `<div class="goalResult" data-highlight="${all.filter((i) => s.cells[i] && beeSkills(s.cells[i]).includes(k)).join(',')}"><span class="goalFace">${goalArt(k)}</span><b>${k}</b><span>${inspect.cov[k]} / ${s.producers[k]}</span></div>`).join('')}`
     : ''
 }
 ${gearSummary(s)}<div class="giftDiff"><b>Gifted bonuses</b><p>Gained · ${added.join(', ') || 'None'}<br>Lost · ${lost.join(', ') || 'None'}</p></div>
 <div class="line wrap">${btn('review', 'Full comparison', 'list', 'outline')}${btn('checklist', 'Checklist', 'download', 'outline')}${btn('snapshot', 'Save as new', 'save', 'outline')}</div></section>`
}
function buildBar() {
  const toggle = btn(
    'previewSwitch',
    previewOnly ? (result ? 'Plans' : 'Setup') : 'Preview',
    previewOnly ? 'sliders-horizontal' : 'eye',
    'outline previewSwitch',
  )
  if (worker)
    return `<div class="buildBar"><div id="running" role="status">Building your hive…</div>${btn('finishSearch', 'Finish now', '', 'primary', 'Stop and preview the best valid plan', 'id="finishSearch" ' + (bestPreview ? '' : 'hidden'))}${btn('stop', 'Cancel', 'x', 'outline')}</div>`
  return `<div class="buildBar">${toggle}${result ? btn('apply', 'Apply plan', 'check', 'primary') : btn('arrange', 'Build my hive', 'wand-sparkles', 'primary')}</div>`
}
function guidedBoard() {
  const count = occupied(s).length
  return `<section class="guidedPreview" aria-label="Hive preview">
 <div class="previewTitle row">
 <div class="previewIdentity">${result ? `<h2>${result[option].minimum ? result[option].buoyant + ' Buoyants' : 'Plan ' + (option + 1)} preview</h2>` : btn('buildmenu', '<span>' + esc(s.name) + '</span>' + icon('chevron-down', 16), '', 'hiveName', 'Hive menu · ' + s.name)}
 <small>${result ? 'Proposed layout' : 'Current layout'} · ${count} / ${size(s)} bees</small></div>
 <div class="line">${reorganiseButton()}${!result ? ib('import', 'upload', 'Import hive') : ''}${ib('export', 'download', 'Export hive')}${ib('snapshot', 'save', 'Save as new build')}</div></div>
 <div class="hiveStage">
 <div class="stageCanvas" id="pan"><div class="stageInner" style="--viewZoom:${guidedZoom}">${boardSVG()}</div></div>
 <div class="zoomTools">${labelToggle()}${ib('scale:up', 'plus', 'Zoom in', '', guidedZoom >= 2.5)}${ib('scale:fit', 'scan', 'Fit hive')}${ib('scale:down', 'minus', 'Zoom out', '', guidedZoom <= 1)}</div>
 ${btn('lines', lines ? 'Hide outlines' : 'Show outlines', lines ? 'eye-off' : 'eye', 'outlineToggle')}
 </div>
 <div class="previewStats">
 ${btn('inspector:Active', `<b>${active().length}</b> combos`, 'boxes')}
 ${btn('inspector:Gifted', `<b>${inspect.gs.length}</b> gifted`, 'star')}
 ${btn('inspector:Stats', 'Hive stats', 'chart-column')}
 </div></section>`
}
function guidedPlanner() {
  return `<main class="guided ${previewOnly ? 'previewOnly' : ''} ${result ? 'guidedResult' : ''}">
 <div class="buildColumn">
 <div class="buildScroll" id="buildScroll" ${worker ? 'inert' : ''}>${result ? planChoices() : setupFields()}</div>
 ${buildBar()}
 </div>
 ${guidedBoard()}
 </main>`
}
function guidedReport(k) {
  const reports = {
    Stats: ['Hive stats', stats],
    Active: ['Hive combos', activeList],
    Suggested: ['Suggested combos', recommendations],
    Gifted: ['Gifted bonuses', giftedPanel],
  }
  const [heading, fn] = reports[k]
  modal(heading, fn(), null, '', true)
}
function slotInfo(i) {
  const b = s.cells[i],
    combo = slotCombo(i)
  $('tip').style.display = 'none'
  const title = (b ? b.b + ' Bee' : s.closed.includes(i) ? 'Closed slot' : 'Empty slot') + ' · ' + coord(i)
  const content = b
    ? `<div class="line">${avatar(b.b)}<b>${b.g === false ? 'Ungifted' : b.g === null ? 'Gift unknown' : b.planG ? 'Planned gifted' : 'Gifted'}${b.level ? ' · Level ' + b.level : ''}</b></div>
 ${b.q ? `<div class="line">${gearImage(b.q)}${esc(b.q)} · ${b.planQ ? 'Planned' : 'Equipped'} · Lv ${gear[b.q].lvl}+</div>` : ''}<p>${beeSkills(b).join(' · ') || 'No producer abilities'}</p>${countsAsGift(s, b) ? `<p class="note">Gifted bonus · ${esc(gift[b.b])}</p>` : ''}`
    : ''
  modal(
    title,
    (combo ? '<div class="note"><b>' + esc(combo) + '</b></div>' : '') +
      content +
      (result ? '' : btn('manualCell:' + i, 'Open in manual builder', 'paintbrush', 'outline')),
  )
}
function guidedAction(a, k) {
  if (a === 'labSettings') labSettings()
  else if (a === 'logRun') logRun(k)
  else if (a === 'pollenSetup') pollenSetup()
  else if (a === 'toggleGift' || a === 'clearGifts') {
    edit((t) => {
      const must = giftTargets(t),
        fav = preferredGifts(t)
      if (a === 'clearGifts') {
        t.requiredGifts = []
        t.preferredGifts = []
      } else if (must.includes(k)) {
        t.requiredGifts = must.filter((b) => b !== k)
        t.preferredGifts = [...fav, k]
      } else if (fav.includes(k)) {
        t.preferredGifts = fav.filter((b) => b !== k)
      } else t.requiredGifts = [...must, k]
    })
    document.querySelector('[data-act="toggleGift:' + k + '"]')?.focus({ preventScroll: true })
  } else if (a === 'compareBalloons') arrange(false, true)
  else if (a === 'scale') {
    guidedZoom =
      k === 'up' ? Math.min(2.5, guidedZoom + 0.5) : k === 'down' ? Math.max(1, guidedZoom - 0.5) : 1
    render()
    const pan = $('pan')
    pan.scrollTop = (pan.scrollHeight - pan.clientHeight) / 2
    pan.scrollLeft = (pan.scrollWidth - pan.clientWidth) / 2
  } else if (a === 'previewSwitch') {
    previewOnly = !previewOnly
    render()
  } else if (a === 'manualCell') {
    navigate('Manual')
    if (state.cells[+k]) editBee(+k)
    highlight([+k])
  } else if (a === 'profile') {
    if (state.profile !== k) {
      const note = usesDefaults(state)
        ? 'Applied ' + k + ' defaults'
        : 'Kept your ability targets. Use defaults to switch to ' + k + ' targets.'
      edit((t) => changeProfile(t, k), note)
    }
  } else if (a === 'chooseGoals') goalPicker()
  else if (a === 'dropTarget') setProducer(+k, 0)
  else if (a === 'preferCombos') comboPicker()
  else return false
  return true
}
document.addEventListener('change', (e) =>
  guard(() => {
    if (e.target.id === 'guidedMacro') {
      edit((t) => {
        t.macro = e.target.checked
      })
      $('guidedMacro')?.focus({ preventScroll: true })
    }
    if (e.target.id === 'macro')
      $('macroHint').textContent =
        `Assume ${catchRate({ macro: e.target.checked })}% of stars and lobs caught`
    if (e.target.id === 'guidedMode') act('mode:' + e.target.value)
    if (e.target.id === 'guidedSize') guidedSize(+e.target.value)
  }),
)

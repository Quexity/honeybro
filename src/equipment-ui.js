// Only items that can produce a target belong in this picker.
function gearButton(t) {
  const enabled = abilityGear.filter((q) => !t.disabledGear.includes(q) && grants(t, q).length).length
  const status =
    t.mode === 'Reorder'
      ? 'Keep existing gear'
      : enabled
        ? enabled + ' available · ' + t.caseSize + ' case slot' + (t.caseSize === 1 ? '' : 's')
        : 'Auto-equip off'
  return btn(
    'gearSetup',
    `<span class="gearStack">${gearImage('Toy Drum')}${gearImage('Kazoo')}</span><span>Beequips<small>${status}</small></span>${icon('chevron-right', 17)}`,
    '',
    'gearButton',
  )
}
function gearSetup() {
  const t = state,
    picks = abilityGear.slice().sort((a, b) => a.localeCompare(b))
  const field = (q) => 'equipChoice' + picks.indexOf(q)
  const optional = (q) => 'equipRoll' + picks.indexOf(q)
  function gearRow(q) {
    const g = gear[q]
    const targets = gearSkills[q].join(' · ')
    const hosts = [g.types?.join(', ') || g.color || 'Any bee', g.gifted ? 'Gifted only' : '']
      .filter(Boolean)
      .join(' · ')
    const roll = rollOptions[q]
    return `<div class="equipRow" data-equipment="${esc(q)}">
   <label><input id="${field(q)}" type="checkbox" ${t.disabledGear.includes(q) ? '' : 'checked'}>${gearImage(q)}
    <span><b>${esc(q)}</b>${targets ? '<strong>' + esc(targets) + '</strong>' : ''}
    <small>Lv ${g.lvl}+ · Limit ${g.limit} · ${esc(hosts)}</small></span></label>
    ${roll ? select(optional(q), ['No ability roll', ...roll], t.gearRolls[q] || 'No ability roll', q + ' confirmed roll') : ''}
  </div>`
  }
  const group = (name, fixed) =>
    `<div class="equipGroup"><h3>${name}</h3><div class="equipGrid">${picks
      .filter((q) => !!gearSkills[q].length === fixed)
      .map(gearRow)
      .join('')}</div></div>`
  const enabled = (q) => $(field(q)).checked
  const roll = (q) => rollOptions[q]?.find((k) => k === $(optional(q)).value)
  const removing = (x) =>
    x?.q &&
    picks.includes(x.q) &&
    (!enabled(x.q) || (x.planQ && x.rollAbilities && !x.rollAbilities.includes(roll(x.q))))
  // If the case shrinks, retract only the minimum number of provisional
  // assignments. Confirmed items and protected bees need an explicit edit.
  function removals() {
    const affected = all.filter((i) => removing(t.cells[i]))
    const equipped = all.filter((i) => t.cells[i]?.q && !affected.includes(i))
    const excess = Math.max(0, equipped.length - (+$('gearCase').value || t.caseSize))
    const provisional = equipped.filter(
      (i) => t.cells[i].planQ && !t.cells[i].keep && !t.locked.includes(i),
    )
    return new Set([...affected, ...provisional.slice(0, excess)])
  }
  modal(
    'Beequips',
    `<p>Build and Fill can equip bees to meet ability targets and leave more slots for combos. Uncheck items you don’t own. Reorder keeps current gear.</p>
 <div class="equipHead">${search('gearTerm', '', 'Find an item, ability or bee')}${label('Case slots', num('gearCase', t.caseSize, 1, 15))}</div>
 <div class="row wrap equipControls"><b id="gearCount" role="status"></b><div class="line">
 <button type="button" class="outline" id="gearOn">Enable all</button><button type="button" class="outline" id="gearOff">Disable all</button></div></div>
 <div id="gearWarning" class="note" hidden></div>
 <p class="pickerHelp">Only ability items are shown. Each can be used up to its limit. Choose a roll only if you own a copy with that ability. One copy per item can use the chosen roll.</p>
 <div class="optionList" id="gearOptions">${group('Built-in abilities', true)}${group('Require an ability roll', false)}
 <p id="gearEmpty" hidden>No matches. Try an ability like Melody.</p></div>`,
    () =>
      edit((next) => {
        const slots = +$('gearCase').value
        check(Number.isInteger(slots) && slots >= 1 && slots <= 15, 'Choose 1 to 15 case slots.')
        next.caseSize = slots
        next.disabledGear = picks.filter((q) => !enabled(q))
        next.gearRolls = Object.fromEntries(picks.filter(roll).map((q) => [q, roll(q)]))
        const removed = removals()
        next.cells = next.cells.map((x, i) => {
          if (!removed.has(i)) return x
          check(
            !x.keep && !next.locked.includes(i),
            'Unlock ' + x.b + ' at ' + coord(i) + ' before removing ' + x.q + '.',
          )
          return unequip(x)
        })
      }, 'Beequip choices saved'),
    'Save beequips',
    true,
  )
  function refresh() {
    const term = $('gearTerm').value.trim().toLowerCase()
    let shown = 0,
      ready = 0
    for (const q of picks) {
      const input = $(field(q)),
        row = input.closest('.equipRow')
      if (rollOptions[q]) $(optional(q)).disabled = !input.checked
      if (input.checked && (gearSkills[q].length || roll(q))) ready++
      row.hidden = !row.textContent.toLowerCase().includes(term)
      if (!row.hidden) shown++
    }
    for (const group of $('gearOptions').querySelectorAll('.equipGroup'))
      group.hidden = !group.querySelector('.equipRow:not([hidden])')
    $('gearEmpty').hidden = !!shown
    $('gearCount').textContent = ready + ' available for targets'
    const removed = [...removals()].map((i) => t.cells[i])
    $('gearWarning').hidden = !removed.length
    $('gearWarning').textContent = removed.length
      ? 'Saving will unequip ' +
        removed.map((x) => x.q + ' from ' + x.b).join(', ') +
        '. You can undo this change.'
      : ''
  }
  $('gearCase').oninput = refresh
  $('gearTerm').oninput = () => {
    refresh()
    $('gearOptions').scrollTop = 0
  }
  $('gearOptions').onchange = refresh
  for (const id of ['gearOn', 'gearOff'])
    $(id).onclick = () => {
      for (const q of picks) $(field(q)).checked = id === 'gearOn'
      refresh()
    }
  refresh()
}
function gearSummary(t) {
  const list = all.filter((i) => t.cells[i]?.q)
  if (!list.length) return ''
  return `<div class="gearSummary"><h3>Beequips · ${list.length} / ${t.caseSize}</h3>
 ${list
   .map((i) => {
     const x = t.cells[i],
       q = x.q,
       skills = [...gearSkills[q], ...(x.rollAbilities || []).map((k) => k + ' (roll)')]
     return `<div class="equipMatch" data-highlight="${i}">${gearImage(q)}<span><b>${esc(q)} → ${esc(x.b)} (${coord(i)})</b>
 <small>${[...skills, x.planQ ? 'Planned' : 'Equipped', !x.level ? 'Check Lv ' + gear[q].lvl + '+' : ''].filter(Boolean).join(' · ')}</small></span></div>`
   })
   .join('')}</div>`
}

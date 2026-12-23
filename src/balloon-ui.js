// Build controls and reports. Only actual observations enter the run log.
function requiredGiftPanel(t) {
  const chosen = giftTargets(t),
    fav = preferredGifts(t),
    ordered = names
      .slice()
      .sort(
        (a, b) => Object.keys(rarity).indexOf(bees[b].rarity) - Object.keys(rarity).indexOf(bees[a].rarity),
      )
  const button = (b) => {
    const must = chosen.includes(b),
      want = fav.includes(b)
    const status = must ? 'Required' : want ? 'Preferred' : 'Off'
    const next = must ? 'Prefer' : want ? 'Clear' : 'Require'
    const bonus = `${b} · ${gift[b]} · ${status}`
    return btn(
      'toggleGift:' + b,
      avatar(b) + (must || want ? `<i aria-hidden="true">${must ? '✓' : '★'}</i>` : ''),
      '',
      'giftPick',
      `${b} Bee · ${gift[b]} · ${status}. Next click will ${next.toLowerCase()}.`,
      `aria-pressed="${must ? 'true' : want ? 'mixed' : 'false'}" data-bonus="${esc(bonus)}"`,
    )
  }
  return `<section class="giftPicker">
 <div class="row"><h2>Gifted bees</h2>${chosen.length || fav.length ? btn('clearGifts', 'Clear all', '', 'plain') : ''}</div>
 <div class="giftLegend"><span>✓ Require <b>${chosen.length}</b></span><span>★ Prefer <b>${fav.length}</b></span></div>
 <p>Click once to require a gifted copy, twice to prefer it, and again to clear. Preferred bees can tip a close choice, especially in a combo.</p>
 <div class="giftGrid" role="group" aria-label="Gifted bee priorities">${ordered.map(button).join('')}</div>
 <div id="giftHint" aria-live="polite">${giftHintText(t)}</div>
 </section>`
}
function giftHintText(t) {
  return (
    [
      giftTargets(t).length ? 'Required · ' + giftTargets(t).join(', ') : '',
      preferredGifts(t).length ? 'Preferred · ' + preferredGifts(t).join(', ') : '',
    ]
      .filter(Boolean)
      .join('   /   ') || 'Hover or focus a bee to see its hive bonus.'
  )
}
function giftHint(event) {
  const hint = $('giftHint')
  if (!hint) return
  const b = event.target.closest?.('.giftPick')
  if (b) hint.textContent = b.dataset.bonus
  else if (event.relatedTarget?.closest?.('.giftPick')) hint.textContent = giftHintText(s)
}
document.addEventListener('mouseover', giftHint)
document.addEventListener('focusin', giftHint)
function giftSummaryRequired(t) {
  const required = giftTargets(t),
    fav = preferredGifts(t)
  if (!required.length && !fav.length) return ''
  const copies = occupied(t).filter((x) => x.g === true)
  const inCombo = fav.length ? preferredMatches(t, detect(t)) : new Map()
  function group(list, soft) {
    if (!list.length) return ''
    const count = list.filter((b) => copies.some((x) => x.b === b)).length
    const rows = list.map((b) => {
      const have = copies.filter((x) => x.b === b)
      const included = have.length > 0
      const status = included
        ? have.some((x) => !x.planG)
          ? 'Confirmed'
          : 'Planned'
        : soft
          ? 'Skipped'
          : 'Missing'
      const combo = inCombo.get(b)
      return `<div>${avatar(b)}<span>${b} · ${esc(gift[b])}${combo ? `<small>${esc(byId[combo].name)}</small>` : ''}</span><b class="${included ? '' : 'omitted'}">${status}</b></div>`
    })
    return `<div class="requiredReport${soft ? ' preferredReport' : ''}"><b>${soft ? '★ Preferred' : '✓ Required'} gifted · ${count} / ${list.length}</b>${rows.join('')}</div>`
  }
  return group(required, false) + group(fav, true)
}
const displayGain = (n) => Number(n.toFixed(2)) + '%'
function gainsText(pool, hue) {
  return `<b>+10 percentage points</b> would raise Pollen by <strong>${displayGain(1000 / pool.total)}</strong> or ${hue} Pollen by <strong>${displayGain(1000 / pool.colour)}</strong> relative to each stat.`
}
function pollenPanel(t) {
  const hue = color(t),
    pool = pollenPools(t)
  if (hue === 'Mixed') return ''
  return `<section class="statPanel">
 <div class="row"><h2>Pollen stats</h2>${btn('pollenSetup', pool ? 'Edit stats' : 'Set stats', 'sliders-horizontal', 'outline')}</div>
 ${pool ? `<div class="statPair"><b>${pool.total}% Pollen</b><b>${pool.colour}% ${hue} Pollen</b></div><p>${gainsText(pool, hue)}</p>` : `<p>Enter Pollen and ${hue} Pollen to adjust how the optimiser values additive bonuses. Using Astra’s usual weighting.</p>`}
 </section>`
}
function pollenSetup() {
  const hue = color(state),
    pool = pollenPools(state)
  const input = (id, value) => num(id, value, 1, 100000).replace('<input ', '<input step="any" ')
  const read = () => ({ total: $('poolAll').valueAsNumber, colour: $('poolColor').valueAsNumber })
  modal(
    'Your pollen stats',
    `<div class="labForm">
 <p>Enter your current percentages from the stat panel, including amulets. Use comparable buffs and leave out new bonuses you are testing.</p>
 <div class="labGroup">${label('Pollen (%)', input('poolAll', pool?.total))}${label(hue + ' Pollen (%)', input('poolColor', pool?.colour))}</div>
 <div class="line wrap">${hue === 'Blue' ? '<button type="button" class="outline" id="personalStats">Use your 200% / 430%</button>' : ''}<button type="button" class="outline" id="clearStats">Clear both</button></div>
 <div class="labPanel" id="pollenGain" aria-live="polite"></div>
 <p>Only direct additive Pollen and ${hue} Pollen effects get a score adjustment. Multipliers such as Gifted Basic’s ×1.2 keep their full effect. Abilities, equipment and synergies still matter.</p>
 <details><summary>How points change</summary><p>For each bonus, the planner compares its relative gain with the average gain from adding the same amount to either stat. Each percentage point above or below that average adds or subtracts one planner point. Equal stats leave the scores unchanged. For scoring, each pool has a 100% floor to limit errors from entering multipliers. This is a scoring preference, not a honey estimate. Overrides take priority. Clear both fields to turn it off.</p></details>
 </div>`,
    () => {
      const v = read(),
        empty = !$('poolAll').value && !$('poolColor').value
      check(empty || (v.total > 0 && v.colour > 0), 'Enter both stats or clear both.')
      edit((t) => {
        if (empty) {
          if (t.pollenStats) delete t.pollenStats[hue]
        } else (t.pollenStats ??= {})[hue] = v
      }, 'Pollen settings saved')
    },
    'Save stats',
  )
  const update = () => {
    const v = read()
    $('pollenGain').innerHTML =
      v.total > 0 && v.colour > 0 ? gainsText(v, hue) : 'Enter both values to compare relative gains.'
  }
  const set = (x, y) => {
    $('poolAll').value = x
    $('poolColor').value = y
    update()
  }
  $('form').oninput = update
  if ($('personalStats')) $('personalStats').onclick = () => set(200, 430)
  $('clearStats').onclick = () => set('', '')
  update()
}
function labPanel(t) {
  if (color(t) !== 'Blue') return ''
  const { low, high } = compareRange(t)
  return `<section class="labPanel">
 <div class="labHead">${rewardImage(byId.HC340)}<strong>Balloon Lab</strong><span class="labBadge">${t.farmRuns?.length || 0} logged</span></div>
 <p>${t.mode === 'Reorder' ? 'Switch to Build or Fill to compare layouts.' : 'Compare different Inflate Balloons minimums while keeping your other targets. Scores measure build quality. Bag fill is only shown for runs you record.'}</p>
 ${t.mode === 'Reorder' ? '' : `<div class="labButtons">${btn('labSettings', 'Range', 'sliders-horizontal', 'outline')}${btn('compareBalloons', 'Compare ' + low + (high === low ? '' : '–' + high), 'chart-column', 'labRun')}</div>`}
 ${runLog(t, true)}
 </section>`
}
function labSettings() {
  const a = compareRange(state)
  modal(
    'Buoyant comparison',
    `<div class="labGroup">${label('First minimum', num('lab_low', a.low, 1, 50))}${label('Last minimum', num('lab_high', a.high, 1, 50))}</div>
 <p>Test up to five consecutive minimums. The optimiser keeps your other ability targets, required gifts and combo preferences.</p>`,
    () => {
      edit((t) => {
        t.balloonRange = { low: $('lab_low').valueAsNumber, high: $('lab_high').valueAsNumber }
      })
    },
    'Save range',
  )
}
function runLog(t, editable) {
  const runs = t.farmRuns || [],
    old = t.oldTrip
  const text = (x) =>
    `<b>${x.buoyant} Buoyant · ${x.tadpole} Tadpole</b>${x.level ? ' · Lv ' + x.level : ''}<br>${[x.field, x.minutes ? x.minutes + ' min' : '', x.outcome, x.bag != null ? x.bag + '% bag' : ''].filter(Boolean).map(esc).join(' · ')}${x.note ? '<br>' + esc(x.note) : ''}`
  return `<div class="runLog">
 <div class="row"><b>Your farming runs</b>${editable ? btn('logRun:new', 'Log run', 'plus', 'outline') : ''}</div>
 ${!runs.length ? '<p>No runs logged. Compare similar fields, buffs and trip lengths at each hive level.</p>' : ''}
 ${runs.map((x, i) => `<div class="runEntry"><span>${text(x)}</span>${editable ? btn('logRun:' + i, 'Edit', '', 'outline') : ''}</div>`).join('')}
 ${old ? `<details><summary>Previous personal trip · ${old.buoyant} Buoyants</summary><p>Previously entered bag value ${old.bag}%, shade ${old.shade}% and balloon fullness ${old.fullness}%. These are kept separately from recorded runs.</p></details>` : ''}
 </div>`
}
function logRun(key) {
  const r = state.farmRuns?.[key],
    isNew = key === 'new'
  const input = (id, v, min, max, step = 1) =>
    num(id, v, min, max).replace('<input ', `<input step="${step}" `)
  const str = (id, n, v) => `<input type="text" id="${id}" maxlength="${n}" value="${esc(v)}">`
  modal(
    isNew ? 'Log a farming run' : 'Edit farming run',
    `<div class="labForm">
 <p>Record what happened in the field. Only the two bee counts and the outcome are required. Leave unknown values blank.</p>
 ${isNew ? '<button class="outline" type="button" id="useReport">Use your observation · 19 Buoyant / 11 Tadpole</button>' : ''}
 <div class="labGroup">${label('Buoyant bees', input('runB', r?.buoyant, 0, 50))}${label('Tadpole bees', input('runT', r?.tadpole, 0, 50))}
 ${label('Hive level', input('runLevel', r?.level, 1, 25))}${label('Field', str('runField', 64, r?.field))}
 ${label('Trip minutes', input('runTime', r?.minutes, 0.01, 1440, 'any'))}${label('Observed bag fill (%)', input('runBag', r?.bag, 0, 100, 'any'))}</div>
 ${label('Bag outcome', select('runOutcome', ['', ...outcomes], r?.outcome || ''))}
 ${label('Notes on boosts, gear or route', str('runNote', 150, r?.note))}
 ${isNew ? '' : toggle('deleteRun', false, 'Remove this run when saving')}
 </div>`,
    () => {
      const read = (id) => ($(id).value === '' ? null : $(id).valueAsNumber)
      const x = {
        buoyant: read('runB'),
        tadpole: read('runT'),
        field: $('runField').value.trim(),
        level: read('runLevel'),
        minutes: read('runTime'),
        bag: read('runBag'),
        note: $('runNote').value.trim(),
        outcome: $('runOutcome').value,
      }
      const remove = $('deleteRun')?.checked
      check(remove || validRun(x), 'Enter both counts (up to 50 bees in total) and select the outcome.')
      edit(
        (t) => {
          t.farmRuns ??= []
          if (remove) t.farmRuns.splice(+key, 1)
          else if (isNew) t.farmRuns.unshift(x)
          else t.farmRuns[+key] = x
        },
        remove ? 'Run removed' : 'Run saved',
      )
    },
    'Save run',
  )
  if (isNew)
    $('useReport').onclick = () => {
      $('runB').value = 19
      $('runT').value = 11
      $('runOutcome').value = 'Well below full'
    }
}
function labTable() {
  return `<div class="labTable"><p>★ ${preferredGifts(s).length ? 'Recommended with your preferences' : 'Highest planner score'}. Select a row to preview. Bag fill is unknown for these new builds.</p>
 <div class="labRow"><span>Min / actual</span><span>Tadpoles</span><span>Combos</span><span>Score</span></div>
 ${result.map((x, j) => btn('candidate:' + j, `<b>${j === result.selected ? '★ ' : ''}${x.minimum} / ${x.buoyant}</b><span>${x.tadpole}</span><span>${detect(x.state).selected.length}</span><span>${x.score}</span>`, '', 'labRow', '', `aria-pressed="${j === option}"`)).join('')}
 ${result.failed.length ? `<p>No plan found for ${result.failed.join(', ')}.</p>` : ''}
 <p>Combos and locks can raise the actual Buoyant count. Applying sets the selected minimum.</p>
 </div>`
}
function labSummary(t, d) {
  const pool = pollenPools(t),
    n = counts(t)
  const note = pool ? `<p>${gainsText(pool, color(t))}</p>` : ''
  if (color(t) !== 'Blue') return note
  return `<div class="labPanel labReport"><div class="labHead"><strong>${n.Buoyant || 0} Buoyant · ${n.Tadpole || 0} Tadpole</strong></div>${note}
 ${t.farmRuns?.length || t.oldTrip ? `<details><summary>Past runs · separate from this layout</summary>${runLog(t, false)}</details>` : '<p>No measured bag fill for this layout.</p>'}</div>`
}

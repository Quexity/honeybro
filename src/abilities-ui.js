const skillGear = (k) =>
  Object.keys(gearSkills).filter((q) => gearSkills[q].includes(k) || rollOptions[q]?.includes(k))
const sourceLabel = (k) =>
  roles[k]
    .map((b) => (b === '*All' ? 'Every gifted bee' : b.replace('*', '★ ')))
    .concat(
      skillGear(k).map(
        (q) =>
          '◆ ' +
          q +
          (s.disabledGear.includes(q)
            ? ' (off)'
            : !gearSkills[q].includes(k) && !grants(s, q).includes(k)
              ? ' (roll)'
              : ''),
      ),
    )
    .join(' · ')
function goalSummary(t, cov) {
  const total = Object.keys(t.producers).length
  return total ? total - shortfalls(t, cov).length + ' / ' + total + ' targets met' : 'Set ability targets'
}
function abilitiesPanel() {
  const totals = Object.keys(s.producers),
    miss = shortfalls(s, inspect.cov)
  const term = query.trim().toLowerCase().replace('gifted', '★')
  const enabled = !result
  const groups = Object.entries(DATA.producers)
    .map(([group, entries]) => {
      const rows = Object.keys(entries).filter((k) =>
        (k + ' ' + group + ' ' + sourceLabel(k)).toLowerCase().includes(term),
      )
      if (!rows.length) return ''
      return `<h4>${group}</h4>${rows
        .map((k) => {
          const j = skillNames.indexOf(k),
            total = inspect.cov[k] || 0,
            goal = s.producers[k] || 0
          const suppliers = all.filter((i) => s.cells[i] && beeSkills(s.cells[i]).includes(k))
          return `<div class="producer ${goal ? (total < goal ? 'short' : 'met') : ''}" data-highlight="${suppliers.join(',')}">
       <div><b>${k}</b><span>${total} in hive${goal ? (total < goal ? ' · Need ' + (goal - total) : ' · Met') : ''}</span></div>
       <div class="stepper">${ib('reduceGoal:' + j, 'minus', 'Decrease ' + k, '', !enabled || !goal)}
       <input id="goal${j}" data-goal="${j}" type="text" inputmode="numeric" maxlength="2" aria-label="Minimum ${k} producers" value="${goal || ''}" placeholder="0" ${enabled ? '' : 'disabled'}>
       ${ib('adjustGoal:' + j, 'plus', 'Increase ' + k, '', !enabled || goal >= 50)}</div>
       <small>${sourceLabel(k)}${k === 'Precise Mark' ? ' · Farthest target only' : k === 'Smile' ? ' · Duped in corrupted field' : ''}</small>
      </div>`
        })
        .join('')}`
    })
    .join('')
  return `<div class="abilities"><h3>Ability producers</h3>
 <p>Set a minimum per ability. Combo bees and protected bees count first. One bee can cover several targets.</p>
 ${enabled ? gearButton(s) : ''}<div class="goalTools">${btn('profileGoals', s.profile + ' defaults', 'zap', 'outline', 'Replace targets with profile defaults', enabled ? '' : 'disabled')}${btn('resetGoals', 'Clear', '', 'outline', 'Clear targets', enabled && totals.length ? '' : 'disabled')}</div>
 <div class="goalStatus"><b>${totals.length ? goalSummary(s, inspect.cov) : 'No minimums set'}</b>${miss.length ? '<div>' + miss.map((k) => k + ' +' + (s.producers[k] - (inspect.cov[k] || 0))).join(' · ') + '</div>' : ''}</div>
 <p>★ Gifted only · ◆ Equipped item<br>Choose optional rolls in Beequips. Base abilities include + variants. Counts measure sources, not uptime.</p>
 ${groups || '<p>No matching abilities.</p>'}</div>`
}
function setProducer(j, v) {
  if (result) return
  const name = skillNames[j]
  if (!name || !Number.isInteger(v) || v < 0 || v > 50) return
  edit(
    (t) => {
      if (v) t.producers[name] = v
      else delete t.producers[name]
    },
    null,
    false,
  )
}
document.addEventListener('input', (e) => {
  if (!e.target.hasAttribute('data-goal')) return
  const j = +e.target.dataset.goal,
    text = e.target.value
  if (!/^\d{0,2}$/.test(text) || +text > 50) {
    e.target.value = state.producers[skillNames[j]] || ''
    toast('Enter a minimum from 0 to 50.')
    return
  }
  draftingGoal = autoView() && !Number(text) ? skillNames[j] : null
  setProducer(j, +text)
  draftingGoal = null
  const field = $('goal' + j)
  field.focus({ preventScroll: true })
  field.setSelectionRange(field.value.length, field.value.length)
})
function producerComparison(t, old, now) {
  const keys = Object.keys(t.producers)
  if (!keys.length) return ''
  return `<h3>Ability producers · ${goalSummary(t, now.cov)}</h3>
  <table><tr><th>Ability</th><th>Before</th><th>After</th><th>Min</th></tr>${keys.map((k) => `<tr><td>${k}</td><td>${old.cov[k] || 0}</td><td>${now.cov[k] || 0}</td><td>${t.producers[k]}</td></tr>`).join('')}</table>`
}

function comboSources(c) {
  const cov = coverage({ cells: c.slots.map((slot) => ({ b: slot.bee, g: true })) })
  const goals = Object.keys(s.producers).filter((k) => cov[k])
  if (!goals.length) return ''
  return `<div class="note"><b>Producer targets in this pattern</b><br>${goals.map((k) => k + ' × ' + cov[k]).join(' · ')}<br>Assumes gifted ingredients. A bee already on the board only counts once.</div>`
}

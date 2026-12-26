function recipe(id) {
  const c = byId[id],
    f = fit(c, s),
    r = rating(c, s),
    h = active().find((h) => h.id === id),
    alternatives = [...inspect.d.selected, ...inspect.d.blocked].filter((x) => x.id === id)
  const matches = alternatives.map((a) => a.cells.map(coord).join(' · ')).join('<br>')
  const req = c.slots.filter((x) => x.gifted).map((x) => x.bee)
  detail(
    c.name,
    `<div class="line">${thumb(c, accents[active().indexOf(h)] || '#af802f')}<div><small>${id} · ${c.slots.length} slots · ${h ? 'In hive' : 'Recipe'}</small><h3>${esc(c.effect).replaceAll('\n', '<br>')}</h3></div></div>
 <div><b>${summary(c.needs)}</b><p>${req.length ? 'Gifted · ' + summary(count(req)) : 'No gifted requirement'}<br>${c.mutation ? c.mutation + ' mutation on every bee' : 'No mutation required'}</p></div>
 ${h && comboCheckText(s, h) ? '<p class="note">' + esc(comboCheckText(s, h)) + '</p>' : ''}
 ${matches ? `<p>Matching cells (column, row)<br>${matches}</p>` : ''}
 <div class="note"><b>${f.fit}% species fit · ${sign(f.overall)} fit score</b><br>${f.missing.length ? 'Missing ' + f.missing.join(', ') : 'All species in hive'}${f.traits.length ? ' · Check traits on ' + f.traits.join(', ') : ''}</div>
 ${f.giftGain ? `<p><b>Potential gifted gain · +${f.giftGain} pts</b><br>${f.giftBees.map((b) => b + ' +' + giftPoints(s, b)).join(' · ')}<br>Requires gifted copies. Final scores include any bonuses lost.</p>` : ''}
 ${comboSources(c)}
 ${pollenAdjustment(c, s) && f.value ? `<p>Pollen stat adjustment · ${sign(roundPoints(pollenAdjustment(c, s)))} points included</p>` : ''}
 <p><b>${s.profile} ability · ${sign(f.value)}</b>${comboContext(c, s) ? ' · ' + esc(comboContext(c, s)) : ''}<br>${esc(r.note)}</p>
 <details><summary>Updated rankings & score</summary><div class="tablewrap"><table><tr><th>Hive</th><th>Rank</th><th>Ability</th><th>Synergy</th><th>Overall</th></tr>${Object.entries(
   ratings[id],
 )
   .map(
     ([k, v]) =>
       `<tr><td>${k}</td><td>${v.Overall_rank}</td><td>${v.Ability}</td><td>${v.Synergy}</td><td>${v.Overall}</td></tr>`,
   )
   .join(
     '',
   )}</table></div><p class="muted">Reference rankings · Astra with Honeybro estimates as of ${DATA.reviewDate}. Fit score adds potential new gifted points and deducts 8 per missing copy and 4 per unconfirmed trait set from contextual ability. Final plans use whole-hive scoring.</p>${label('Ability override (−100 to 100, blank to reset)', num('override', s.overrides[id], -100, 100))}</details>
 <div>${rewardImage(c)} Discovery reward · ${esc(reward(c))}</div>
 ${label('Arrange priority', select('pref', ['Normal', 'Prefer', 'Require', 'Avoid'], s.prefs[id] || 'Normal'))}
 <div class="line wrap">${btn('place:' + id, 'Place pattern', 'move', 'outline')}${alternatives.length ? btn('priority:' + id, s.priority.includes(id) ? 'Clear priority' : 'Prioritise overlap', 'zap', 'outline') : ''}${h ? btn('replace:' + id, 'Replace combo', 'shuffle', 'outline') : ''}</div>`,
    () =>
      edit((t) => {
        if ($('pref').value === 'Normal') delete t.prefs[id]
        else t.prefs[id] = $('pref').value
        if ($('override').value === '') delete t.overrides[id]
        else t.overrides[id] = +$('override').value
      }, 'Recipe preferences saved'),
    'Save priority',
  )
}
function setup() {
  const fields = {
    profile: ['Blue', 'Diamond', 'Red', 'White', 'Mixed'],
    field: ['Pine Tree', 'Pepper', 'Spider', 'Coconut', 'Bamboo', 'Sunflower', 'Rose', 'Other'],
    tool: ['Unknown', 'Tide Popper', 'Dark Scythe', 'Gummyballer', 'Other'],
    hat: ['Unknown', 'Diamond Mask', 'Demon Mask', 'Gummy Mask', 'Other'],
  }
  const field = (k, title) => label(title, select(k, fields[k], s[k]))
  detail(
    autoView() ? 'Advanced options' : 'Optimiser',
    `${autoView() ? '' : field('profile', 'Hive profile')}
 <p class="muted">New bees are planned as gifted. Profile changes preserve custom ability targets.</p>
 ${autoView() ? '' : btn('palette:Abilities', 'Abilities · ' + goalSummary(s, inspect.cov), 'zap', 'primary')}
 <div class="line wrap">${btn('slots', 'Slot mask', 'layers', 'outline')}</div>
 ${toggle('mut', s.mut, 'Include recipes that need mutations')}${toggle('empty', s.empty, 'Leave rest empty after requirements and combos')}
 ${s.mode === 'Fill' ? toggle('improve', s.changes >= 0, 'Allow replacements and moves in Fill') + label('Maximum replacements', num('limit', Math.max(0, s.changes))) : ''}
 ${label('Gifted bonus weight (%)', num('giftWeight', s.giftWeight, 0, 200))}
 <p class="muted">100% uses the planner’s colour ratings. Set 0 to ignore bonus points or 200 to double them. Gifted abilities still count towards targets.</p>
 ${label('Number of searches', num('depth', s.depth, 1, maxSearchRounds).replace('<input ', '<input required '))}
 <p class="muted">Choose 1–10,000 base rounds per pass. More rounds take longer. The planner checks promising combo sets first. Extra combo checks and beequip comparisons can increase the progress total. Finish now previews the best valid build found so far.</p>
 <details><summary>Gear & farming conditions</summary><div class="stack"><div class="cols">${field('field', 'Field')}${field('tool', 'Collector')}${field('hat', 'Mask')}${label('Beequip case', num('caseSize', s.caseSize, 1, 15))}${label('Melody uptime %', num('melody', s.melody, 0, 100))}${label('Rage stacks', num('rage', s.rage, 0, 3))}${label('Extra colour boost stacks', num('extraBoost', s.extraBoost ?? 0, 0, 5))}${label('Extra Focus stacks', num('extraFocus', s.extraFocus ?? 0, 0, 3))}</div>
 <p class="muted">Count only stacks you can keep above the normal cap, including any duration penalties. Use 1 for a sustained 11th Blue Boost stack. Leave both at zero if unsure. Each extra stack scores once.</p>
 ${macroSwitch('macro', s)}
 ${toggle('stack', s.stack, 'Can reach the fifth field boost')}${toggle('full', s.full, 'Capacity limits farming')}${toggle('goo', s.goo, 'Goo available')}${toggle('marks', s.marks, 'Can sustain shorter marks')}<p class="muted">When capacity is off, extra storage earns no points. Field capacity also needs a matching field.</p></div></details>
 <details><summary>Combo priorities</summary>${
   Object.entries(s.prefs)
     .map(([id, v]) =>
       label(byId[id].name, select('pref' + id, ['Normal', 'Require', 'Prefer', 'Avoid'], v)),
     )
     .join('') || 'Open a combo to set its priority.'
 }</details>`,
    () =>
      edit((t) => {
        if ($('profile') && t.profile !== $('profile').value) changeProfile(t, $('profile').value)
        for (const k of Object.keys(fields)) if ($(k)) t[k] = $(k).value
        t.macro = $('macro').checked
        for (const k of ['caseSize', 'melody', 'rage', 'giftWeight']) t[k] = +$(k).value
        for (const k of ['extraBoost', 'extraFocus']) {
          const value = +$(k).value
          if (value) t[k] = value
          else delete t[k]
        }
        for (const k of ['stack', 'full', 'goo', 'marks', 'mut', 'empty']) t[k] = $(k).checked
        t.depth = $('depth').valueAsNumber
        if (t.mode === 'Fill') t.changes = $('improve').checked ? +$('limit').value : -1
        for (const id in t.prefs) {
          const v = $('pref' + id).value
          if (v === 'Normal') delete t.prefs[id]
          else t.prefs[id] = v
        }
      }, 'Options saved'),
  )
}
function newBuild(blank) {
  modal(
    blank ? 'Blank hive' : 'Start from template',
    `<div class="cols">${label('Hive profile', select('newprofile', Object.keys(abilityDefaults), s.profile))}${label('Slots', num('newslots', blank ? 50 : Math.max(25, size(s)), 25, 50))}</div><p id="template"></p><p class="muted">Suggested bottom-up mask. Edit individual slots with the hexagon tool. Your current hive is available with Undo.</p>`,
    () => {
      const a = fresh($('newprofile').value, +$('newslots').value)
      if (blank) {
        a.name = 'Blank hive'
      }
      if (!blank) a.producers = suggestedProducers(a.profile, size(a))
      a.discovered = state.discovered
      a.disabledGear = [...state.disabledGear]
      a.gearRolls = { ...state.gearRolls }
      a.caseSize = state.caseSize
      a.macro = state.macro
      page = 'Planner'
      sheet = ''
      commit(a)
      if (!blank) arrange()
    },
    blank ? 'Create hive' : 'Preview arrangement',
  )
  const update = () => {
    if ($('newslots').checkValidity())
      $('template').textContent = blank
        ? 'Start empty, with no ability targets.'
        : 'Minimum producers · ' +
          summary(suggestedProducers($('newprofile').value, Math.min(50, +$('newslots').value)))
  }
  $('newslots').oninput = $('newprofile').onchange = update
  update()
}
function settings() {
  modal(
    'Settings & data',
    `<div class="line wrap">${btn('setup', 'Arrange options', 'sliders-horizontal', 'outline')}${btn('import', 'Import', 'upload', 'outline')}${btn('export', 'Export', 'download', 'outline')}</div>
 <h3>Moving bees</h3>${toggle('individual', individual, 'Move bees individually, even in combos')}${toggle('sourceView', sourceView, 'Show source order instead of the planned overlaps')}
 <p>Pick a bee and tap a cell to paint. Select an occupied cell to move it, or tap it twice to edit traits. Use arrow keys and Enter on the board. Escape clears a tool. Ctrl/⌘ Z undoes edits.</p>
 <p><b>Build</b> can replace unlocked bees. <b>Fill</b> protects manual placements by default. <b>Reorder</b> keeps your bee instances and existing planned combo IDs.</p>
 <div class="note"><b>Mixante · ${DATA.reviewDate}</b><br>204 recipes, 46 species, 45 beequips. Translation only, one combo per bee and one copy per recipe. In-game overlap rules and slot unlock order remain unverified. Matching letters and outlines show which bees form a combo. Hover over a bee to highlight its group. The initial Blue hive is an example.</div>
 <p>Combo data from <a href="https://hive-combos.mixante.workers.dev/" target="_blank" rel="noopener">mixante’s Hive Builder</a>, used with mixante’s permission per the original project. Gifted bonuses from the <a target="_blank" rel="noopener" href="https://beeswarmsimulatorwiki.com/wiki/gifted-bee/index.html">Gifted Bee table</a>. Bee faces, beequips and rewards use the supplied Hive Builder image links. Cached copies support offline use.</p>
 <p>Ability sources from the BSS Wiki · <a href="https://beeswarmsimulatorwiki.com/wiki/bees/" target="_blank" rel="noopener">Bees</a> · <a href="https://beeswarmsimulatorwiki.com/wiki/ability-tokens/" target="_blank" rel="noopener">Ability Tokens</a> · <a href="https://beeswarmsimulatorwiki.com/wiki/passive-abilities/" target="_blank" rel="noopener">Passive Abilities</a>.</p>
 <details><summary>Scoring & changes</summary><p>Planner scoring. Astra baseline with 25 reviewed recipes and estimated adjustments by Honeybro. Only adjusted combo effects and distinct gifted bonuses score. Combo preferences break ties. Preferred gifts can tip close choices without adding points to the score. Plans must meet every ability minimum and required gifted species. Optional pollen stats adjust direct additive bonuses. Each gifted species scores once using the planner’s colour ratings and the selected weight. See Gifted for all 46 values. A planned upgrade counts as completed. Unknown gifts and mutations earn no credit. Capacity and star contributions in mixed recipes are estimated from comparable effects or split across positive lines. Manual score overrides replace these adjustments. Search results are estimates.</p><p>Added ability minimums, protected Fill, Reorder, preview, undo and portable builds. Snapshot ${DATA.hash.slice(0, 10)}.</p></details>
 ${savedBefore ? btn('restore', 'Restore previous autosave', 'history', 'outline') : ''}`,
    () => {
      individual = $('individual').checked
      sourceView = $('sourceView').checked
      closeModal()
      render()
    },
  )
}
function exportPanel(bss = false) {
  modal(
    'Export hive',
    `<div class="seg">${tab('export', 'Full project', !bss)}${tab('bss', 'BSS1', bss)}</div>
 <p>${bss ? 'BSS1 omits locks, masks, levels, producer targets and settings. Assumed gifted and mutation values become explicit. Unknown traits become ungifted or unmutated.' : 'HCP2 includes the board, traits, producer targets, profile, preferences and discovery checklist.'}</p>
 <textarea id="code" readonly rows="5">${encode(s, bss)}</textarea>
 <div class="line wrap">${btn('copy', 'Copy code', 'copy', 'primary')}${btn('download', 'Save file', 'file-down', 'outline')}${btn('image', 'Hive SVG', 'image', 'outline')}${btn('print', 'Print', 'printer', 'outline')}</div>`,
  )
}
function importPanel() {
  modal(
    'Import hive',
    `<p>Paste HCP2, BSS1, project JSON or a legacy Sonnet code. Files stay on this device.</p><input id="file" type="file" accept=".txt,.json,.hcp2"><textarea rows="6" id="code" placeholder="Paste your hive code"></textarea>`,
    () => {
      const a = decode($('code').value)
      modal(
        'Review import',
        `<h3>${esc(a.name)} · ${occupied(a).length} bees</h3><p>${summary(counts(a))}</p><p>${a.profile} · ${detect(a).selected.length} matches · ${Object.keys(a.producers).length} producer targets</p>${occupied(a).some((b) => b.extra || (b.q && !b.level)) ? '<div class="note">Unknown item fields are retained in the project. Check missing equipment levels.</div>' : ''}<p>Replaces the current board. Undo restores it.</p>`,
        () => {
          page = 'Planner'
          sheet = ''
          commit(a, 'Hive imported')
        },
        'Import hive',
      )
    },
    'Review import',
  )
  $('file').onchange = async () => {
    const f = $('file').files[0]
    if (f && f.size < 500001) $('code').value = await f.text()
    else $('error').textContent = 'Choose a file up to 500 KB.'
  }
}
function editBee(i) {
  const bee = s.cells[i]
  check(bee, 'Choose an occupied slot.')
  detail(
    bee.b + ' · ' + coord(i),
    `<div class="line">${avatar(bee.b)}<span>Gifted bonus · ${esc(gift[bee.b])}</span></div>
 ${bee.planG || bee.planM || bee.planQ ? '<div class="note">These traits are planned. Saving confirms your entries.</div>' : ''}
 <div class="cols">${label('Gifted', select('gift', ['Unknown', 'Yes', 'No'], bee.g == null ? 'Unknown' : bee.g ? 'Yes' : 'No'))}${label('Level', num('level', bee.level, 1, 25))}${label('Mutation', select('mutation', ['Unknown', 'None', ...mutations], bee.m === null ? 'Unknown' : bee.m || 'None'))}${label(
   'Beequip',
   select(
     'equip',
     [
       'None',
       ...Object.keys(gear)
         .filter((q) => !s.disabledGear.includes(q))
         .sort(),
     ],
     bee.q || 'None',
   ),
 )}</div><div id="rolls"></div>
 ${toggle('keep', bee.keep, 'Keep this bee, movement allowed') + toggle('locked', s.locked.includes(i), 'Lock this slot')}
 ${btn('erase:' + i, 'Remove bee', 'eraser', 'outline')}`,
    () =>
      edit((t) => {
        const b = t.cells[i]
        b.g = [null, true, false][$('gift').selectedIndex]
        b.level = +$('level').value || null
        b.m = [null, '', ...mutations][$('mutation').selectedIndex]
        delete b.planM
        delete b.planG
        delete b.planQ
        b.auto = false
        delete b.q
        delete b.qd
        delete b.rollAbilities
        if ($('equip').value !== 'None') {
          b.q = $('equip').value
          const rolled = (rollOptions[b.q] || []).filter((_, j) => $('abilityRoll' + j).checked)
          if (rolled.length) b.rollAbilities = rolled
          b.qd = {
            p: +$('potential').value,
            s: gear[b.q].stats.map((r, j) =>
              r.fixed ? (bee.qd?.s[j] ?? null) : $('roll' + j).value === '' ? null : +$('roll' + j).value,
            ),
          }
        }
        {
          b.keep = $('keep').checked
          t.locked = t.locked.filter((x) => x !== i)
          if ($('locked').checked) t.locked.push(i)
        }
      }),
    'Confirm traits',
  )
  const rolls = () => {
    const q = $('equip').value,
      item = gear[q],
      old = q === bee.q ? bee.qd : null
    $('rolls').innerHTML = item
      ? `<div class="stack"><b>${gearImage(q)} Level ${item.lvl}+ · Limit ${item.limit} ${esc(item.types?.join(', ') || item.color || '')}</b>${label('Potential', num('potential', old?.p ?? 0, 0, 5))}${item.stats.map((r, j) => (r.fixed ? esc(r.stat) : label(esc(r.kind + ' · ' + r.stat + ' (' + r.min + ' to ' + r.max + (r.pct ? '%' : '') + ')'), `<input type="number" step="any" id="roll${j}" value="${old?.s[j] ?? ''}" placeholder="Unknown">`))).join('')}${rollOptions[q] ? '<b>Optional abilities on this item</b>' + rollOptions[q].map((k, j) => toggle('abilityRoll' + j, q === bee.q && bee.rollAbilities?.includes(k), k)).join('') : ''}<small>Baseline ranges only. Check waxed rolls manually.</small></div>`
      : ''
  }
  $('equip').onchange = rolls
  rolls()
}
function compareSaved(current, saved) {
  // Hold the scoring model and targets fixed. Loading still restores
  // the complete snapshot with its own weights, priorities and field.
  const candidate = { ...current, cells: saved.cells, mode: 'Build' }
  const constraints =
    invalid(candidate) ||
    (shortfalls(candidate).length || missingGifts(candidate).length
      ? 'The saved hive misses current ability or gifted requirements.'
      : '')
  return `<div class="note">Both layouts use your current ${esc(current.profile)} settings. Opening the saved hive restores its own settings.${constraints ? `<br><b>${esc(constraints)}</b>` : ''}</div>${compare(current, candidate)}`
}
function compare(a, b) {
  const old = evaluate(a),
    now = evaluate(b),
    ids = (o) => o.d.selected.map((h) => h.id)
  const rows = (obj, obj2) =>
    [...new Set([...Object.keys(obj), ...Object.keys(obj2)])]
      .map((k) => [k, obj[k] || 0, obj2[k] || 0])
      .filter(([k, x, y]) => x !== y)
      .map(
        ([k, x, y]) =>
          `<tr><td>${esc(k)}</td><td>${+x.toFixed(1)}</td><td>${+y.toFixed(1)}</td><td>${sign(+(y - x).toFixed(1))}</td></tr>`,
      )
      .join('')
  const delta = (x, y, fn = (v) => v) =>
    x
      .filter((k) => !y.includes(k))
      .map(fn)
      .join(', ') || 'None'
  const changes = changesList(a, b)
  return `${!changes.length ? '<div class="note">This plan keeps the current layout.</div>' : ''}<h3>Plan score · ${old.total} to ${now.total} (${sign(+(now.total - old.total).toFixed(1))})</h3>
 <p>${changeCount(a, b)} removed · ${occupied(b).filter((x) => x.planG).length} planned gifts · ${occupied(b).filter((x) => x.planM).length} planned mutations</p>
 <p><b>Gained</b> · ${esc(delta(ids(now), ids(old), (k) => byId[k].name))}<br><b>Lost</b> · ${esc(delta(ids(old), ids(now), (k) => byId[k].name))}</p>
 ${giftSummaryRequired(b)}${producerComparison(b, old, now)}${gearSummary(b)}${giftChanges(a, b, old, now)}
 ${now.d.diff ? '<p class="note">Source-order activation differs from the planned set.</p>' : ''}
 <table><tr><th>Changes</th><th>Before</th><th>After</th><th>Diff</th></tr>${rows(old.parts, now.parts)}${rows(old.n, now.n)}${rows(old.cov, now.cov)}</table>
 <details><summary>Move checklist · ${changes.length}</summary>${changes.map((x) => esc(x)).join('<br>')}</details>`
}
function changesList(a, b) {
  if (b.mode === 'Reorder' && !changeCount(a, b) && occupied(a).length === occupied(b).length)
    return moves(a, b)
  const describe = (x) =>
    x
      ? [
          x.b,
          x.g ? '★' : '',
          x.m,
          x.q,
          x.rollAbilities?.join(' + '),
          x.planQ ? '(Lv ' + gear[x.q].lvl + '+)' : '',
        ]
          .filter(Boolean)
          .join(' ')
      : 'Empty'
  return all
    .filter((i) => JSON.stringify(a.cells[i]) !== JSON.stringify(b.cells[i]))
    .map((i) => coord(i) + ' · ' + describe(a.cells[i]) + ' → ' + describe(b.cells[i]))
}
function review() {
  const b = result[Math.max(0, option)].state
  detail(
    result[0].swap ? 'Review gifted swap' : 'Review arrangement',
    `<div class="line wrap">${result.map((x, i) => tab('candidate:' + i, (x.swap ? x.swap.b : 'Plan ' + (i + 1)) + ' · ' + x.score, option === i)).join('')}</div>${result[option].swap ? `<div class="note"><b>${esc(changesList(state, b)[0])}</b><br>${esc(gift[result[option].swap.b])}</div>` : ''}${compare(state, b)}
 <div class="line wrap">${btn('closeDetail', 'View board', 'eye', 'outline')}${btn('snapshot', 'Save as new', 'save', 'outline')}${btn('checklist', 'Checklist', 'download', 'outline')}${btn('discard', 'Discard', '', 'danger')}</div>`,
    applyPlan,
    'Apply plan',
  )
}
function ranked(term = query, facetFilter = facet, sortBy = sort) {
  const list = combos
    .filter((c) => matchQuery(c, term))
    .map((c) => fit(c, s))
    .filter(
      (f) =>
        ({
          'All combos': true,
          'No mutation': !f.c.mutation,
          'Needs mutation': !!f.c.mutation,
          Undiscovered: !s.discovered.includes(f.c.id),
          Discovered: s.discovered.includes(f.c.id),
          'In hive': f.fit === 100,
          Useful: f.value > 0,
          'No missing traits': f.fit === 100 && !f.traits.length,
        })[facetFilter],
    )
  return list.sort((a, b) =>
    sortBy === 'Ability'
      ? b.value - a.value
      : sortBy === 'Size'
        ? a.c.slots.length - b.c.slots.length
        : sortBy === 'Name'
          ? a.c.name.localeCompare(b.c.name)
          : sortBy === 'Fewest missing'
            ? a.missing.length - b.missing.length || a.traits.length - b.traits.length
            : sortBy === 'Updated rank'
              ? (rating(a.c, s).Overall_rank || 0) - (rating(b.c, s).Overall_rank || 0)
              : b.overall - a.overall,
  )
}
function buildsList() {
  return [s, ...archive]
    .map(
      (
        x,
        j,
      ) => `<div class="box"><h3>${esc(x.name)} ${!j ? '· Current' : ''}</h3><p>${x.profile} · ${occupied(x).length} bees · ${detect(x).selected.length} matches</p>
 <div class="row wrap">${j ? btn('load:' + (j - 1), 'Open', 'folder-open', 'outline') + btn('compare:' + (j - 1), 'Compare', 'arrow-left-right', 'outline') : btn('export', 'Export', 'download', 'outline')}${ib('rename:' + j, 'pencil', 'Rename')}${ib('duplicate:' + j, 'copy', 'Duplicate')}${j ? ib('delete:' + (j - 1), 'trash-2', 'Delete snapshot') : ''}</div></div>`,
    )
    .join('')
}
function estimate() {
  const lines = active().flatMap((h) =>
    byId[h.id].lines
      .filter((r) => r.op === 'multiply' || (r.op === 'add' && r.unit === '%'))
      .map((r) => [byId[h.id].name, r]),
  )
  const choices = ['Custom effect', ...lines.map(([name, r]) => name + ' · ' + r.raw)]
  modal(
    'Stat change estimate',
    `<p>Try one effect on its own stat. Enter a baseline that excludes this effect. Pooling and stacking can vary in the game.</p>
 ${label('Effect', select('statline', choices, choices[1] || choices[0]))}
 <div class="cols">${label('Starting value (%)', num('base', 400, 1, 10000000))}${label('Operation', select('op', ['Percentage points', 'Multiplier'], 'Percentage points'))}</div>
 ${label('Amount', '<input type="number" min="-100" step="any" value="10" id="amount">')}
 <p class="note" id="delta"></p><p class="muted">This example assumes one additive pool or a separate multiplier. It does not change the plan score.</p>`,
  )
  const update = () => {
    const b = +$('base').value,
      v = +$('amount').value,
      n = $('op').selectedIndex ? b * v : b + v
    $('delta').textContent =
      b > 0 && n >= 0
        ? b +
          '% to ' +
          Number(n.toFixed(3)) +
          '% · ' +
          sign(Number((100 * (n / b - 1)).toFixed(3))) +
          '% relative change'
        : 'Enter positive stat values.'
  }
  const load = () => {
    const r = lines[$('statline').selectedIndex - 1]?.[1]
    if (r) {
      $('amount').value = r.amount
      $('op').selectedIndex = Number(r.op === 'multiply')
    }
    update()
  }
  $('statline').onchange = load
  for (const id of ['amount', 'base', 'op']) $(id).oninput = update
  load()
}

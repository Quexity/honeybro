let scrollYList = 0,
  bestPreview = null
const newId = () => Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9)
function stop() {
  request++
  worker?.terminate()
  worker = null
  bestPreview = null
  result = null
  option = 0
}
function arrange(substitutions = false, compareBalloons = false) {
  stop()
  closeModal()
  resetSelection()
  page = 'Planner'
  sheet = ''
  const id = request,
    rev = revision
  try {
    const source = $('appcode').textContent.split('\n// PORTABLE\n')[0] + '\nself.onmessage=workerHandler'
    const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))
    worker = new Worker(url)
    URL.revokeObjectURL(url)
    worker.onerror = () => {
      stop()
      render()
      toast('Worker unavailable. Try opening this build in a modern browser.')
    }
    worker.onmessage = (e) => {
      const m = e.data
      if (m.id !== request || revision !== rev) return
      if (m.champion) {
        bestPreview = m.champion
        if ($('finishSearch')) $('finishSearch').hidden = false
        if ($('running')) $('running').textContent = 'Best so far · ' + bestPreview.score + ' pts'
        return
      }
      if (!m.result) {
        if (!m.total && preferredGifts(state).length) {
          if ($('running')) $('running').textContent = 'Checking preferred gifts…'
          return
        }
        if ($('running'))
          $('running').textContent =
            (m.minimum ? m.minimum + ' Buoyants · ' : 'Arranging · ') +
            m.done +
            ' / ' +
            m.total +
            (m.best != null ? ' · ' + m.best + ' pts' : '')
        return
      }
      stop()
      if (m.result.reason) {
        previewOnly = false
        closeModal()
        render()
        modal(
          substitutions ? 'Gifted swaps' : 'Arrangement unavailable',
          `<p>${esc(m.result.reason)}</p>${btn('gearSetup', 'Beequips', 'package', 'outline')}${btn('setup', 'Check options', 'sliders-horizontal', 'outline')}${btn('palette:Abilities', 'Edit producers', 'zap', 'outline')}`,
        )
        return
      }
      presentSearch(m.result)
    }
    worker.postMessage({ id, state, hash: DATA.hash, substitutions, compareBalloons })
    render()
  } catch {
    stop()
    render()
    toast('Worker unavailable. Manual editing and export are still available.')
  }
}
function presentSearch(answer) {
  result = answer.candidates
  option = answer.selected ?? 0
  result.selected = option
  result.failed = answer.failed || []
  page = 'Planner'
  previewOnly = false
  closeModal()
  render()
  if (guided) {
    $('buildScroll').scrollTop = 0
    $('buildScroll').querySelector('h1')?.focus({ preventScroll: true })
  } else review()
}
function applyPlan() {
  const t = result[option].state
  stop()
  previewOnly = false
  commit(t, 'Arrangement applied')
  if (autoView()) $('buildScroll').scrollTop = 0
}
function download(name, text, type = 'text/plain') {
  const a = document.createElement('a')
  a.download = name
  a.href = URL.createObjectURL(new Blob([text], { type }))
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
function navigate(p) {
  closeModal()
  resetSelection()
  full = false
  sheet = ''
  previewOnly = false
  if (p === 'Manual' || p === 'Planner') guided = p === 'Planner'
  page = p === 'Manual' ? 'Planner' : p
  render()
  if ($('biglist')) $('biglist').scrollTop = scrollYList
}
function nextMask(t, closed) {
  check(
    closed.every((i) => !t.locked.includes(i)),
    'Unlock affected slots first.',
  )
  for (const i of closed)
    if (t.cells[i]) {
      t.cells[i] = null
    }
  t.closed = closed
}
function resize() {
  modal(
    'Hive slots',
    `<p>Use a suggested bottom-up mask or choose cells by hand. Closing occupied cells clears those bees and their equipment. Ability targets stay unchanged.</p>${label('Unlocked slots', num('size', Math.max(25, size(s)), 25, 50))}${btn('tool:mask', 'Edit individual slots', 'hexagon', 'outline')}`,
    () => edit((t) => nextMask(t, mask(+$('size').value))),
    'Use suggested mask',
  )
}
function useBee(b) {
  resetSelection()
  paint = b
  tool = 'paint'
  sheet = ''
  page = 'Planner'
  render()
}
function erase(i) {
  check(!state.locked.includes(i), 'Unlock this cell first')
  if (state.cells[i])
    edit(
      (t) => {
        t.cells[i] = null
      },
      'Bee removed · Undo to restore',
      tool !== 'erase',
    )
}
function patternAt(id, i) {
  return places[id].find((p) => p[0] === i && p.every((x) => !state.closed.includes(x)))
}
function pickPattern(id) {
  if (page !== 'Planner') {
    scrollYList = $('biglist').scrollTop
  }
  navigate('Manual')
  pattern = id
  tool = 'pattern'
  render()
  toast('Select the first cell of the pattern to preview it.')
  const p = places[id].find((p) => p.every((i) => !state.closed.includes(i) && !state.locked.includes(i)))
  if (p) previewAt(p[0], id)
}
function manualPattern(id, i) {
  const p = patternAt(id, i),
    c = byId[id]
  check(p, 'This pattern would cross a closed cell or hive edge.')
  check(!p.some((k) => state.locked.includes(k)), 'Unlock the affected cells first.')
  const a = { ...state, producers: {}, mode: 'Build' },
    fixed = new Set(all.filter((k) => !p.includes(k)))
  const t = construct({ ...a, empty: true }, [{ id, p }], fixed)
  check(t, 'Check traits and unique event bees. Move any conflicting event bee first.')
  const next = { ...state, cells: t.cells }
  for (const k of p) next.cells[k] = { ...next.cells[k], auto: false }
  const err = invalid(next)
  check(!err, err)
  detail(
    'Place ' + c.name,
    `<div class="line">${thumb(c)}<b>${esc(effect(c))}</b></div>${p.map((k) => `<div>${coord(k)} · ${state.cells[k]?.b || 'Empty'} → <b>${next.cells[k].b}</b></div>`).join('')}<p>${c.mutation || 'No mutation required'}. Undo restores the previous layout.</p>`,
    () => commit(next, 'Pattern placed'),
    'Place entire pattern',
  )
  previewAt(i, id)
}
function relocate(i, j) {
  if (i === j) {
    resetSelection()
    render()
    return editBee(i)
  }
  const h = !individual && active().find((h) => h.cells.includes(i)),
    a = h ? h.cells : [i]
  const b = a.map((k) => at(grid[k].c + grid[j].c - grid[i].c, grid[k].up + grid[j].up - grid[i].up))
  check(
    ![...a, ...b].some((x) => x === undefined || state.closed.includes(x) || state.locked.includes(x)),
    'Move blocked by an edge, closed slot or lock.',
  )
  const next = copy(state),
    out = a.filter((x) => !b.includes(x)),
    inside = b.filter((x) => !a.includes(x))
  const manual = (x) => (x ? { ...x, auto: false } : null)
  out.forEach((x, k) => (next.cells[x] = manual(state.cells[inside[k]])))
  b.forEach((x, k) => (next.cells[x] = manual(state.cells[a[k]])))
  if (inside.some((x) => state.cells[x]))
    modal(
      h ? 'Move ' + byId[h.id].name : 'Swap bees',
      `<p>${changesList(state, next).map(esc).join('<br>')}</p>${h ? btn('single:' + i, 'Move this bee individually', 'move', 'outline') : ''}`,
      () => commit(next),
      'Confirm swap',
    )
  else commit(next)
}
function boardClick(i) {
  if (autoView()) return slotInfo(i)
  if (result) {
    review()
    return
  }
  focus = i
  const x = s.cells[i],
    locked = s.locked.includes(i),
    closed = s.closed.includes(i)
  if (tool === 'mask') {
    const apply = () =>
      edit((t) => nextMask(t, closed ? t.closed.filter((j) => j !== i) : t.closed.concat(i)), null, false)
    if (x) modal('Close slot ' + coord(i), 'Remove ' + x.b + ' and its equipment?', apply, 'Close slot')
    else apply()
    return
  }
  check(!closed, 'Open this slot with the hexagon tool first.')
  if (tool === 'lock')
    return edit(
      (t) => (t.locked = locked ? t.locked.filter((k) => k !== i) : t.locked.concat(i)),
      null,
      false,
    )
  if (tool === 'mutation') return editBee(i)
  check(!locked, 'Unlock this slot before editing.')
  if (pattern) return manualPattern(pattern, i)
  if (tool === 'gift') {
    check(x, 'Choose a bee.')
    return edit(
      (t) => {
        const b = t.cells[i]
        b.g = !b.g
        delete b.planG
        b.auto = false
      },
      null,
      false,
    )
  }
  if (tool === 'erase') return erase(i)
  if (paint) {
    const a = copy(state),
      name = paint
    const current = events.includes(name) ? a.cells.findIndex((b) => b?.b === name) : -1
    if (current === i) return editBee(i)
    check(current < 0 || !s.locked.includes(current), 'This event bee is locked.')
    let b = current >= 0 ? a.cells[current] : null
    if (!b) b = { id: newId(), b: name, g: true, planG: true, m: '', level: null }
    a.cells[i] = { ...b, auto: false }
    if (current >= 0) a.cells[current] = x
    const done = () => commit(a, 'Placed ' + name, false)
    if (x || current >= 0)
      modal(
        'Place ' + name,
        `<p>${current >= 0 ? 'Move the unique event bee from ' + coord(current) + ' to ' + coord(i) + (x ? ' and swap with ' + x.b : '') : 'Replace ' + x.b + ' with ' + name + ' at ' + coord(i)}?</p>`,
        done,
        'Place bee',
      )
    else done()
    return
  }
  if (from !== null) return relocate(from, i)
  if (x) {
    from = i
    render()
    highlight(active().find((h) => !individual && h.cells.includes(i))?.cells || [i], 'glow')
  } else {
    showPalette('Bees')
    toast('Select a bee in the palette first.')
  }
}
function snapshot(x = s, j = null) {
  modal(
    j == null ? 'Save as new build' : 'Rename build',
    label(
      'Build name',
      `<input id="savename" maxlength="80" required value="${esc(x.name + (j === null ? ' copy' : ''))}">`,
    ),
    () => {
      const t = { ...copy(x), name: $('savename').value.trim() }
      check(t.name, 'Enter a name.')
      if (j === 0) return commit(t)
      if (j == null) archive.unshift(t)
      else archive[j - 1] = t
      archive.length = Math.min(archive.length, 50)
      save()
      closeModal()
      render()
      toast(persist ? 'Build saved' : 'Storage unavailable. Export a copy.')
    },
  )
}
function catalogCSV() {
  const rows = [
    [
      'ID',
      'Combo',
      'Profile',
      'Ability',
      'Fit',
      'Size',
      'Fit score',
      'Potential gifted points',
      'New gifted species',
      'Missing',
      'Check traits',
      'Assessment',
    ],
    ...ranked().map((f) => [
      f.c.id,
      f.c.name,
      s.profile,
      f.value,
      f.fit,
      f.c.slots.length,
      f.overall,
      f.giftGain,
      f.giftBees.join(', '),
      f.missing.join(', '),
      f.traits.join(', '),
      rating(f.c, s).note,
    ]),
  ]
  download(
    'hive-ratings.csv',
    rows.map((r) => r.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(',')).join('\r\n'),
    'text/csv',
  )
}
function act(action) {
  const [a, k] = action.split(':'),
    i = +k
  if (
    result &&
    [
      'bee',
      'tool',
      'place',
      'edit',
      'replace',
      'mode',
      'setup',
      'gearSetup',
      'slots',
      'nav',
      'arrange',
      'substitutions',
      'buildmenu',
      'priority',
      'paint',
      'adjustGoal',
      'reduceGoal',
      'resetGoals',
      'profileGoals',
      'discover',
    ].includes(a)
  ) {
    review()
    return
  }
  if (autoView() && guidedAction(a, k)) return
  switch (a) {
    case 'gearSetup':
      gearSetup()
      break
    case 'closeDetail':
      if (autoView()) {
        closeModal()
        break
      }
      sheet = ''
      render()
      $('readout').scrollTop = panelScroll[inspector] || 0
      break
    case 'close':
      closeModal()
      break
    case 'nav':
      navigate(k)
      break
    case 'menu':
      modal(
        'Hive Combos',
        Object.entries(navs)
          .map(([p, ic]) => btn('nav:' + p, navLabels[p], ic, 'outline'))
          .join('') +
          btn('import', 'Import hive', 'upload') +
          btn('export', 'Export', 'download'),
      )
      break
    case 'settings':
      settings()
      break
    case 'estimate':
      estimate()
      break
    case 'buildmenu':
      modal(
        s.name,
        `<div class="stack">${btn('template', 'Start from template', 'layout-grid', 'primary')}${btn('import', 'Import hive', 'upload', 'outline')}${btn('blank', 'Blank hive', 'plus', 'outline')}${btn('snapshot', 'Save as new build', 'save', 'outline')}${btn('rename:0', 'Rename current build', 'pencil', 'outline')}${btn('nav:Builds', 'Saved builds', 'folder-open', 'outline')}${btn('example', 'Load Blue example', 'hexagon', 'outline')}</div>`,
      )
      break
    case 'example':
      commit({ ...starter(), discovered: state.discovered })
      break
    case 'blank':
    case 'template':
      newBuild(a === 'blank')
      break
    case 'slots':
      resize()
      break
    case 'setup':
      setup()
      break
    case 'mode':
      edit((t) => {
        t.mode = k
      }, { Build: 'Rebuild unlocked slots around your ability targets.', Fill: 'Manually placed bees stay in position.', Reorder: 'Keep bee instances and active combos.' }[k])
      break
    case 'giftView':
      giftView = k
      if (autoView()) guidedReport('Gifted')
      else render()
      break
    case 'substitutions':
      arrange(true)
      break
    case 'arrange':
      if ($('detailForm') && $('giftWeight')) {
        $('detailForm').requestSubmit()
        if ($('detailForm')) break
      }
      arrange()
      break
    case 'finishSearch':
      if (worker && bestPreview) {
        const champion = bestPreview
        stop()
        presentSearch({ candidates: [champion] })
      }
      break
    case 'stop':
    case 'discard':
      previewOnly = false
      stop()
      closeModal()
      render()
      if (autoView()) $('buildScroll').scrollTop = 0
      toast(a === 'stop' ? 'Search cancelled' : 'Preview discarded')
      break
    case 'apply':
      applyPlan()
      break
    case 'candidate':
      option = i
      render()
      if (!guided || $('modal').open) review()
      break
    case 'review':
      review()
      break
    case 'checklist':
      download('moves.txt', changesList(state, s).join('\n'))
      break
    case 'reorganise': {
      if (worker || result) break
      const next = reorganiseHive(state)
      if (next) commit(next, 'Hive reorganised · Undo to restore')
      else toast('No tidier layout found with these combos and locks')
      break
    }
    case 'undo':
    case 'redo': {
      const [src, dest] = a === 'undo' ? [back, ahead] : [ahead, back]
      if (src.length) {
        stop()
        dest.push(state)
        state = src.pop()
        revision++
        resetSelection()
        save()
        render()
      }
      break
    }
    case 'restore':
      commit(validate(savedBefore))
      break
    case 'palette':
      showPalette(k)
      break
    case 'inspector':
      showPanel(k)
      break
    case 'sheet':
      if (k === 'Setup') return setup()
      if (sheet === k) {
        sheet = ''
        render()
        break
      }
      if (k === 'Active') showPanel('Active')
      else showPalette(k)
      break
    case 'expand':
      full = !full
      sheet = ''
      render()
      break
    case 'effects':
      showEffects = !showEffects
      render()
      break
    case 'lines':
      lines = !lines
      render()
      break
    case 'arbitrate':
      sourceView = !sourceView
      render()
      if (autoView()) guidedReport('Active')
      break
    case 'filter':
      modal(
        'Filter bees',
        label('Show', select('filter', ['All colours', 'Blue', 'Red', 'Colorless', 'In hive'], filter)),
        () => {
          filter = $('filter').value
          closeModal()
          render()
          $('beelist').scrollTop = 0
        },
        'Apply',
      )
      break
    case 'bee':
      if (paint === k) {
        resetSelection()
        render()
      } else useBee(k)
      break
    case 'tool':
      if (autoView()) navigate('Manual')
      closeModal()
      sheet = ''
      {
        const last = tool
        resetSelection()
        if (last !== k) tool = k
        if (tool === 'paint') {
          if (palette !== 'Bees') showPalette('Bees')
          palette = 'Bees'
          if (matchMedia('(max-width:960px)').matches) sheet = 'Bees'
          toast('Choose a bee to paint.')
        }
      }
      render()
      break
    case 'deselect':
      resetSelection()
      render()
      break
    case 'zoomin':
    case 'zoomout':
    case 'fit':
      zoom = a === 'fit' ? 1 : Math.min(3, Math.max(0.7, zoom + (a === 'zoomin' ? 0.25 : -0.25)))
      render()
      $('pan').scrollLeft = ($('pan').scrollWidth - $('pan').clientWidth) / 2
      break
    case 'adjustGoal':
    case 'reduceGoal':
      setProducer(i, (state.producers[skillNames[i]] || 0) + (a === 'adjustGoal' ? 1 : -1))
      break
    case 'resetGoals':
    case 'profileGoals':
      edit(
        (t) => {
          t.producers = a === 'resetGoals' ? {} : suggestedProducers(t.profile, size(t))
        },
        a === 'resetGoals' ? 'Producer targets cleared' : 'Applied ' + s.profile + ' targets',
      )
      break
    case 'place':
      pickPattern(k)
      break
    case 'recipe':
      recipe(k)
      if ($('detailForm')) highlight(active().find((h) => h.id === k)?.cells || [])
      break
    case 'priority':
      edit(
        (t) =>
          (t.priority = t.priority.includes(k) ? t.priority.filter((v) => v !== k) : [k, ...t.priority]),
      )
      break
    case 'replace':
      edit((t) => (t.prefs[k] = 'Avoid'))
      arrange()
      break
    case 'edit':
      editBee(i)
      if (i < 50) highlight([i])
      break
    case 'erase':
      erase(i)
      break
    case 'single':
      individual = true
      from = i
      closeModal()
      render()
      break
    case 'snapshot':
      snapshot()
      break
    case 'duplicate':
    case 'rename':
      snapshot(i ? archive[i - 1] : state, a === 'duplicate' ? null : i)
      break
    case 'delete':
      modal(
        'Delete build',
        'Delete the saved copy of ' + esc(archive[i].name) + '?',
        () => {
          archive.splice(i, 1)
          save()
          closeModal()
          render()
        },
        'Delete',
      )
      break
    case 'compare':
      modal(
        'Compare with ' + archive[i].name,
        compareSaved(state, archive[i]),
        () => act('load:' + i),
        'Use saved hive',
      )
      break
    case 'load':
      page = 'Planner'
      commit({ ...copy(archive[i]), discovered: state.discovered })
      break
    case 'import':
      importPanel()
      break
    case 'export':
    case 'bss':
      exportPanel(a === 'bss')
      break
    case 'copy':
      $('code').select()
      $('error').textContent = 'Press Ctrl/⌘ C to copy.'
      navigator.clipboard
        ?.writeText($('code').value)
        .then(() => {
          $('error').textContent = 'Code copied.'
        })
        .catch(() => {
          $('error').textContent = 'Press Ctrl/⌘ C to copy.'
        })
      break
    case 'download':
      download('hive.txt', $('code').value)
      break
    case 'print':
      closeModal()
      if (page !== 'Planner') navigate('Manual')
      window.print()
      break
    case 'image':
      download(
        'hive.svg',
        boardSVG()
          .replace(
            '<svg id="hive"',
            `<svg xmlns="http://www.w3.org/2000/svg" width="${comboMap().view.split(' ')[2] * 2}" height="${comboMap().height * 2}"`,
          )
          .replace(/<g data-i="0"/, '<defs>' + symbols(true) + '</defs><g data-i="0"'),
        'image/svg+xml',
      )
      break
    case 'reviewedCSV':
      download('Honeybro_estimates.csv', reviewedCSV, 'text/csv')
      break
    case 'rawCSV':
      download('Hive_Overall.csv', rawCSV, 'text/csv')
      break
    case 'csv':
      catalogCSV()
      break
    case 'discover':
      edit(
        (t) =>
          (t.discovered = t.discovered.includes(k)
            ? t.discovered.filter((x) => x !== k)
            : t.discovered.concat(k)),
      )
      break
    case 'runeReset':
      rune = []
      render()
      break
    case 'runeCell':
      if (rune.includes(i)) rune = rune.filter((v) => v !== i)
      else if (rune.length < 6) rune.push(i)
      render()
      document.querySelector('[data-act="runeCell:' + i + '"]')?.focus({ preventScroll: true })
      break
    case 'moreDiscovery':
      discoveryLimit += 20
      render()
      break
    case 'suggestMore':
      suggestedLimit += 24
      if (autoView()) guidedReport('Suggested')
      else render()
      break
    case 'moreCombos':
      comboLimit += 32
      render()
      break
  }
}

function guard(fn) {
  try {
    fn()
  } catch (e) {
    if ($('modal').open) $('error').textContent = e.message
    else if ($('detailError')) $('detailError').textContent = e.message
    else toast(e.message)
  }
}
function previewAt(i, id, b) {
  const p = id ? patternAt(id, i) : [i]
  if (!p || p.some((j) => s.locked.includes(j) || s.closed.includes(j))) {
    highlight(p || [i], 'bad')
    return
  }
  const key = (id || b) + ':' + i
  if ($('proposed')?.dataset.key === key) return
  highlight(p, 'ghost')
  const ghost = document.createElementNS('http://www.w3.org/2000/svg', 'g')
  ghost.id = 'proposed'
  ghost.dataset.key = key
  ghost.setAttribute('pointer-events', 'none')
  ghost.innerHTML = p
    .map((j, k) => {
      const name = id ? byId[id].slots[k].bee : b,
        [x, y] = xy(j)
      return `<g transform="translate(${x} ${y})"><polygon points="${points(0, 0, 29)}" fill="${rarity[bees[name].rarity]}" stroke="#4331a9" stroke-width="3" stroke-dasharray="6 3"/><use href="#bee-${name}" x="-18" y="-18" width="36" height="36"/></g>`
    })
    .join('')
  $('hive').append(ghost)
}
function highlight(a = [], cls = 'glow') {
  $('proposed')?.remove()
  document
    .querySelectorAll('.cell.glow,.cell.ghost,.cell.bad')
    .forEach((el) => el.classList.remove('glow', 'ghost', 'bad'))
  a.forEach((i) => document.querySelector('[data-i="' + i + '"]')?.classList.add(cls))
}
document.addEventListener('submit', (e) => {
  e.preventDefault()
  guard(() => (e.target.id === 'detailForm' ? sideAction?.() : modalAction?.()))
})
document.addEventListener('click', (e) =>
  guard(() => {
    const btn = e.target.closest('[data-act]'),
      cell = e.target.closest('[data-i]')
    if (btn) return act(btn.dataset.act)
    if (cell) return boardClick(+cell.dataset.i)
    if (e.target.matches('.work.open')) {
      sheet = ''
      render()
    }
    if (e.target === $('modal')) closeModal()
  }),
)
document.addEventListener('input', (e) => {
  switch (e.target.id) {
    case 'query':
    case 'facet':
    case 'sort':
      if (e.target.id === 'query') query = e.target.value
      if (e.target.id === 'facet') facet = e.target.value
      if (e.target.id === 'sort') sort = e.target.value
      comboLimit = 32
      $('beelist').innerHTML = paletteBody()
      $('beelist').scrollTop = 0
      break
    case 'discoveryQuery':
    case 'discoveryView':
      if (e.target.id === 'discoveryQuery') discoveryQuery = e.target.value
      else discoveryView = e.target.value
      discoveryLimit = 20
      $('discoveries').innerHTML = discoveryList()
      break
    case 'cq':
    case 'rankHive':
      if (e.target.id === 'cq') cq = e.target.value
      else rankHive = e.target.value
      $('biglist').innerHTML = rawRankings()
      $('biglist').scrollTop = 0
      break
  }
})
function focusCombo(member) {
  const hive = $('hive')
  if (!hive) return
  const on = lines && member >= 0
  hive.classList.toggle('isolating', on)
  hive.querySelectorAll('[data-member],[data-group]').forEach((el) => {
    el.classList.toggle('inCombo', on && Number(el.dataset.member ?? el.dataset.group) === member)
  })
}
document.addEventListener('mouseover', (e) => {
  const h = e.target.closest('[data-highlight]'),
    cell = e.target.closest('[data-i]')
  const box = e.target.closest('.effectBox')
  if (box) focusCombo(+box.dataset.group)
  if (h?.dataset.highlight) highlight(h.dataset.highlight.split(',').map(Number))
  if (cell) {
    const i = +cell.dataset.i,
      tip = $('tip')
    if (!pattern && !paint && !drag) focusCombo(+cell.dataset.member)
    const combo = slotCombo(i)
    tip.replaceChildren()
    if (combo) {
      const heading = document.createElement('strong')
      heading.textContent = combo
      tip.append(heading)
    }
    tip.append(cell.dataset.slotLabel)
    tip.style.display = 'block'
    tip.style.left = Math.min(innerWidth - tip.offsetWidth - 8, e.clientX + 18) + 'px'
    const above = e.clientY - tip.offsetHeight - 10
    tip.style.top =
      Math.max(4, above >= 4 ? above : Math.min(e.clientY + 16, innerHeight - tip.offsetHeight - 4)) + 'px'
    if (pattern || paint) previewAt(i, pattern, paint)
  }
})
document.addEventListener('mouseout', (e) => {
  if (e.target.closest('.effectBox')) focusCombo(-1)
  if (e.target.closest('[data-highlight]')) highlight()
  if (e.target.closest('[data-i]')) {
    focusCombo(-1)
    $('tip').style.display = 'none'
    if (pattern || paint) highlight()
  }
})
document.addEventListener('dragstart', (e) => {
  const x = e.target.closest('[draggable=true]')
  if (!x || result || page !== 'Planner' || guided) {
    e.preventDefault()
    return
  }
  drag = { bee: x.dataset.bee, id: x.dataset.combo }
  e.dataTransfer.setData('text/plain', drag.bee || drag.id)
  e.dataTransfer.effectAllowed = 'copy'
})
document.addEventListener('dragover', (e) => {
  const cell = e.target.closest('[data-i]')
  if (!drag) return
  if (!cell) {
    highlight()
    return
  }
  e.preventDefault()
  previewAt(+cell.dataset.i, drag.id, drag.bee)
})
document.addEventListener('drop', (e) =>
  guard(() => {
    e.preventDefault()
    const cell = e.target.closest('[data-i]'),
      d = drag
    drag = null
    highlight()
    if (!cell || !d) return
    const i = +cell.dataset.i
    if (d.id) manualPattern(d.id, i)
    else {
      useBee(d.bee)
      boardClick(i)
    }
  }),
)
document.addEventListener('dragend', () => {
  highlight()
  drag = null
})
let press = null
document.addEventListener('pointerdown', (e) => {
  const cell = e.target.closest('[data-i]')
  press =
    e.isPrimary &&
    e.pointerType === 'mouse' &&
    !autoView() &&
    cell &&
    tool === 'move' &&
    !result &&
    s.cells[+cell.dataset.i]
      ? { i: +cell.dataset.i, x: e.clientX, y: e.clientY }
      : null
})
document.addEventListener('pointercancel', () => {
  press = null
})
document.addEventListener('pointermove', (e) => {
  if (press && Math.hypot(press.x - e.clientX, press.y - e.clientY) > 7) {
    press.moving = true
    const cell = e.target.closest('[data-i]')
    highlight(cell ? [+cell.dataset.i] : [], 'ghost')
  }
})
document.addEventListener('pointerup', (e) =>
  guard(() => {
    const cell = e.target.closest('[data-i]'),
      a = press
    press = null
    if (a?.moving) {
      highlight()
      from = null
      const block = (event) => event.stopImmediatePropagation()
      document.addEventListener('click', block, { once: true, capture: true })
      setTimeout(() => document.removeEventListener('click', block, true), 0)
      if (cell && +cell.dataset.i !== a.i) relocate(a.i, +cell.dataset.i)
    }
  }),
)
document.addEventListener('keydown', (e) =>
  guard(() => {
    if (e.key === 'Escape' && !$('modal').open && $('detailForm')) {
      act('closeDetail')
      return
    }
    if (e.target.matches('input,textarea,select')) return
    if (e.target.matches('[role=button][data-act]') && [' ', 'Enter'].includes(e.key)) {
      e.preventDefault()
      act(e.target.dataset.act)
      return
    }
    if ($('modal').open) return
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault()
      act(e.shiftKey ? 'redo' : 'undo')
      return
    }
    if (e.key === 'Escape') {
      if (worker) act('stop')
      else if (autoView() && previewOnly) act('previewSwitch')
      else {
        sheet = ''
        full = false
        act('deselect')
      }
      return
    }
    const cell = e.target.closest('[data-i]')
    if (!cell) return
    const i = +cell.dataset.i,
      p = grid[i]
    if (e.key.startsWith('Arrow')) {
      const dx = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
      const dy = dx ? (p.c % 2 ? 1 : -1) : e.key === 'ArrowUp' ? 2 : -2
      focus = at(p.c + dx, p.up + dy) ?? i
    } else if (['Enter', ' '].includes(e.key)) boardClick(i)
    else if (e.key === 'Delete' && !result && !autoView()) erase(i)
    else return
    e.preventDefault()
    if (!$('modal').open) {
      cell.tabIndex = -1
      const dest = document.querySelector('[data-i="' + focus + '"]')
      if (dest) {
        dest.tabIndex = 0
        dest.focus()
      }
    }
  }),
)
document.addEventListener('error', cachedFallback, true)
$('symbols').innerHTML = symbols()
render()

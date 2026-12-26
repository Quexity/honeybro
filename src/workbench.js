// All planning tools share the displayed hive, including the candidate preview.
let sideAction,
  discoveryView = 'All',
  discoveryQuery = '',
  discoveryLimit = 20
let rankHive = color(state) === 'Mixed' ? 'Blue' : color(state),
  comboLimit = 32
const paletteScroll = { Bees: 0, Combos: 0, Abilities: 0 },
  panelScroll = {}
const searches = { Bees: '', Combos: '', Abilities: '' }
function showPalette(k) {
  if (autoView() && k === 'Abilities') {
    closeModal()
    previewOnly = false
    render()
    $('targets')?.scrollIntoView?.({ block: 'nearest' })
    return
  }
  guided = false
  closeModal()
  page = 'Planner'
  if ($('beelist')) paletteScroll[palette] = $('beelist').scrollTop
  searches[palette] = query
  palette = k
  query = searches[k]
  full = false
  sheet = matchMedia('(max-width:960px)').matches ? (k === 'Abilities' ? 'Bees' : k) : ''
  render()
  $('beelist').scrollTop = paletteScroll[k]
}
function showPanel(k) {
  if (autoView()) return guidedReport(k)
  closeModal()
  if ($('readout') && !$('detailForm')) panelScroll[inspector] = $('readout').scrollTop
  inspector = k
  full = false
  sheet = matchMedia('(max-width:960px)').matches ? 'Active' : ''
  render()
  $('readout').scrollTop = panelScroll[k] || 0
}
// The board stays editable beside details, optimisation settings and results.
function detail(title, html, action, ok = 'Save') {
  if (page !== 'Planner' || guided) return modal(title, html, action, ok, guided && page === 'Planner')
  closeModal()
  full = false
  if (matchMedia('(max-width:960px)').matches) sheet = 'Active'
  render()
  const root = $('readout')
  sideAction = action
  root.innerHTML = `<form id="detailForm" class="detail">
 <div class="row detailTitle"><h2>${esc(title)}</h2>${ib('closeDetail', 'x', 'Close panel')}</div>
 <div class="stack">${html}</div><div role="alert" id="detailError"></div>
 <div class="line saveDetail">${btn('closeDetail', 'Back', '', 'outline')}<button type="submit" class="primary">${ok}</button></div></form>`
  root.scrollTop = 0
  root.querySelector('.detailTitle button').focus({ preventScroll: true })
}
function discoveryList() {
  const list = ranked(
    discoveryQuery,
    discoveryView === 'All' ? 'All combos' : discoveryView,
    'Fewest missing',
  )
  return (
    list
      .slice(0, discoveryLimit)
      .map(({ c }) => {
        const done = s.discovered.includes(c.id)
        return `<div class="discoveryItem">${card(c)}<div class="row"><span class="line">${rewardImage(c)}${esc(reward(c))}</span>${btn('discover:' + c.id, done ? 'Found' : 'Mark found', done ? 'circle-check' : 'plus', done ? 'soft' : 'outline', '', 'aria-pressed="' + done + '"')}</div></div>`
      })
      .join('') +
      (list.length > discoveryLimit ? btn('moreDiscovery', 'Show more', 'plus', 'outline') : '') ||
    '<p>No matching recipes.</p>'
  )
}
function discoveries() {
  return `<div class="stack"><div class="row"><h3>Discoveries</h3><b>${s.discovered.filter((id) => byId[id]).length} / ${combos.length}</b></div>
 <div class="line">${search('discoveryQuery', discoveryQuery, 'Find a reward or combo')}${select('discoveryView', ['All', 'Undiscovered', 'Discovered'], discoveryView, 'Discovery status')}</div>
 <small>One-time rewards, ordered by fewest missing bees. Drag a recipe onto the hive to try it.</small>
 <div id="discoveries">${discoveryList()}</div></div>`
}
function runePanel() {
  const drawn = all.filter((i) => grid[i].r <= 6)
  const matches = combos
    .filter((c) => c.shape === signature(rune))
    .sort((a, b) => fit(a, s).missing.length - fit(b, s).missing.length)
  return `<div class="stack"><div class="row"><h3>Rune finder</h3>${btn('runeReset', 'Clear', 'rotate-ccw', 'outline')}</div><small>Select 3–6 cells in the requested orientation.</small>
 <svg id="rune" viewBox="0 215 258 380">${drawn
   .map((i) => {
     const [x, y] = xy(i)
     return `<polygon data-act="runeCell:${i}" tabindex="0" role="button" aria-pressed="${rune.includes(i)}" aria-label="${coord(i)}" points="${points(x, y, 30)}" fill="${rune.includes(i) ? '#ffbf30' : '#f6f5ee'}" stroke="#ac9f89"/>`
   })
   .join('')}</svg>
 ${rune.length >= 3 ? matches.map((c) => card(c)).join('') || 'No matching shape. Check the orientation.' : 'Select a shape to see matching combos.'}</div>`
}
function placementList() {
  const list = ranked(query, facet, sort)
  return `<div class="stack tight"><div class="line comboFilters">${select('facet', ['All combos', 'Useful', 'In hive', 'No missing traits', 'Needs mutation', 'No mutation', 'Undiscovered', 'Discovered'], facet, 'Combo filter')}${select('sort', ['Best fit', 'Fewest missing', 'Ability', 'Size', 'Name', ...(color(s) === 'Mixed' ? [] : ['Updated rank'])], sort, 'Sort combos')}</div>
 <small>${list.length} recipes · Drag onto the hive or tap the pattern.</small>
 ${
   list
     .slice(0, comboLimit)
     .map(
       (f) => `<div class="placeRow" data-combo="${f.c.id}" draggable="true">
 ${btn('place:' + f.c.id, thumb(f.c), '', 'patternButton', 'Place ' + f.c.name, `draggable="true" data-combo="${f.c.id}"`)}
 ${btn('recipe:' + f.c.id, `<strong>${esc(f.c.name)}</strong><span class="effect">${esc(effect(f.c))}</span><small>${f.fit}% fit · ${f.missing.length} missing · ${f.traits.length} traits${f.giftGain ? ' · +' + f.giftGain + ' gifted' : ''}</small>`, '', 'patternInfo', '', `draggable="true" data-combo="${f.c.id}"`)}
 </div>`,
     )
     .join('') || 'No matches. Try another search.'
 }
 ${list.length > comboLimit ? btn('moreCombos', 'Show more · ' + (list.length - comboLimit) + ' left', 'plus', 'outline') : ''}</div>`
}
function leftPanel() {
  const goals = palette === 'Abilities',
    combosTab = palette === 'Combos'
  return `<aside class="left pane">
 <div class="tabs">${['Bees', 'Combos', 'Abilities'].map((v) => tab('palette:' + v, v, palette === v)).join('')}</div>
 <div class="line filters">${search('query', query, goals ? 'Search abilities or bees...' : combosTab ? 'Search 204 combos...' : 'Search bees...')}${!goals && !combosTab ? ib('filter', 'list-filter', 'Filter palette', 'outline ' + (filter !== 'All colours' ? 'on' : '')) : ''}</div>
 <div class="scroll" id="beelist">${paletteBody()}</div>
 ${paint && !goals && !combosTab ? `<div class="row strip">${avatar(paint)}<strong>${paint}</strong><span>${inspect.n[paint] || 0} in hive</span>${ib('deselect', 'x', 'Deselect')}</div>` : goals ? btn('inspector:Gifted', 'Gifted coverage', 'star', 'footbtn') : combosTab ? btn('csv', 'Export filtered scores', 'download', 'footbtn') : btn('palette:Abilities', 'Ability targets', 'zap', 'footbtn')}</aside>`
}
function rightPanel() {
  const contents = {
    Active: activeList,
    Suggested: recommendations,
    Stats: stats,
    Gifted: giftedPanel,
    Discoveries: discoveries,
    Runes: runePanel,
  }
  return `<aside class="inspector pane"><div class="tabs">${['Active', 'Suggested', 'Stats'].map((v, j) => tab('inspector:' + v, v === 'Active' ? 'Hive' : v, v === inspector, ['zap', 'sparkles', 'chart-column'][j])).join('')}</div>
 <div class="scroll" id="readout">${contents[inspector]()}</div>
 <div class="extraTools">${tab('inspector:Gifted', 'Gifted', inspector === 'Gifted', 'star')}${tab('inspector:Discoveries', 'Discoveries', inspector === 'Discoveries', 'compass')}${tab('inspector:Runes', 'Runes', inspector === 'Runes', 'hexagon')}</div>
 <button class="assume" data-act="setup">${icon('sliders-horizontal', 21)}<span><b>Optimiser · ${s.profile}</b><small>${goalSummary(s, inspect.cov)} · Mutations ${s.mut ? 'on' : 'off'}</small></span>${icon('chevron-right', 16)}</button></aside>`
}
function rawRankings() {
  const list = combos
    .filter((c) => matchQuery(c, cq))
    .sort((a, b) => ratings[a.id][rankHive].Overall_rank - ratings[b.id][rankHive].Overall_rank)
  return `<table class="rankTable"><thead><tr><th>Rank</th><th>Combo</th><th>Ability</th><th>Synergy</th><th>Size</th><th>Overall</th><th>Assessment</th></tr></thead><tbody>${list
    .map((c) => {
      const r = ratings[c.id][rankHive]
      return `<tr><td>${r.Overall_rank}</td><td><button data-act="recipe:${c.id}">${thumb(c)}<span>${esc(c.name)}<small>${c.id} · ${c.slots.length} slots</small></span></button></td><td>${r.Ability}</td><td>${r.Synergy}</td><td>${r.Size}</td><td><b>${r.Overall}</b></td><td>${esc(r.note)}</td></tr>`
    })
    .join('')}</tbody></table>${list.length ? '' : '<p class="pad">No rankings match this search.</p>'}`
}
function subpage() {
  if (page === 'Builds')
    return `<main class="sub"><div class="row"><h1>Builds</h1><div class="line wrap">${btn('import', 'Import', 'upload', 'outline')}${btn('snapshot', 'Save current', 'save', 'primary')}</div></div><div id="biglist" class="scroll catalog">${buildsList()}</div></main>`
  return `<main class="sub"><div class="row"><h1>Combo rankings</h1><div class="line wrap">${search('cq', cq, 'Search recipes or effects')}${select('rankHive', ['Blue', 'Red', 'White'], rankHive, 'Reference hive')}${btn('reviewedCSV', 'Updated estimates', 'download', 'outline')}${btn('rawCSV', 'Original Astra CSV', 'download', 'outline')}</div></div><div id="biglist" class="scroll pane"><p class="pad">Astra baseline with Honeybro estimates for the 25 revised recipes. Ranks reflect the updated scores.</p>${rawRankings()}</div></main>`
}

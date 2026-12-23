let giftView = 'Missing'
function giftStatus(b) {
  const copies = occupied(s).filter((x) => x.b === b)
  if (copies.some((x) => x.g && !x.planG)) return 'Confirmed'
  if (copies.some((x) => x.g)) return 'Planned'
  if (s.mode === 'Reorder') return 'Fixed roster'
  if (copies.some((x) => x.g === null)) return 'Unknown'
  if (copies.length) return 'Ungifted'
  return 'Missing'
}
function giftTier(v) {
  return v >= 26 ? 'Essential' : v >= 20 ? 'Very high' : v >= 14 ? 'High' : v > 0 ? 'Useful' : 'Unscored'
}
function giftedPanel() {
  const order = giftOrder(s),
    covered = order.filter((b) => inspect.gs.includes(b))
  const missing = order.filter((b) => !covered.includes(b))
  const high = order.filter((b) => giftBase(s, b) >= 14)
  const have = high.filter((b) => covered.includes(b)).length
  const tabs = { Missing: missing, Covered: covered, All: order }
  const rows = tabs[giftView]
  const confirmed = covered.filter((b) => giftStatus(b) === 'Confirmed').length
  return `<div class="stack gifts">
  <div class="giftSummary">
    <div class="row"><h3>Gifted coverage</h3><strong>${sign(inspect.parts.Gifted)} pts</strong></div>
    <div class="row"><span>${s.profile} · High priority or above</span><b>${have} / ${high.length}</b></div>
    <progress value="${have}" max="${high.length}" aria-label="High priority gifts covered"></progress>
    <div>${confirmed} confirmed · ${covered.length - confirmed} planned</div>
  </div>
  ${
    result
      ? btn('review', 'Review changes', 'eye', 'outline')
      : `<div class="giftActions">${btn('setup', 'Weight ' + s.giftWeight + '%', 'sliders-horizontal', 'outline')}${btn('palette:Abilities', 'Abilities', 'zap', 'outline')}</div>
    ${s.mode === 'Reorder' ? '<p>Reorder keeps your bees. Use Build or Fill to change coverage.</p>' : !s.giftWeight ? '<p>Bonus scoring is off. Gifted abilities still count.</p>' : btn('substitutions', 'Find gifted swaps', 'shuffle', 'primary', 'Preview up to three single-slot improvements', worker ? 'disabled' : '')}`
  }
  <p class="muted">Combo suggestions credit missing gifted bonuses. Each species earns points once per hive. Extra copies still produce abilities. Unknown gifts earn no points or gifted abilities.</p>
  <details><summary>Compare all three colours</summary>
  <p>Planner estimates for farming, independent of Astra. Base points are shown at 100% weight. Diamond uses Blue and Mixed averages all three. Capacity bonuses need a storage bottleneck and, where applicable, a matching field.</p>
  <table class="giftTable"><thead><tr><th>Bee</th><th>Blue</th><th>Red</th><th>White</th></tr></thead><tbody>${order.map((b) => `<tr><td>${b}</td>${['Blue', 'Red', 'White'].map((c) => `<td>${DATA.giftRatings[b][c]}</td>`).join('')}</tr>`).join('')}</tbody></table></details>
  <div class="giftTabs">${Object.entries(tabs)
    .map(([k, list]) => tab('giftView:' + k, k + ' ' + list.length, k === giftView))
    .join('')}</div>
  <div>${
    rows
      .map(
        (b) => `<div class="giftRow">${avatar(b)}<div>
    <div class="row"><b>${b}</b><strong>${sign(giftPoints(s, b))} pts</strong></div>
    <div>${esc(gift[b])}</div>
    <small>${giftTier(giftBase(s, b))} · ${giftStatus(b)}</small>
  </div></div>`,
      )
      .join('') || '<p>No gifts in this group.</p>'
  }</div></div>`
}
function giftChanges(a, b, old, now) {
  const list = (x, y, t, dir) =>
    x
      .filter((k) => !y.includes(k))
      .sort((u, v) => giftPoints(t, v) - giftPoints(t, u))
      .map((k) => `<li><b>${k} · ${sign(dir * giftPoints(t, k))} pts</b><br>${esc(gift[k])}</li>`)
      .join('')
  const added = list(now.gs, old.gs, b, 1),
    lost = list(old.gs, now.gs, a, -1)
  const context = (t) => t.profile + ' · ' + t.giftWeight + '%' + (t.full ? '' : ' · capacity excluded')
  return `<div class="giftChanges"><h3>Gifted coverage · ${sign(roundPoints(now.parts.Gifted - old.parts.Gifted))} pts</h3>
 <small>${context(a)}${context(a) !== context(b) ? ' → ' + context(b) : ''}</small>
 ${lost ? `<div class="lostGifts"><b>Gifted lost</b><ul>${lost}</ul></div>` : '<p>No gifted bonuses lost.</p>'}
 ${added ? `<div><b>Gifted added</b><ul>${added}</ul></div>` : ''}</div>`
}

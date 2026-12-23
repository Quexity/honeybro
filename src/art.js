const icon = (name, n = 18) =>
  `<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round">${icons[name] || ''}</svg>`
const logo = `<svg viewBox="0 0 46 46" width="41" height="41" aria-hidden="true"><g stroke="#252631" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" transform="rotate(-14 23 23)"><path d="M13 22C-1 16 11 1 20 17C20 1 36 6 28 19" fill="#fff"/><path d="M7 26L2 28L9 31" fill="#252631"/><rect x="6" y="16" width="34" height="22" rx="11" fill="#ffc229"/><path d="M20 16q-7 9 0 22M12 18q-5 9 0 18" fill="none" stroke-width="4.3"/><path d="M29 16l3-5m3 7 5-4M33 29q-2 3-5 0" fill="none" stroke-width="2.2"/><path d="M26 24v1m9-1v1"/></g></svg>`
const rarity = {
  Mythic: '#bda4ff',
  Event: '#9eea6a',
  Legendary: '#4bf6e0',
  Epic: '#f5d010',
  Rare: '#dcdde4',
  Common: '#ae792f',
}
const accents = [
  '#ff5349',
  '#33cfff',
  '#ffb51f',
  '#43e099',
  '#fa78d3',
  '#a89aff',
  '#ddf348',
  '#ff904b',
  '#63f5eb',
  '#fe8c94',
  '#84adff',
  '#a7ed78',
  '#ffda68',
  '#f196fa',
  '#64dcff',
  '#ffa484',
]
const comboLetter = (k) => String.fromCharCode(65 + k)
function comboTag(k) {
  return k < 0 ? '' : `<span class="comboTag" style="--stripe:${accents[k]}">${comboLetter(k)}</span>`
}
const star = 'M12 2 15 8.3 22 9.2 16.9 14.2 18.1 21 12 17.8 5.9 21 7 14.2 2 9.2 9 8.3Z'
// The supplied images are face masks. Apply the source's RGB values to their alpha channel.
const beeFilters = ['20,20,23', '243,73,45', '59,142,209']
const itemNames = Object.keys(artwork.BEEQUIPS)
const faceURL = (item, local) =>
  local || typeof location === 'undefined' || location.protocol === 'file:' ? item.png : item.url
function sprite(b, local = false) {
  const item = artwork.BEES[b],
    index = beeFilters.indexOf(bees[b].fc)
  return `<symbol id="bee-${b}" viewBox="0 0 150 150"><image data-art="BEES" data-key="${b}" href="${faceURL(item, local)}" width="150" height="150" ${index < 0 ? '' : `filter="url(#face-${index})"`}/></symbol>`
}
function symbols(local = false) {
  const filters = beeFilters
    .map(
      (rgb, i) =>
        `<filter id="face-${i}" color-interpolation-filters="sRGB"><feFlood flood-color="rgb(${rgb})" result="tint"/><feComposite in="tint" in2="SourceAlpha" operator="in"/></filter>`,
    )
    .join('')
  const item = (q, i) =>
    `<symbol id="gear-${i}" viewBox="0 0 150 150"><image data-art="BEEQUIPS" data-key="${esc(q)}" href="${faceURL(artwork.BEEQUIPS[q], local)}" width="150" height="150"/></symbol>`
  return filters + names.map((b) => sprite(b, local)).join('') + itemNames.map(item).join('')
}
function avatar(b) {
  return `<svg class="avatar" style="--rar:${rarity[bees[b].rarity]}" aria-hidden="true" viewBox="0 0 50 50"><use href="#bee-${b}" x="6" y="6" width="38" height="38"/></svg>`
}
function gearImage(q) {
  return `<svg class="gearIcon" aria-hidden="true" width="28" height="28" viewBox="0 0 30 30"><use href="#gear-${itemNames.indexOf(q)}" width="30" height="30"/></svg>`
}
function rewardImage(c) {
  const k = c.reward.Type,
    item = artwork.REWARD_ICONS[k]
  return item
    ? `<img class="rewardIcon" data-art="REWARD_ICONS" data-key="${esc(k)}" draggable="false" alt="" width="24" height="24" src="${faceURL(item)}">`
    : ''
}
function cachedFallback(event) {
  const el = event.target,
    item = artwork[el.dataset?.art]?.[el.dataset?.key]
  if (!item) return
  const key = el.localName === 'image' ? 'href' : 'src'
  if (el.getAttribute(key) !== item.png) el.setAttribute(key, item.png)
}

const hexPoints = Array.from({ length: 6 }, (_, k) => [
  Math.cos((Math.PI * k) / 3),
  Math.sin((Math.PI * k) / 3),
])
const points = (x, y, r) => hexPoints.map(([a, b]) => [x + r * a, y + r * b].join(',')).join(' ')
const xy = (i) => [33 + 48 * (grid[i].c - 1), 30 + (21 - grid[i].up) * 16 * Math.sqrt(3)]
function thumb(c, col = '#99896d') {
  const positions = places[c.id][0].map(xy),
    xs = positions.map((x) => x[0]),
    ys = positions.map((x) => x[1])
  return `<svg class="thumb" viewBox="${Math.min(...xs) - 36} ${Math.min(...ys) - 33} ${Math.max(...xs) - Math.min(...xs) + 72} ${Math.max(...ys) - Math.min(...ys) + 66}" aria-label="${c.name} pattern">${positions.map(([x, y], k) => `<polygon points="${points(x, y, 31)}" fill="${rarity[bees[c.slots[k].bee].rarity]}" stroke="${col}" stroke-width="3.4"/><use href="#bee-${c.slots[k].bee}" x="${x - 18}" y="${y - 18}" width="36" height="36"/>`).join('')}</svg>`
}

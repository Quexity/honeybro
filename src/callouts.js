// SVG units match the hive, so connectors follow the bees during zoom and export.
let showEffects = true
function wrapLabel(text, width, size, bold) {
  const rows = []
  let line = '',
    used = 0
  for (const word of text.trim().split(/\s+/)) {
    const length =
      Array.from(word).reduce(
        (v, c) =>
          v +
          ("iltI.,'!:|".includes(c) ? 0.28 : 'MWmw@%'.includes(c) ? 0.88 : /[A-Z]/.test(c) ? 0.69 : 0.56),
        0,
      ) *
      size *
      (bold ? 1.075 : 1)
    if (line && used + length > width) {
      rows.push(line)
      line = ''
      used = 0
    }
    line += (line ? ' ' : '') + word
    used += length + size * 0.3
  }
  if (line) rows.push(line)
  return rows
}
function comboMap(compact = false) {
  const plain = { view: '-3 -3 264 593', html: '', height: 593 }
  if (!lines || !showEffects || !active().length) return plain
  const w = compact ? 176 : 162,
    gap = 30,
    pad = 8,
    font = compact ? 13 : 12,
    step = font + 2
  const groups = active().map((h, k) => {
    const c = byId[h.id],
      points = h.cells.map(xy)
    const title = wrapLabel(c.name, w - 36, font, true)
    const body = wrapLabel(effect(c), w - 2 * pad, font, false)
    const header = title.length * step + 10
    return {
      k,
      title,
      body,
      header,
      h: header + body.length * step + 12,
      points,
      mid: sum(points.map((p) => p[0])) / points.length,
    }
  })
  // Keep each connector on the near side. Break central ties by available space.
  const sides = [[], []],
    loads = [0, 0]
  for (const g of groups.sort((a, b) => Math.abs(b.mid - 129) - Math.abs(a.mid - 129))) {
    const right = compact || (Math.abs(g.mid - 129) < 16 ? loads[1] <= loads[0] : g.mid > 129)
    g.dir = right ? 1 : -1
    const outer = right ? Math.max : Math.min
    g.x = outer(...g.points.map((p) => p[0]))
    const edge = g.points.filter((p) => p[0] === g.x)
    g.y = edge[Math.floor(edge.length / 2)][1]
    sides[+right].push(g)
    loads[+right] += g.h + 8
  }
  const height = Math.max(593, ...loads.map((n) => n + 4)),
    top = (587 - height) / 2,
    bottom = top + height
  const connectors = [],
    cards = []
  for (const side of sides) {
    const taken = new Set()
    for (const g of side.sort((a, b) => b.dir * (b.x - a.x))) {
      const steps = Math.round(Math.abs((g.dir > 0 ? 225 : 33) - g.x) / 48)
      const paths = []
      for (const [, y] of g.points.filter((p) => p[0] === g.x)) {
        for (let bits = 0; bits < 1 << steps; bits++) {
          const route = [y]
          let cost = 0
          for (let j = 0; j < steps; j++) {
            const next = route[j] + ((bits >> j) & 1 ? 1 : -1) * 16 * Math.sqrt(3)
            cost += Math.abs(next - y) + (next < 1 || next > 586 ? 1000 : 0)
            route.push(next)
          }
          const exit = route.at(-1)
          if (taken.has(Math.round(exit))) cost += 500
          paths.push({ route, exit, cost })
        }
      }
      Object.assign(g, paths.sort((a, b) => a.cost - b.cost)[0])
      g.y = g.route[0]
      taken.add(Math.round(g.exit))
    }
    side.sort((a, b) => a.exit - b.exit)
    let cursor = top + 6
    for (const g of side) {
      g.top = Math.max(cursor, g.exit - g.h / 2)
      cursor = g.top + g.h + 8
    }
    cursor = bottom - 6
    for (const g of [...side].reverse()) {
      g.top = Math.min(g.top, cursor - g.h)
      cursor = g.top - 8
    }
    for (const g of side) {
      const { k, x, y, dir, title, body, header, h } = g,
        color = accents[k]
      const end = dir > 0 ? 261 + gap : -3 - gap,
        left = dir > 0 ? end : end - w
      const cy = g.top + h / 2
      // Follow the seams between hexagons until the line clears the board.
      let px = x + dir * 29,
        py = y
      let d = `M${px} ${py}`
      for (const yNext of g.route.slice(1)) {
        px += dir * 48
        py = yNext
        d += ` H${px - dir * 16} L${px} ${py}`
      }
      d += ` C${px + dir * 21} ${py} ${end - dir * 21} ${cy} ${end} ${cy}`
      connectors.push(
        `<g class="leader" data-group="${k}" pointer-events="none" stroke-linejoin="round" fill="none"><path d="${d}" stroke="#172033" stroke-width="3.6"/><path d="${d}" stroke="${color}" stroke-width="2"/><circle cx="${x + dir * 29}" cy="${y}" r="3.6" fill="${color}" stroke="#172033" stroke-width="1.5"/></g>`,
      )
      const row = (text, x, y, bold) =>
        `<text x="${x}" y="${y}" fill="#111827" font-size="${font}" font-weight="${bold ? 700 : 400}">${esc(text)}</text>`
      cards.push(`<g class="effectBox" data-group="${k}" transform="translate(${left} ${g.top})" font-family="Arial,sans-serif">
   <rect width="${w}" height="${h}" rx="8" fill="#fff" stroke="#bbc2cf"/>
   <path class="effectTitle" d="M0 ${header}V8Q0 0 8 0H${w - 8}Q${w} 0 ${w} 8V${header}Z" fill="${color}"/>
   <circle cx="14" cy="${header / 2}" r="8.5" fill="#111827"/><text x="14" y="${header / 2 + 3.6}" text-anchor="middle" font-size="10" font-weight="700" fill="white">${comboLetter(k)}</text>
   ${title.map((v, i) => row(v, 28, font + 4 + i * step, true)).join('')}
   ${body.map((v, i) => row(v, pad, header + font + 5 + i * step, false)).join('')}</g>`)
    }
  }
  const margin = w + gap + 2
  return {
    view: [-3 - (compact ? 0 : margin), top, 264 + margin * (compact ? 1 : 2), height].join(' '),
    html: connectors.join('') + cards.join(''),
    height,
  }
}
function fitLabels() {
  const el = $('hive'),
    pan = $('pan')
  if (!el || !pan) return
  const compact = pan.clientWidth > 0 && pan.clientWidth < (autoView() ? 610 : 710)
  if (el.dataset.compact === String(compact)) return
  const map = comboMap(compact)
  el.dataset.compact = compact
  el.setAttribute('viewBox', map.view)
  $('callouts').innerHTML = map.html
  el.parentElement.style.setProperty('--mapHeight', map.height + 'px')
}
const labelObserver = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(fitLabels)
function labelToggle() {
  return ib(
    'effects',
    'list',
    showEffects ? 'Hide combo labels' : 'Show combo labels',
    showEffects && lines ? 'on' : '',
    !lines,
  )
}

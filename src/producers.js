// BSS Wiki Bee Stats Table, Ability Tokens and Passive Abilities.
// A star denotes an ability unlocked by gifting. Family targets include + variants.
const roles = Object.assign({}, ...Object.values(DATA.producers))
const skillNames = Object.keys(roles)
const gearSkills = Object.fromEntries(
  Object.entries(gear).map(([q, v]) => [q, v.stats.filter((x) => x.kind === 'ability').map((x) => x.stat)]),
)
// Optional rolls listed by the wiki are opt-in. The scrape supplies fixed abilities.
const rollOptions = {
  'Bang Snap': ['Red Bomb', 'Red Bomb+', 'Blue Bomb', 'Blue Bomb+', 'Buzz Bomb', 'Buzz Bomb+'],
  'Smiley Sticker': ['Blue Bomb', 'Honey Mark'],
  'Bottle Cap': ['Buzz Bomb'],
  Beret: ['Blue Boost'],
  Lei: ['Red Boost', 'Blue Boost'],
  'Pink Shades': ['Focus'],
  Paperclip: ['Token Link'],
  'Bead Lizard': ['Token Link'],
  'Reindeer Antlers': ['Baby Love'],
  Whistle: ['Melody'],
  'Charm Bracelet': ['Melody'],
}
function itemAbilities(x) {
  const list = gearSkills[x.q].concat(x.rollAbilities || [])
  return list.concat(list.filter((k) => k.endsWith('+')).map((k) => k.slice(0, -1)))
}
const skillsByBee = Object.fromEntries(
  names.map((b) => [
    b,
    [false, true].map((g) =>
      skillNames.filter(
        (k) => roles[k].includes(b) || (g && (roles[k].includes('*' + b) || roles[k].includes('*All'))),
      ),
    ),
  ]),
)
function beeSkills(x) {
  const base = skillsByBee[x.b][Number(countsAsGift(null, x))]
  if (!x.q) return base
  return [...new Set([...base, ...itemAbilities(x)])]
}
function coverage(s) {
  const cov = {}
  for (const b of occupied(s)) for (const k of beeSkills(b)) cov[k] = (cov[k] || 0) + 1
  return cov
}
function shortfalls(s, cov = coverage(s)) {
  return Object.keys(s.producers).filter((k) => (cov[k] || 0) < s.producers[k])
}
function suggestedProducers(profile, n) {
  return Object.fromEntries(
    Object.entries(abilityDefaults[profile])
      .map(([k, v]) => [k, Math.round((v * n) / 50)])
      .filter(([, v]) => v > 0),
  )
}
// If every requirement and useful gift is covered, spread surplus slots across
// producer abilities. These tie-breaks add no points or minimums to the plan.
function fillExtraProducers(s, cells, free, one) {
  const goals = Object.keys(s.producers).length ? s.producers : abilityDefaults[s.profile]
  const ordinary = names.filter((b) => !events.includes(b))
  const options = ordinary
    .map((b) => ({ b, skills: skillsByBee[b][1].filter((k) => goals[k]) }))
    .filter((x) => x.skills.length)
  if (!options.length) for (const b of ordinary) options.push({ b, skills: [] })
  while (free.length) {
    const cov = coverage({ cells })
    const score = ({ skills }) => sum(skills.map((k) => goals[k] / (1 + (cov[k] || 0))))
    const ranked = options.map((o) => ({ ...o, score: score(o) })).sort((a, b) => b.score - a.score)
    if (!ranked.some(({ b }) => one(b))) break
    options.push(options.shift())
  }
}
const abilityGear = Object.keys(gear).filter((q) => gearSkills[q].length || rollOptions[q])
function unequip(x) {
  const { q, qd, rollAbilities, planQ, ...bee } = x
  return bee
}
function grants(s, q) {
  const roll = s.gearRolls[q]
  return roll ? itemAbilities({ q, rollAbilities: [roll] }) : gearSkills[q]
}
// Later fillers may have made a proposed item redundant. Remove only our
// own new assignments, keeping existing equipment and every minimum intact.
function trimEquipment(s, cells, fixed) {
  const proposed = all.filter(
    (i) => cells[i]?.planQ && !s.cells.includes(cells[i]) && !fixed.has(i) && !cells[i].keep,
  )
  if (!proposed.length || s.mode === 'Reorder') return
  const cov = coverage({ cells })
  for (const i of proposed) {
    const x = cells[i],
      bare = unequip(x),
      lost = beeSkills(x).filter((k) => !beeSkills(bare).includes(k))
    if (lost.some((k) => cov[k] <= s.producers[k])) continue
    cells[i] = bare
    for (const k of lost) cov[k]--
  }
}
function producerError(s) {
  if (s.mode === 'Reorder' && shortfalls(s).length)
    return (
      'Reorder keeps your bees and equipment. Use Build or Fill to add ' + shortfalls(s).join(', ') + '.'
    )
  for (const [k, v] of Object.entries(s.producers)) {
    const sources = names.filter((b) => skillsByBee[b][1].includes(k))
    const available = sum(
      abilityGear
        .filter((q) => !s.disabledGear.includes(q))
        .map((q) => {
          if (gearSkills[q].includes(k)) return gear[q].limit
          const equipped = occupied(s).filter((x) => x.q === q && itemAbilities(x).includes(k)).length
          return Math.max(equipped, Number(grants(s, q).includes(k)))
        }),
    )
    const max = Math.min(size(s), Math.min(available, s.caseSize) + sum(sources.map(speciesCapacity)))
    if (v > max)
      return (
        k +
        ' needs ' +
        v +
        ' producers. At most ' +
        max +
        ' can fit. ' +
        (!sources.length
          ? 'Check ' +
            abilityGear.filter((q) => gearSkills[q].includes(k)).join(' or ') +
            ' in Beequips and your case size.'
          : 'Check open slots and unique event bees.')
      )
  }
}
// Count free placements and beequip slots separately. Existing combo bees
// can cover an extra ability without consuming any new hive positions.
function addProducers(s, cells, n, pool, used, free, make, add, planGear) {
  const cov = coverage({ cells }),
    goals = shortfalls(s, cov)
  if (!goals.length) return true
  if (s.mode === 'Reorder') return false
  const remain = goals.map((k) => s.producers[k] - (cov[k] || 0))
  const available = pool.filter((x) => !used.has(x.id))
  const equipped = pool.filter((x) => x.q)
  const limits = count(equipped.map((x) => x.q))
  let space = s.caseSize - equipped.length
  const items = []
  if (planGear && space > 0)
    for (const q of abilityGear) {
      if (s.disabledGear.includes(q) || limits[q] >= gear[q].limit) continue
      const roll =
        s.gearRolls[q] && !equipped.some((x) => x.q === q && x.rollAbilities?.includes(s.gearRolls[q]))
          ? s.gearRolls[q]
          : null
      // The two items with both a built-in and optional grant have a
      // one-copy limit. A confirmed roll travels with the whole item.
      const skills = roll ? grants(s, q) : gearSkills[q]
      if (skills.some((k) => goals.includes(k))) items.push({ q, roll, skills })
    }
  // Lower bound using disjoint natural producers, allowing for all potential
  // item grants. This avoids expensive searches on crowded partial layouts.
  if (!available.some((x) => x.q)) {
    const claimed = new Set()
    let minimum = 0
    for (const [j, k] of goals.entries()) {
      if (k === 'Inspire') continue
      const bees = roles[k].map((b) => b.replace('*', ''))
      if (bees.some((b) => claimed.has(b))) continue
      let extra = 0
      for (const item of items)
        if (item.skills.includes(k)) extra += item.roll ? 1 : gear[item.q].limit - (limits[item.q] || 0)
      const native = remain[j] - Math.min(extra, space)
      if (native <= 0) continue
      if (!bees.length) return false
      for (const b of bees) claimed.add(b)
      minimum += native
      if (minimum > free.length) return false
    }
  }
  const choices = []
  function option(b, x, i = -1) {
    const placed = i >= 0,
      base = x ? beeSkills(x) : skillsByBee[b][1]
    const natural = placed ? [] : goals.flatMap((k, j) => (base.includes(k) ? [j] : []))
    if (natural.length) choices.push({ b, x, i, hits: natural })
    if (
      x?.q ||
      x?.keep ||
      (placed &&
        (s.locked.includes(i) || (s.mode === 'Fill' && s.changes < 0 && !x.auto && pool.includes(x))))
    )
      return
    for (const item of items) {
      const extra = goals.flatMap((k, j) => (item.skills.includes(k) && !base.includes(k) ? [j] : []))
      if (!extra.length) continue
      if (!placed && !natural.length && extra.length === 1 && roles[goals[extra[0]]].length) continue
      if (equipError({ ...(x || { b, g: true }), q: item.q })) continue
      choices.push({ b, x, i, hits: natural.concat(extra), extra, item })
    }
  }
  if (items.length) for (const i of all) if (cells[i]) option(cells[i].b, cells[i], i)
  if (free.length)
    for (const b of names) {
      if ((n[b] || 0) >= speciesCapacity(b)) continue
      for (const x of available) if (x.b === b) option(b, x)
      if (canPlanGift(s, b, pool)) option(b, null)
    }
  const chosen = [],
    taken = new Set(),
    rolled = new Set(),
    totals = { ...n },
    already = new Set(gifted({ cells }))
  let budget = 220
  function search(slots) {
    if (!remain.some((v) => v > 0)) return true
    if (--budget < 0 || Math.max(...remain) > slots + space) return false
    const ranked = [],
      seen = new Set(),
      reach = goals.map(() => 0)
    for (const o of choices) {
      const { b, x, i, hits, item, extra } = o,
        placed = i >= 0
      if ((x && taken.has(x.id)) || (!placed && (!slots || (totals[b] || 0) >= speciesCapacity(b))))
        continue
      if (
        item &&
        (!space ||
          limits[item.q] >= gear[item.q].limit ||
          (item.roll && rolled.has(item.q)) ||
          !extra.some((j) => remain[j] > 0))
      )
        continue
      const gain = hits.reduce((v, j) => v + Number(remain[j] > 0), 0)
      if (!gain) continue
      for (const j of hits) reach[j] += x ? 1 : speciesCapacity(b) - (totals[b] || 0)
      const key = [
        placed,
        b,
        hits.join(),
        x ? Number(countsAsGift(s, x)) : 'new',
        item?.q,
        item?.roll,
      ].join('|')
      if (seen.has(key)) continue
      seen.add(key)
      const score =
        (!already.has(b) && (!x || countsAsGift(s, x)) ? giftSearchValue(s, b) : 0) + (x ? 1 : 0)
      const essential = hits.some((j) => remain[j] > 0 && !roles[goals[j]].length)
      ranked.push({ o, gain, score, essential, placed })
    }
    if (remain.some((v, j) => v > reach[j])) return false
    ranked.sort(
      (a, b) =>
        b.essential - a.essential ||
        b.placed - a.placed ||
        b.gain - a.gain ||
        Number(!!a.o.item) - Number(!!b.o.item) ||
        Number(!!a.o.item?.roll) - Number(!!b.o.item?.roll) ||
        b.score - a.score,
    )
    for (const { o, placed } of ranked) {
      const { b, x, hits, item } = o,
        was = already.has(b)
      if (x) taken.add(x.id)
      if (item) {
        space--
        limits[item.q] = (limits[item.q] || 0) + 1
        if (item.roll) rolled.add(item.q)
      }
      if (!placed) {
        if (!x || countsAsGift(s, x)) already.add(b)
        totals[b] = (totals[b] || 0) + 1
      }
      for (const j of hits) remain[j]--
      chosen.push(o)
      if (search(slots - Number(!placed))) return true
      chosen.pop()
      for (const j of hits) remain[j]++
      if (!placed) totals[b]--
      if (!was) already.delete(b)
      if (item) {
        space++
        limits[item.q]--
        if (item.roll) rolled.delete(item.q)
      }
      if (x) taken.delete(x.id)
      if (budget < 0) break
    }
    return false
  }
  if (!search(free.length)) return false
  for (const { b, x, i, item } of chosen) {
    const outfit = (bee) =>
      item ? { ...bee, q: item.q, planQ: true, ...(item.roll ? { rollAbilities: [item.roll] } : {}) } : bee
    if (i >= 0) cells[i] = outfit(x)
    else {
      const j = x ? free.indexOf(s.cells.indexOf(x)) : -1
      const [slot] = free.splice(j < 0 ? 0 : j, 1)
      if (!add(slot, outfit(x || make(b, slot)))) return false
    }
  }
  return true
}

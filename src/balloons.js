// Keep run observations independent of hypothetical layouts. Never infer a fill
// rate from a roster, a guide or an optimiser score.
const compareRange = (t) => t.balloonRange || { low: 16, high: 19 }
const whole = (value, min, max) => Number.isInteger(value) && value >= min && value <= max
function validRange(a) {
  return !!a && whole(a.low, 1, 50) && whole(a.high, a.low, Math.min(50, a.low + 4))
}
const outcomes = ['Well below full', 'Nearly full', 'Filled at the end', 'Filled early']
function validRun(x) {
  return (
    !!x &&
    whole(x.buoyant, 0, 50) &&
    whole(x.tadpole, 0, 50) &&
    x.buoyant + x.tadpole <= 50 &&
    (x.level === null || whole(x.level, 1, 25)) &&
    (x.minutes === null || (Number.isFinite(x.minutes) && x.minutes > 0 && x.minutes <= 1440)) &&
    (x.bag === null || (Number.isFinite(x.bag) && x.bag >= 0 && x.bag <= 100)) &&
    outcomes.includes(x.outcome) &&
    typeof x.field === 'string' &&
    x.field.length <= 64 &&
    typeof x.note === 'string' &&
    x.note.length <= 150
  )
}
function compareBalloons(t, progress = () => {}, search = solve) {
  const range = compareRange(t)
  if (color(t) !== 'Blue' || t.mode === 'Reorder' || !validRange(range))
    return { reason: 'Choose Blue or Diamond in Build or Fill and check the range.' }
  const candidates = [],
    failed = []
  for (let n = range.low; n <= range.high; n++) {
    const scenario = { ...t, producers: { ...t.producers, 'Inflate Balloons': n } }
    const found = search(scenario, (done, total, best) => progress(n, done, total, best))
    if (!found.candidates?.length) {
      failed.push(n)
      continue
    }
    const x = found.candidates[0],
      roster = counts(x.state)
    candidates.push({ ...x, minimum: n, buoyant: roster.Buoyant || 0, tadpole: roster.Tadpole || 0 })
  }
  if (!candidates.length)
    return {
      reason:
        'No feasible build found for these balloon minimums. Check slots, locks, gifted requirements and other targets.',
    }
  const best = candidates.slice().sort(comparePlans)[0]
  return { candidates, failed, selected: candidates.indexOf(best) }
}

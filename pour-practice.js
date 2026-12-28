import { recipe } from './drinks.js'
import { tapMark } from './tap-coach.js'
import { cupExpired, teaExpired } from './freshness.js'
import { rememberStance } from './stance.js'

// At most one current pour and one failed pour, in memory only. A second
// click to top up the same cup keeps the original starting volume.
export function pourPractice(s, cam, drill) {
  let current, missed, result, inRange
  const targetCup = drill && s.slots[1]
  function before(id) {
    if ((id !== '茶阀' && id !== '小流量') || s.open || s.auto) return
    const cup = s.slots[1]
    if (
      !cup ||
      (drill && cup !== targetCup) ||
      !cup.label?.id ||
      !cup.label.n ||
      !tapMark(cup) ||
      cup.tainted ||
      cup.stale ||
      cupExpired(s, cup) ||
      teaExpired(s)
    )
      return
    const { tea, tolerance } = recipe(cup.label)
    if (cup.tea >= tea || !(s.tea > 0)) return
    if (
      current?.cup === cup &&
      current.day === s.day &&
      current.label === cup.label
    )
      return
    const start = { day: s.day, cup, label: cup.label, tea, tolerance }
    if (!drill) {
      const copy = { ...s }
      rememberStance(copy, cam)
      start.raw = JSON.stringify(copy)
    }
    current = start
  }
  function sample() {
    if (!current) return
    const { cup, day, label, tea, tolerance } = current
    if (
      day !== s.day ||
      s.slots[1] !== cup ||
      label !== cup.label ||
      label.void
    ) {
      current = null
      return
    }
    if (s.open) {
      current.running = true
      return
    }
    if (!current.running) return
    current.running = false
    const delta = cup.tea - tea
    const heavy = delta > tolerance + 1e-6
    const light = delta < -tolerance - 1e-6
    // A rounded boundary value must not contradict the recipe verdict.
    const rounded = Math.round(cup.tea)
    const amount =
      heavy && rounded <= tea + tolerance
        ? '超过 ' + (tea + tolerance)
        : light && rounded >= tea - tolerance
          ? '不足 ' + (tea - tolerance)
          : rounded
    const message =
      amount +
      ' ml · ' +
      (heavy
        ? '接多了，黄线前收小'
        : light
          ? '还差茶，Shift 加空格细补，松空格停'
          : '茶量合格')
    if (drill) {
      inRange = !heavy && !light
      result = message
      return message
    }
    if (heavy) {
      missed = { raw: current.raw, day, tea, amount, n: label.n, id: label.id }
      return '茶量超了 · Esc 可重练关阀，原单仍要处理'
    }
  }
  return {
    before,
    sample,
    missed: () =>
      missed?.day === s.day && s.phase !== 'closed' && !s.open ? missed : null,
    result: () => result,
    inRange: () => inRange,
  }
}

// A short repeat only exists inside an isolated drill. Keep the world root
// (used by the renderer and guide), replace all mutable branches, and never
// retain a cup, review or timer from the previous run.
export function valveRepeats(shop, cam, drill, previous) {
  const start = structuredClone(shop)
  let cup = shop.slots[1]
  let pour = pourPractice(shop, cam, drill)
  let leftStation = false
  let attempts = previous?.count ?? 0
  let streak = previous?.hits ?? 0
  function tally() {
    return pour.result()
      ? { count: attempts + 1, hits: pour.inRange() ? streak + 1 : 0 }
      : { count: attempts, hits: streak }
  }

  function available() {
    return (
      !leftStation &&
      shop.day === start.day &&
      shop.phase === start.phase &&
      shop.slots[1] === cup &&
      !shop.open &&
      !!pour.result()
    )
  }

  return {
    before(id) {
      if (id !== '茶阀' && id !== '小流量') leftStation = true
      pour.before(id)
    },
    sample: () => pour.sample(),
    result: () => pour.result(),
    available,
    tally,
    summary() {
      const { count, hits } = tally()
      if (!count) return ''
      return '练了 ' + count + ' 杯 · 连续 ' + hits + ' 杯茶量合格'
    },
    repeat() {
      if (!available()) return false
      const next = structuredClone(start)
      const total = tally()
      attempts = total.count
      streak = total.hits
      for (const key of Object.keys(shop)) {
        if (!Object.hasOwn(next, key)) delete shop[key]
      }
      Object.assign(shop, next)
      cup = shop.slots[1]
      pour = pourPractice(shop, cam, drill)
      return true
    },
  }
}

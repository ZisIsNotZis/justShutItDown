import { worked } from './machine-log.js'
import { pour, rear } from './drinks.js'
import { scanSugar, sugarNeed } from './sugar-head.js'

// Time in compressed shop seconds. Stock moves into a measured chamber
// immediately. The cup receives each whole portion at the end of its stroke.
const reach = 0.14,
  release = 0.17
export const redOutlet = -2.055
const outletX = (field) =>
  field === 'tea' ? redOutlet : field === 'milk' ? rear.鲜奶 : rear.糖泵
const period = (field) =>
  field === 'tea' ? 1 / 500 : field === 'milk' ? 0.25 : 0.145
const unit = (field) => (field === 'milk' ? 130 : 1)
export const doseEnd = (d) =>
  d.start +
  reach +
  (period(d.field) * (d.to - d.from)) / unit(d.field) +
  release
export function doseStatus(s, c) {
  const d = c?.dose
  if (!d) return
  const name = d.field === 'tea' ? '红茶' : d.field === 'milk' ? '鲜奶' : '糖浆'
  const status =
    s.time < d.start
      ? '等' + name + '出口腾空'
      : s.time >= doseEnd(d) - release
        ? name + '收手中'
        : name + '出料中'
  return c.nextDose ? status + ' · 已排糖浆' : status
}
function canExtendSugar(s, tail) {
  return (
    tail?.field === 'sugar' &&
    (s.outlets?.sugar ?? 0) <= doseEnd(tail) + 1e-8 &&
    s.time < doseEnd(tail) - release
  )
}

// Read reserved quantities, never the partly filled cup. Another hand may
// already own the following time slot, in which case we mustn't extend it.
export function queuedSugar(s, c) {
  if (!c?.dose || c.dose.field === 'tea') return
  const tail = c.nextDose ?? c.dose
  if (tail.field === 'sugar' && !canExtendSugar(s, tail)) return
  const trial = projectedCup(c)
  if (typeof sugarNeed(s, trial) !== 'number') return
  if (s.syrup.reader)
    return [
      '读签头',
      tail.field === 'milk' ? '趁量奶扫签，接着出糖' : '扫签补足剩余糖量',
    ]
  return [
    '糖泵',
    tail.field === 'milk' ? '趁量奶先排一泵糖' : '再压一泵，接着出糖',
  ]
}
function projectedCup(c) {
  const trial = { ...c }
  for (const d of [c.dose, c.nextDose]) if (d) trial[d.field] = d.to
  return trial
}
export function measure(s, id, c) {
  const field = id === '鲜奶' ? 'milk' : 'sugar'
  const tail = c.nextDose ?? c.dose
  const until = s.outlets?.[field] ?? 0
  // One follow-up reach is allowed. Check capacity against the finished
  // first shot even if it is still waiting for the nozzle.
  const trial = projectedCup(c)
  const from = trial[field] || 0
  const extend = field === 'sugar' && canExtendSugar(s, tail)
  if (c.nextDose && !extend) return doseStatus(s, c)
  if (field === 'milk' && tail) return doseStatus(s, c)
  if (field === 'milk' && s.kitchen.milk && s.kitchen.milk < 130)
    return '余奶不足一份'
  const msg = id === '读签头' ? scanSugar(s, trial, true) : pour(s, trial, id)
  if (!(trial[field] > from)) return msg
  let job
  if (extend) {
    tail.to = trial[field]
    job = tail
  } else {
    job = {
      field,
      from,
      to: trial[field],
      start: Math.max(s.time, until, tail ? doseEnd(tail) : 0),
    }
    // A continuous lateral pass is possible only before withdrawal starts
    // and when the next spout is free. Preserve this choice across saves.
    if (
      tail?.field === 'milk' &&
      s.time <= doseEnd(tail) - release &&
      job.start === doseEnd(tail)
    )
      job.slide = true
    if (tail) c.nextDose = job
    else c.dose = job
  }
  if (id === '读签头' && s.ledger.machineLog) job.readerAt ??= from + 1
  if (field === 'milk') c.until = trial.until
  const outlets = (s.outlets ??= {})
  outlets[field] = doseEnd(job)
  return (
    (field === 'milk'
      ? '已量奶 130 ml'
      : '已量糖 ' + (trial[field] - from) + ' 泵') +
    ' · ' +
    doseStatus(s, c) +
    (id === '读签头' ? ' · ' + msg : '')
  )
}
export function advanceDoses(s) {
  if (!s.outlets) return
  for (const hands of [
    s.hands,
    s.partner?.hands,
    s.staff?.hands,
    s.prepper?.hands,
  ]) {
    if (!hands) continue
    for (const c of hands) {
      while (c?.dose) {
        const d = c.dose
        const n = Math.floor(
          (s.time - d.start - reach + 1e-8) / period(d.field),
        )
        if (n > 0) c[d.field] = Math.min(d.to, d.from + n * unit(d.field))
        if (d.readerAt != null && c.sugar >= d.readerAt) {
          worked(s, c, '糖泵读签头')
          delete d.readerAt
        }
        if (s.time + 1e-8 < doseEnd(d)) break
        if (c.nextDose) {
          c.dose = c.nextDose
          delete c.nextDose
        } else delete c.dose
      }
    }
  }
}
export function doseFrame(c, time) {
  const d = c?.dose
  if (!d) return
  const t = time - d.start
  const linear = Math.max(
    0,
    Math.min(1, t / reach, (doseEnd(d) - time) / release),
  )
  const slide = d.slide ? d : c.nextDose?.slide ? c.nextDose : null
  const u = slide && (time - slide.start + release) / (release + reach)
  const crossing = slide && u >= 0 && u <= 1
  const strokes = (t - reach) / period(d.field)
  const amount = Math.max(
    d.from,
    Math.min(d.to, d.from + strokes * unit(d.field)),
  )
  return {
    ...d,
    amount,
    extension: crossing ? 1 : linear * linear * (3 - 2 * linear),
    ...(crossing ? { traverse: u * u * (3 - 2 * u) } : {}),
    phase:
      strokes >= 0 && amount < d.to
        ? d.field === 'tea'
          ? (amount - d.from) / (d.to - d.from)
          : strokes % 1
        : null,
  }
}

// Same counter coordinates as the rendered tips. Allow a sideways step along
// the reach boundary. A distant initial click must never pull the player in.
export const outletZ = 2.66
const reachRadius = 1.5
export function doseDistanceHint(c, id, pos) {
  if (id === '双杯奶糖' || id === '单杯奶糖')
    return doseDistanceHint(c,'鲜奶',pos) || doseDistanceHint(c,'读签头',pos)
  if (id === '双杯红茶' || id === '接红尾茶') id = '接红茶'
  if (id === '双杯量奶') id = '鲜奶'
  if (id === '双杯读糖') id = '读签头'
  if (id === '洗糖嘴' || (id === '清洗站' && c?.tool === '糖嘴'))
    return Math.hypot(pos.x - 2.94, pos.z - 0.66) > 2.22
      ? '离洗糖嘴架太远'
      : undefined
  if (id === '糖泵' && (!c || c.tool === '糖嘴'))
    return Math.hypot(pos.x - rear.糖泵, pos.z - outletZ) > 2.22
      ? '靠近糖泵拆装糖嘴'
      : undefined
  if (id === '接红茶')
    return Math.hypot(pos.x - redOutlet, pos.z - outletZ) > reachRadius + 1e-8
      ? '够不着红茶壶嘴'
      : undefined
  if (!c || c.tool || !['鲜奶', '糖泵', '读签头'].includes(id)) return
  const x = id === '鲜奶' ? rear.鲜奶 : rear.糖泵
  if (Math.hypot(pos.x - x, pos.z - outletZ) > reachRadius + 1e-8)
    return id === '鲜奶' ? '够不着奶嘴 · 靠近奶柜' : '够不着糖嘴 · 靠近糖泵'
}
// A queued second reach also limits the operator, but only the hand
// currently at a nozzle occupies the lane in front of other people.
export function doseRails(hands, start) {
  const rails = []
  for (const c of hands) {
    if (!c?.dose) continue
    for (const d of [c.dose, c.nextDose]) {
      if (!d) continue
      const x = outletX(d.field)
      if (rails.some((r) => r.x === x)) continue
      rails.push({
        x,
        z: outletZ,
        radius: Math.max(
          reachRadius,
          Math.hypot(start.x - x, start.z - outletZ),
        ),
      })
    }
  }
  return rails
}
export function doseStep(
  hands,
  start,
  target,
  rails = doseRails(hands, start),
) {
  let next = target
  for (const { x, z, radius } of rails) {
    const dx = next.x - x,
      dz = next.z - z
    const length = Math.hypot(dx, dz)
    if (length > radius + 1e-8)
      next = {
        ...target,
        x: x + (dx * radius) / length,
        z: z + (dz * radius) / length,
      }
  }
  return next
}
export function activeTips(actor, now) {
  const tips = []
  for (const c of actor?.hands ?? []) {
    const d = c?.dose
    if (!d || now < d.start || now >= doseEnd(d)) continue
    tips.push([outletX(d.field), outletZ])
  }
  return tips
}

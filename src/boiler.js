import { markOpening } from './opening-notes.js'
// Step boiler with separate hot reservoir. Times and portions are gameplay values.
export const capacity = 5,
  secondsPerLitre = 2,
  centsPerLitre = 8
export function boiler() {
  return { on: false, litres: 0, progress: 0 }
}
function holdsHalf(item) {
  return item?.tool === '茶包' && item.litres % 1
}
export function heat(s, dt) {
  const b = s.boiler
  if (!b.on || b.hold || b.litres === capacity) return
  const target =
    b.limit == null
      ? capacity
      : Math.min(capacity, b.limit - (s.ledger.water ?? 0))
  // A reset can lower the target below heat already paid for. Keep
  // that progress until the next draw, never subtract billed time.
  if (target <= b.litres) {
    b.hold = true
    return
  }
  const heating = Math.min(
    dt,
    Math.max(0, (target - b.litres) * secondsPerLitre - b.progress),
  )
  s.ledger.heating = (s.ledger.heating ?? 0) + heating
  const elapsed = b.progress + heating
  const step =
    s.leaves?.half || b.litres % 1 || target % 1 || s.loader?.packet?.litres % 1 ||
    s.hands?.some(holdsHalf) || s.partner?.hands.some(holdsHalf) ||
    s.prepper?.hands.some(holdsHalf)
      ? 0.5
      : 1
  const whole = Math.floor((elapsed + 1e-9) / (secondsPerLitre * step)) * step
  b.litres = Math.min(target, b.litres + whole)
  if (b.limit != null && b.litres + (s.ledger.water ?? 0) >= b.limit) {
    b.hold = true
    b.progress = 0
    return
  }
  b.progress =
    b.litres === capacity ? 0 : Math.max(0, elapsed - whole * secondsPerLitre)
}
export function waterHint(s, need) {
  const b = s.boiler
  if (!b.on) return '先点茶桶左侧烧水机开机'
  if (b.hold && b.litres < need)
    return (
      '余水 ' +
      b.litres +
      ' 升 · ' +
      refillAdvice(s, need, '点下方「已停补」恢复补水')
    )
  if (
    b.limit != null &&
    b.litres < need &&
    b.limit - (s.ledger.water ?? 0) < need
  )
    return '这批需 ' + need + ' 升，超出预订量 · 点下方蓝牌恢复补水'
  const wait = (need - b.litres) * secondsPerLitre - b.progress
  return (
    '热水 ' +
    b.litres +
    ' / ' +
    need +
    ' 升' +
    (wait > 0 ? ' · 还要 ' + Math.ceil(wait) + ' 秒' : ' · 可用')
  )
}
export function drawWater(s, need) {
  const b = s.boiler
  if (!b.on || b.litres < need) return waterHint(s, need)
  b.litres -= need
  s.ledger.water = (s.ledger.water || 0) + need
}
export function power(s, h) {
  if (s.hands[h]) return '空手操作烧水机'
  const b = s.boiler
  b.on = !b.on
  if (b.on) markOpening(s, 'heat')
  if (!b.on) return '烧水机已关 · 关店后排空'
  return b.hold ? '只取余水 · 点下方黄牌恢复补水' : '烧水机启动 · 每两秒一升'
}

export function waterBill(s) {
  return Math.round(
    ((s.ledger.heating ?? 0) * centsPerLitre) / secondsPerLitre + 1e-8,
  )
}
export function setWaterLimit(s, h, litres) {
  if (s.hands[h]) return '空手设定烧水量'
  if (!s.prepPage) return '先装备料屏'
  if (s.phase !== 'prep') return '开早时按预订设定'
  if (!litres) return '没有预订用水，仍按原设置'
  const b = s.boiler
  s.ledger.plannedLitres = litres
  b.limit = litres
  b.hold = (s.ledger.water ?? 0) + b.litres >= litres
  return waterPlanHint(s)
}
// A late order or an overpour can require another litre. Never charge for
// a button press: the meter still bills only actual heating time.
export function extraLitre(s, h, fullPot = false) {
  const b = s.boiler
  if (s.hands[h]) return '空手追加热水'
  if (s.phase !== 'service' || b.limit == null) return '先在开早设好预订水量'
  if (b.litres >= capacity) return '水箱已满，先取水'
  if (!b.hold) return '上一批还没烧完，等黄牌再加'
  const used = s.ledger.water ?? 0
  const add = fullPot ? 3 - b.litres : 1
  if (add <= 0) return '余水够泡三升，不用补'
  b.limit = used + b.litres + add
  b.hold = false
  s.ledger.extraLitres = (s.ledger.extraLitres ?? 0) + add
  if (fullPot)
    return '追加 ' + add + ' 升' + (b.on ? '，够一桶停补' : '，点上方开机')
  return b.on ? '再烧一升，到量停补' : '已追加一升，点上方开机'
}
export function refillAdvice(s, need, task) {
  const b = s.boiler
  if (s.phase !== 'service' || b.limit == null || !b.hold) return task
  const gap = need - b.litres
  if (need === 3 && gap > 1)
    return task + ' · 差 ' + gap + ' 升，Shift 右键补到三升'
  return gap === 1
    ? task + ' · 只差一升，按住 Shift 左键补一升'
    : task + ' · 差 ' + gap + ' 升'
}
export function waterPlanHint(s) {
  const b = s.boiler
  if (b.limit == null) return ''
  const left = Math.max(0, b.limit - (s.ledger.water ?? 0) - b.litres)
  return (
    (s.ledger.extraLitres ? '累计设定 ' : '预订 ') +
    b.limit +
    ' 升 · ' +
    (b.hold
      ? '已停补'
      : (b.on ? '还要烧 ' : '先开机，还要烧 ') + left + ' 升') +
    (s.phase === 'service' && b.hold && b.litres < capacity
      ? ' · Shift 左键补一升' + (b.litres < 3 ? '，Shift 右键补到三升' : '')
      : '') +
    ' · 点击恢复自动补水'
  )
}
export function refillSwitch(s, h) {
  if (s.hands[h]) return '空手调补水'
  const b = s.boiler
  if (b.limit != null) {
    delete b.limit
    b.hold = false
  } else b.hold = !b.hold
  return b.hold
    ? '停止补水 · 仍可开机取余水'
    : b.on
      ? '恢复自动补水'
      : '恢复自动补水 · 点上方开机'
}

export function waterLeft(s) {
  return s.boiler.litres + s.boiler.progress / secondsPerLitre
}

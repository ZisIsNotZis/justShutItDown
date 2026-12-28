import { shakerPads } from './shaker.js'
import { workArea, recordWork, toHeads } from './badge-work.js'
import { newServiceLog, serviceTask, recordService } from './staff-cost.js'
import { stationLabel, worktop } from './layout.js'
import { buyEquipment } from './day.js'
import { selected, splitBand, switchBand } from './bands.js'
import { columns, badgeRows, recordCell, recordYield } from './motion-grid.js'
export { columns }
export const monitorPrice = 42
export const rows = badgeRows
export const legs = ['接杯', '加冰', '封杯', '出餐', '其他']
function segment(s) {
  return {
    day: s.day,
    stations: {},
    work: { split: true, rows: {} },
    service: newServiceLog(),
    carry: newCarry(),
    trips: {
      ...newTrips(),
      ...(s.staff && heldDrinks(s.staff) ? { carried: true } : {}),
    },
    steps: 0,
    blocked: 0,
    cups: 0,
    metres: 0,
    distances: legs.map(() => 0),
    grid: Array(columns * rows).fill(0),
  }
}
export function monitorAction(s, id, h) {
  if (!s.monitor) {
    if (id !== '动线屏') return '先装动线屏'
    if (s.money < monitorPrice) return '动线屏需要 ¥' + monitorPrice
    buyEquipment(s, '动线屏', 100 * monitorPrice)
    s.monitor = { current: segment(s) }
    return '阿满的工牌已连接 · 从现在开始记录'
  }
  if (id === '当班手环') return switchBand(s)
  const m = selected(s)
  if (id === '工位路程') {
    if (m === s.monitor) return '先切到当班手环'
    const page = h === 1 ? 'pickups' : true
    m.details = m.details === page ? false : page
    if (m.details === 'pickups') {
      m.review = false
      return '阀下到交接 · 只计阿满已接走的杯子'
    }
    m.review = false
    return m.details ? '工位路程 · 按两段中较长的路程排序' : '已切回动线热图'
  }
  if (id === '接杯明细') {
    if (m !== s.monitor) return '先切回阿满的工牌'
    if (h === 1) {
      m.details = m.details === 'prep' ? false : 'prep'
      m.review = false
      return m.details ? '小禾 · 当班路程和受阻' : '已切回动线热图'
    }
    m.details = m.details === true ? false : true
    return m.details ? '接杯明细 · 按下方留样键对照' : '已切回动线热图'
  }
  if (id === '动线屏') {
    if (m === s.monitor && h === 1) {
      m.details = m.details === 'work' ? false : 'work'
      m.review = false
      return m.details ? '阿满工位 · 米 / 用时秒 / 其中受阻秒' : '已切回动线热图'
    }
    if (m.details) {
      m.details = false
      m.review = false
      return '已切回动线热图'
    }
    if (!m.reference) return '下方按键保留一段作对照'
    m.review = !m.review
    return m.review ? '查看上段 · 本段仍在记录' : '查看本段'
  }
  if (m !== s.monitor) {
    if (m.current.metres <= 0.001 && !m.current.pickups)
      return '还没走动，先去干活'
    splitBand(m, s.day)
    return '手环已留样 · 下一段开始'
  }
  if (!m.current.steps) return '还没录到阿满的脚步'
  if (!m.current.cups) return '先直交或装袋一杯再留样'
  m.reference = m.current
  m.review = false
  m.current = segment(s)
  return '已保留上段 · 从现在开始对照'
}
export function resetMotion(s) {
  const m = s.monitor
  if (!m) return
  delete m.workArea
  for (const b of s.bands ?? []) splitBand(b, s.day)
  m.review = false
  if (m.current.cups) m.reference = m.current
  m.current = segment(s)
}
// One sample per staff decision. The badge only sees this employee;
// nothing before installation or from the player's movement is inferred.
function newTrips() {
  return { starts: 0, pairs: 0, manual: 0, opened: 0 }
}
// Only compare hands across a single decision. A carried cup predating the
// segment may finish in it but cannot create a new trip or a second pickup.
function recordTrip(r, before, after, manual, opened) {
  if (!before && after) {
    r.starts++
    r.pending = true
  }
  if (r.pending && after === 2) {
    r.pairs++
    delete r.pending
  }
  if (!after) delete r.pending
  if (manual) r.manual++
  if (opened) r.opened++
}
// Attribute a loaded walk to the pad of the first successful pickup.
// A second drink shares the walk. Cutting a segment mid-trip never invents
// an origin for a cup which the badge did not see being picked up.
function newCarry() {
  return { left: { starts: 0, metres: 0 }, right: { starts: 0, metres: 0 } }
}
function recordCarry(bucket, pad, before, after, delta) {
  const c = (bucket.carry ??= { ...newCarry(), partial: true })
  if (before && c.origin) c[c.origin].metres += delta
  if (!after || !before) delete c.origin
  if (!before && after && Number.isInteger(pad) && pad >= 2) {
    c.origin = worktop(pad) ? 'bench' : pad === 2 ? 'near' : pad < 8 ? 'left' : 'right'
    c[c.origin] ??= { starts: 0, metres: 0 }
    c[c.origin].starts++
  }
}
export function carryText(bucket, side) {
  const row = bucket.carry?.[side]
  return row ? row.starts + ' 趟 / ' + row.metres.toFixed(1) + ' 米' : '—'
}
export function heldDrinks(w) {
  if (w.scrapTrip) return 0
  return Number(!!w.hands[0]?.label) + Number(!!w.hands[1]?.label)
}
export function openGrip(w) {
  const [a, b] = w.hands
  return Number(!!a?.label && !a.lid) + 2 * Number(!!b?.label && !b.lid)
}
export function sampleMotion(s, delta, finished, iceTaken, before, opened, grip) {
  const w = s.staff,
    m = s.monitor.current
  const daily = (s.ledger.motion ??= {
    metres: 0,
    cups: 0,
    work: { split: true, rows: {} },
    blocked: 0,
    trips: newTrips(),
    service: newServiceLog(),
    carry: newCarry(),
  })
  const blocked = Number(w.task === '借过一下！')
  recordCell(m.grid, w, 1)
  m.steps++
  if (iceTaken > 0) {
    if (w.task === '提冰桶' || w.task === '提保冷冰')
      m.buckets = (m.buckets ?? 0) + 1
    else if (w.task === '去后门加冰')
      m.directIce = (m.directIce ?? 0) + iceTaken
  }
  const loading = toHeads(w)
  const name = loading
    ? '封杯'
    : w.task === '接杯' || w.task === '再接一杯' || w.task === '等联动泵'
      ? '接杯'
      : w.target === '制冰机' || w.target === '四份冰' || w.target === '保冷冰'
        ? '加冰'
        : ['打包袋', '甲位', '乙位'].includes(w.target)
          ? '出餐'
          : w.target
  if (loading || w.target === '加冰' || w.target === '封杯') {
    const pos = loading ? '双头' : stationLabel(s, w.target)
    const old = m.stations[name]
    m.stations[name] = old && old !== pos ? '多处' : pos
  }
  const index = legs.indexOf(name)
  m.distances[index < 0 ? legs.length - 1 : index] += delta
  const after = heldDrinks(w)
  const manual = w.task === '取袋' && w.hands[w.hand]?.tool === '打包袋'
  const task = serviceTask(w, s.ice.bin)
  const area = workArea(w, s.shaker && shakerPads.includes(w.target))
  // Compare just this decision. Neither a blocked approach nor a repeated
  // sampling tick with the same task counts as another closure.
  const closure = (grip & (1 << w.hand)) && (
    (w.task === '封杯' && w.hands[w.hand]?.lid) ||
    (w.task === '上压盖机' && !w.hands[w.hand] &&
      s.shaker?.jobs[w.target]?.staffLoad)
  )
  s.monitor.workArea = area
  for (const bucket of [m, daily]) {
    recordWork(bucket, area, delta, closure)
    const service = (bucket.service ??= { ...newServiceLog(), partial: true })
    recordService(s, service, task, !before && after, finished)
    if (!bucket.trips) bucket.trips = { ...newTrips(), partial: true }
    recordCarry(bucket, w.target, before, after, delta)
    recordTrip(bucket.trips, before, after, manual, opened)
    bucket.metres += delta
    bucket.cups += finished
    bucket.blocked += blocked
    recordYield(bucket, w, !!s.positions)
  }
}
export function perCup(m) {
  return m.cups ? (m.metres / m.cups).toFixed(1) + ' 米/杯' : '待收尾'
}

// One observation per 100 ms decision. Waiting for a batch is not a blocked
// aisle. The badge reports the destination, never guesses who stood in the way.
export function samplePrep(s, delta) {
  const w = s.prepper
  const blocked = w.task === '借过一下！'
  const log = (s.ledger.prepMotion ??= {
    metres: 0,
    blocked: 0,
    steps: 0,
    targets: {},
  })
  log.steps++
  const key = w.target ?? '让路'
  if (!blocked) delete log.streak
  if (!delta && !blocked) return
  const r = (log.targets[key] ??= { metres: 0, blocked: 0 })
  log.metres += delta
  r.metres += delta
  if (!blocked) return
  recordYield(log, w, !!s.positions)
  log.blocked++
  r.blocked++
  if (log.streak?.key !== key) log.streak = { key, at: s.time, ticks: 0 }
  log.streak.ticks++
  if (log.streak.ticks > (log.longest?.ticks || 0))
    log.longest = { ...log.streak }
}
export function prepRoutes(log) {
  return Object.entries(log?.targets ?? {}).sort(
    ([, a], [, b]) => b.blocked - a.blocked || b.metres - a.metres,
  )
}

import { emptyFilmHint, filmBlock, filmHead, filmSeconds } from './film.js'
import { worked } from './machine-log.js'
import { cupExpired } from './freshness.js'
import { pressSeconds, tryPress, feedName, feedBlock } from './lid-feed.js'
import { buyEquipment } from './day.js'
import {
  ingredientError,
  errorFor,
  flatFoam,
  setLid,
  itemFor,
  foamHint,
  foamLeft,
  canRefresh,
  recipe,
  shakeStroke,
  shakeable,
  shakeCount,
  shakeGoal,
} from './drinks.js'

export const shakerPads = [11, 12]
export const shakerPrice = 68
const cycle = 0.26
export function buyShaker(s) {
  if (s.shaker) return '封好的奶茶或冰摇茶放右排末两垫，绿灯取杯'
  if (s.money < shakerPrice) return '双头摇茶机需要 ¥' + shakerPrice
  if (shakerPads.some((i) => s.slots[i])) return '先腾空右排最后两个圆垫'
  buyEquipment(s, '双头摇茶机', 100 * shakerPrice)
  s.shaker = { jobs: {}, finished: 0 }
  return '双头摇茶机装好 · 两边可各自放杯'
}
// Start early enough for the clerk's 12-second pickup window. Waiting
// never owns the clamp. Re-read the ticket before moving the motor.
const lead = 16
export function toggleBooking(s) {
  if (shakerPads.some((i) => s.shaker.jobs[i] || waitingFor(s, i)))
    return '先取走蓝灯杯，等黄灯松夹再换档'
  s.shaker.booking = !s.shaker.booking
  return s.shaker.booking
    ? '预订档 · 蓝灯可取，取餐前 16 秒自动打泡'
    : '即摇档 · 放杯就摇'
}
function booked(s, c, now) {
  if (
    !s.shaker?.booking ||
    !c?.label ||
    c.label.void ||
    c.stale ||
    c.tainted ||
    cupExpired(s, c, now)
  )
    return
  const o = s.book.queue.find((o) => o.id === c.label.id)
  if (o?.pickupAt == null) return
  const line = itemFor(o, c.label.n)
  if (
    !line ||
    line.done ||
    line.drink !== c.label.drink ||
    !recipe(line)?.foam ||
    ingredientError(c, line)
  )
    return
  return o.pickupAt - lead
}
export function waitingFor(s, i) {
  const t = s.shaker?.waiting?.[i],
    c = s.slots[i]
  if (!t || !c?.lid || c.label?.id !== t.id || c.label.n !== t.n) return
  return booked(s, c, s.time)
}
export function startShake(s, i) {
  if (!s.shaker || !shakerPads.includes(i) || s.shaker.jobs[i]) return
  if (s.shaker.waiting) delete s.shaker.waiting[i]
  return tryPress(s, i) || beginShake(s, i, s.time)
}
function beginShake(s, i, at) {
  const c = s.slots[i]
  if (
    !c?.lid ||
    !shakeable(c, at) ||
    recipe(c.label)?.layered ||
    c.tainted ||
    c.stale ||
    cupExpired(s, c, at)
  )
    return
  const due = booked(s, c, at)
  const hold = due > at && !c.foamUntil
  const needed =
    (hold ? shakeGoal(c) - 4 : shakeGoal(c)) - shakeCount(c, at + cycle)
  if (hold) {
    ;(s.shaker.waiting ??= {})[i] = { id: c.label.id, n: c.label.n }
    if (needed <= 0) return '蓝灯待摇 · 取餐前 16 秒自动打泡'
  }
  s.shaker.jobs[i] = { start: at, done: 0, needed }
  return hold ? '先混匀茶奶 · 蓝灯时可取走' : '夹杯 · 绿灯再取'
}
function advanceHead(s, i) {
  const machine = s.shaker,
    c = s.slots[i]
  let job = machine.jobs[i]
  if (job?.press) {
    const at = job.start + (job.film ? filmSeconds : pressSeconds)
    if (s.time + 1e-9 < at) return
    setLid(c, true, at)
    worked(s, c, '双头压盖')
    if (job.film) {
      worked(s, c, '封膜组件')
      c.film = true
      machine.feed.film.used++
      s.ledger.filmCups = (s.ledger.filmCups ?? 0) + 1
    }
    machine.feed.finished++
    delete machine.jobs[i]
    beginShake(s, i, at)
    job = machine.jobs[i]
  }
  let released = -Infinity
  if (job) {
    while (
      job.done < job.needed &&
      s.time + 1e-9 >= job.start + (job.done + 1) * cycle
    ) {
      worked(s, c, '双头摇茶机')
      job.done++
      shakeStroke(c, job.start + job.done * cycle)
    }
    if (job.done < job.needed) return
    delete machine.jobs[i]
    if (!machine.waiting?.[i]) {
      machine.finished++
      return
    }
    released = job.start + job.done * cycle
  }
  if (!machine.waiting?.[i]) return
  const due = waitingFor(s, i)
  if (due > s.time) return
  delete machine.waiting[i]
  if (due == null) return
  // A coarse tick can cover pressing, mixing, waiting and foaming.
  beginShake(s, i, Math.max(released, due))
  if (machine.jobs[i]) advanceHead(s, i)
}
export function advanceShaker(s) {
  if (s.shaker) for (const i of shakerPads) advanceHead(s, i)
}
export function motorStroke(s, i) {
  const job = s.shaker?.jobs[i]
  return job && !job.press
    ? Math.min(1, Math.max(0, (s.time - job.start) / cycle - job.done))
    : 0
}
export function shakerHeight(s, i) {
  const job = s.shaker?.jobs[i]
  return job && !job.press
    ? 0.045 * (1 - Math.cos(((s.time - job.start) * Math.PI * 2) / cycle))
    : 0
}
// The feed reader sees the printed recipe, not subsequent order changes.
function readerFault(s, c) {
  if (!s.shaker.feed) return
  if (!c.lid) return s.shaker.feed.paused ? undefined : feedBlock(s, c)
  if (!c.label || !recipe(c.label)) return '需要有效杯签'
  const error = errorFor(c, c.label, s.time)
  if (error !== flatFoam) return error
}
export function shakerLight(s, i) {
  if (s.shaker.jobs[i]) return 'busy'
  const c = s.slots[i]
  if (!c) return 'idle'
  if (c.stale || c.tainted || cupExpired(s, c) || c.label?.void) return 'reject'
  if (readerFault(s, c)) return 'reject'
  if (!c.lid) return 'idle'
  if (recipe(c.label)?.foam) {
    if (ingredientError(c, c.label)) return 'reject'
    if (waitingFor(s, i) != null) return 'waiting'
    if (!foamLeft(c, s.time)) return 'flat'
    if (canRefresh(c, s.time)) return 'thin'
    return 'ready'
  }
  return s.shaker.feed || shakeCount(c, s.time) >= 4 ? 'ready' : 'idle'
}
export function shakerHint(s, id) {
  if (id === '摇茶机')
    return s.shaker
      ? (s.shaker.booking ? '预订档 · 右键改即摇' : '右键切预订档') +
          ' · 本机累计摇好 ' +
          s.shaker.finished +
          ' 杯'
      : '双头摇茶机 ¥' + shakerPrice + ' · 右排末两垫，奶茶和冰摇茶封好再放'
  if (!s.shaker || !shakerPads.includes(id)) return
  if (s.shaker.jobs[id]?.press)
    return s.shaker.jobs[id].film
      ? '封膜中 · 松夹前别取杯'
      : '压盖中 · 松夹前别取杯'
  if (s.shaker.jobs[id])
    return (
      '摇茶中 · ' +
      shakeCount(s.slots[id], s.time) +
      '/' +
      (s.shaker.waiting?.[id] ? 4 : shakeGoal(s.slots[id]))
    )
  const light = shakerLight(s, id)
  if (light === 'waiting')
    return (
      '蓝灯 · ' +
      (s.slots[id].milk ? '奶已匀 · ' : '') +
      Math.ceil(waitingFor(s, id) - s.time) +
      ' 秒后打泡，可提前取杯'
    )
  if (light === 'reject') {
    const c = s.slots[id]
    if (c.stale || c.tainted || cupExpired(s, c)) return '红灯 · 这杯得回收'
    if (c.label?.void) return '红灯 · 杯签已作废'
    const fault = readerFault(s, c)
    return fault
      ? '红灯 · ' + fault
      : foamHint(c, s.time) || '红灯 · 查杯签和余期'
  }
  if (light === 'flat') return '泡沫落了 · 提起重放机摇，或拿在手里摇'
  if (s.slots[id]?.lid && recipe(s.slots[id].label)?.foam)
    return foamHint(s.slots[id], s.time)
  if (s.shaker.feed && !s.shaker.feed.paused) {
    const c = s.slots[id]
    const empty = emptyFilmHint(s, id)
    if (empty && !c?.lid) return (c && feedBlock(s, c)) || empty
    const stock =
      feedName(id) +
      '余 ' +
      s.shaker.feed[id] +
      (filmHead(s.shaker.feed, id) ? ' 张膜' : ' 盖')
    if (!c) return stock + ' · 放配好的贴签杯'
    if (!c.lid)
      return (
        feedBlock(s, c) ||
        filmBlock(s.shaker.feed, id, c) ||
        (!s.shaker.feed[id]
          ? stock + ' · 取五盖补仓或手动扣盖'
          : '提起重放启动压盖')
      )
    return '已封好 · ' + (empty || stock)
  }
  if (recipe(s.slots[id]?.label)?.layered) return '雪线签 · 不启动摇茶'
  if (!s.slots[id]) return '奶茶和冰摇茶封好自动摇 · 普通杯照常放'
  if (
    shakeCount(s.slots[id], s.time) >= shakeGoal(s.slots[id]) &&
    !cupExpired(s, s.slots[id]) &&
    !s.slots[id].stale
  )
    return '摇好了 · 取杯或装袋'
}

export function feedStation(s, c) {
  const feed = s.shaker?.feed
  if (!feed || feed.paused || c.lid || feedBlock(s, c)) return
  return shakerPads.find(
    (i) => feed[i] && !s.slots[i] && !filmBlock(feed, i, c),
  )
}

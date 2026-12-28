import { milkDose } from './milk-portions.js'
import { loseMilk } from './milk-loss.js'
import { worked } from './machine-log.js'
import { planCells, iceTicket, spentDoser } from './ice-doser.js'
import { scoopMl } from './cup-ice.js'
import { iceDelay, milkRisk } from './pickup.js'
import { baseTicket } from './sweep-ticket.js'
import { mainSocket, meterWashDuration } from './wash-station.js'
import { recordDose, meterFrame } from './meter-motion.js'
import { allHands } from './hands.js'
import { buyEquipment } from './day.js'
import { iceNeeded, volume, warmth, recipe, canTopUp } from './drinks.js'
import { cupExpired } from './freshness.js'
import { jugDeadline } from './milk-lots.js'
import { locked } from './press.js'

export const meterPrice = 16
export { milkDose }
export const heldMeter = (s) => allHands(s).find((c) => c?.tool === '定量奶壶')
export function milkTicket(s, c, until = heldMeter(s)?.until) {
  const key = baseTicket(s, c)
  if (
    key &&
    !c.milk &&
    !warmth(c, s.time) &&
    recipe(c.label).milk === milkDose &&
    canTopUp(c, c.label) &&
    !milkRisk(s, c, until)
  )
    return key
}
function busyPad(s, id) {
  return locked(s, id) || s.shaker?.jobs[id] || (s.open && id === 1)
}

// A paired pass starts and ends on one uninterrupted strip. Work from
// the live cups, not the original order quantity or the jug capacity.
function milkStrip(s, first) {
  const row =
    first >= 8 && first <= 12 ? 8 : first >= 3 && first <= 7 ? 3 : null
  const id = s.slots[first].label.id
  const same = (i) =>
    s.slots[i]?.label?.id === id && !busyPad(s, i) && baseTicket(s, s.slots[i])
  let start = first,
    end = first
  if (row != null) {
    while (start > row && same(start - 1)) start--
    while (end < row + 4 && same(end + 1)) end++
  }
  return { start, end, id }
}

function pairIce(s, h, strip, targets) {
  const scoop = s.hands[h]
  const key = h ? '右键' : '左键'
  if (s.clean.hands[h]) return { reason: '持斗手待洗' }
  if (spentDoser(scoop, s.time))
    return { step: ['冰斗', 'Shift + ' + key + '点挂架排水，留住剩冰'] }
  const order = s.book.queue.find((o) => o.id === strip.id)
  let need = 0
  for (let i = strip.start; i <= strip.end; i++) {
    const c = s.slots[i]
    const n = iceNeeded(c.label) - Number(c.ice || 0)
    if (n <= 0 || !iceTicket(s, c)) continue
    // The player may still choose a manual pass. Don't advise a sweep
    // across a cup whose ice must wait for collection or won't fit.
    if (iceDelay(s, order, c)) return { reason: '预订冰先等取件' }
    if (volume(c) + n * scoopMl + (targets.includes(i) ? milkDose : 0) > 500)
      return { reason: '先核对余量' }
    need += n
  }
  if (!need) return {}
  const { source, left, stock, single } = planCells(s, scoop, need)
  if (left > 0) {
    if (!stock) return { reason: '冰不够，稍后补冰' }
    return {
      step: [
        source,
        (single ? 'Shift + ' : '') +
          key +
          (single ? '舀一格' : '装冰斗') +
          ' · 这排还要装 ' +
          left +
          ' 格冰',
      ],
    }
  }
  return { paired: true }
}

// Taking the jug opts into batch work. Recheck the actual stickers after
// every dose: another hand can move a cup or finish it during the sweep.
function milkTargets(s, jug) {
  const k = s.kitchen
  const until = jug.until ?? (k.milk ? jugDeadline(s) : undefined)
  const targets = [],
    seen = new Set()
  for (let i = 0; i < s.slots.length; i++) {
    const c = s.slots[i]
    if (
      !c?.label ||
      busyPad(s, i) ||
      !milkTicket(s, c, until) ||
      volume(c) + milkDose > 500
    )
      continue
    const key = c.label.id + '/' + c.label.n
    if (seen.has(key)) continue
    seen.add(key)
    targets.push(i)
  }
  return targets
}

export function meterLimit(s, jug) {
  return Math.min(3, milkTargets(s, jug).length)
}

export function meterStep(s, h) {
  const jug = s.hands[h]
  const key = h ? '右键' : '左键'
  if (jug.until <= s.time || (jug.used && !jug.count) || s.clean.hands[h]) {
    if (mainSocket(s)) return [null, '等清洗站主槽空出再洗奶壶']
    return [
      '清洗站',
      key +
        (jug.count
          ? '奶壶送洗，弃奶 ' + jug.count * milkDose + ' ml'
          : '空奶壶送洗，洗完自动归架'),
    ]
  }
  const k = s.kitchen
  const targets = milkTargets(s, jug)
  if (!targets.length) {
    if (jug.count)
      return [
        null,
        '台面没有合适的杯签 · 奶壶还剩 ' + jug.count + ' 份，先核单',
      ]
    return ['定量奶壶', key + '先放回净奶壶，等要加奶的杯子排好']
  }
  const need = Math.min(targets.length, 3) - jug.count
  if (
    need > 0 &&
    !jug.used &&
    k.milk >= milkDose &&
    k.milkUntil > s.time &&
    (jug.batch == null || jug.batch === (k.milkBatch ?? 0))
  ) {
    if (s.outlets?.milk > s.time) return [null, '等鲜奶出口停下再装壶']
    const n = Math.min(need, Math.floor(k.milk / milkDose))
    return ['鲜奶', key + '点取 ' + n + ' 份奶 · Shift 按住按签装量']
  }
  if (!jug.count) {
    const mate = s.hands[1 - h]
    if (
      mate?.tool === '冰斗' &&
      !mate.count &&
      (!k.milk || s.time >= k.milkUntil)
    )
      return ['冰斗', (h ? '左键' : '右键') + '先挂空斗，腾手开奶盒']
    if (
      !s.hands[1 - h] &&
      !s.clean.hands[1 - h] &&
      (!k.milk || s.time >= k.milkUntil) &&
      s.dairy.shelf[0]?.through >= s.day
    )
      return ['鲜奶', (h ? '左键' : '右键') + '空手开新盒，再装奶壶']
    return ['定量奶壶', key + '先放回空奶壶，检查奶柜']
  }
  const first = targets[0]
  const mate = s.hands[1 - h]
  const strip = milkStrip(s, first)
  const ice = mate?.tool === '冰斗' ? pairIce(s, 1 - h, strip, targets) : {}
  if (ice.step) return ice.step
  const paired = ice.paired || (mate?.count && mate.tool === '瓜盆')
  const pad = paired ? strip.start : first
  const count = Math.min(
    jug.count,
    targets.filter((i) => i <= strip.end).length,
  )
  return [
    pad,
    key +
      '从第 ' +
      s.slots[pad].label.n +
      ' 杯开始，Shift 按签扫奶 · 可加 ' +
      count +
      ' 杯' +
      (paired
        ? ' · 松 Shift 再按住' +
          (h ? '左键' : '右键') +
          (strip.end > pad
            ? '扫到第 ' + s.slots[strip.end].label.n + ' 杯'
            : '')
        : ice.reason
          ? ' · 只扫奶，' + ice.reason
          : ''),
  ]
}
export function meterHint(s, c, byLabel = false) {
  if (c?.tool === '定量奶壶') {
    if (c.until <= s.time) return '奶壶到期 · 清洗站弃奶送洗'
    const frame = meterFrame(s, c)
    if (frame?.stroke && frame.count > c.count)
      return '奶壶 · 正在压第 ' + frame.stroke + ' 份'
    if (c.count)
      return (
        '奶壶 ' +
        c.count * milkDose +
        ' ml · 余 ' +
        (Math.floor(c.until - s.time) || '不足 1') +
        (byLabel ? ' 秒 · 按签加奶' : ' 秒 · 按住扫杯 / Shift 按签')
      )
    return c.used
      ? '空奶壶 · 清洗站送洗'
      : '空奶壶 · 按住鲜奶装三份，Shift 按住按签装量'
  }
  if (!s.meter) return '空手购壶 ¥' + meterPrice + ' · 一壶三杯，每杯 130 ml'
  if (s.meter.ready > s.time) return '奶壶清洗中'
  return heldMeter(s) ? '奶壶已取走' : '取定量奶壶 · 点鲜奶装料'
}
export function meterAction(s, id, h) {
  const jug = s.hands[h]
  if (jug?.tool !== '定量奶壶') {
    if (jug) return '腾手取奶壶'
    if (s.clean.hands[h]) return '先洗手'
    if (!s.meter) {
      if (s.money < meterPrice) return '定量奶壶需要 ¥' + meterPrice
      buyEquipment(s, '定量奶壶', meterPrice * 100)
      s.meter = { ready: 0 }
    }
    if (heldMeter(s) || s.meter.ready > s.time) return meterHint(s)
    s.hands[h] = { tool: '定量奶壶', count: 0 }
    return '拿到定量奶壶'
  }
  if (id === '定量奶壶' && jug.until == null) {
    s.hands[h] = null
    return '净壶放回'
  }
  if (id === '清洗站') {
    if (mainSocket(s)) return '清洗站占用中 · 等洗完或取走净壶'
    const waste = jug.count * milkDose
    loseMilk(s.ledger, 'jug', waste)
    s.meter.ready = s.time + meterWashDuration
    s.hands[h] = null
    return '奶壶送洗 · 弃奶 ' + waste + ' ml'
  }
  if (s.clean.hands[h]) return '请把奶壶送洗'
  if (jug.until <= s.time) return meterHint(s, jug)
  if (id === '鲜奶' || id === '按签装奶') {
    if (s.outlets?.milk > s.time) return '鲜奶出口正在用，等收手'
    if (jug.used) return '用过的奶壶先送洗'
    if (jug.count === 3) return '三份装满 · 去前台扫杯'
    const k = s.kitchen
    if (k.milk < milkDose || s.time >= k.milkUntil) return '另一手开新盒'
    if (jug.batch != null && jug.batch !== (k.milkBatch ?? 0))
      return '不同盒不混装，先用壶中奶'
    if (id === '按签装奶' && jug.count >= meterLimit(s, jug))
      return jug.count ? '台面签杯的奶够了' : '台面没有可加奶的签杯'
    jug.batch = k.milkBatch ?? 0
    jug.until ??= jugDeadline(s)
    if (!jug.count) s.meter.load = (s.meter.load ?? 0) + 1
    jug.count++
    k.milk -= milkDose
    return '装奶 ' + jug.count + '/3 份'
  }
  if (typeof id !== 'number' || !jug.count) return meterHint(s, jug)
  const c = s.slots[id]
  if (!c || c.tool) return '对准杯子'
  if (busyPad(s, id)) return '等设备停下'
  if (c.lid || c.milk) return c.lid ? '已封杯' : '已有奶，跳过'
  if (c.stale || c.tainted || cupExpired(s, c)) return '这杯要回收'
  if (warmth(c, s.time)) return '热饮不能加料'
  if (volume(c) + milkDose > 500) return '装不下整份奶'
  worked(s, c, '定量奶壶')
  c.milk = milkDose
  c.until = Math.min(c.until ?? Infinity, jug.until)
  jug.count--
  jug.used = true
  recordDose(s, jug, id, c)
  return '定量出奶 · 每份 130 ml'
}

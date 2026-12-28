import { worked } from './machine-log.js'
import { blenderX } from './counter-controls.js'
import { slushLife } from './cup-ice.js'
import { recordWaste } from './cup-waste.js'
import { allHands } from './hands.js'
import { buyEquipment } from './day.js'
import { volume, slushLeft, recipe } from './drinks.js'
import { cupExpired } from './freshness.js'
import { cup } from './prep.js'
export const blenderPrice = 76
export const standPoint = { x: blenderX, y: 0.927, z: 2.74 }
export const standPrice = 24
export const rinsePrice = 32
export const rinseTime = 2
// Fictional machine program in compressed game seconds. A quick rinse
// frees the jug between drinks but never resets its shift contact history.
export function cleanSeconds(b) {
  return b.contact === '奶' ? 8 : 6
}
export function cleanStage(s) {
  const b = s.blender
  if (!b?.sanitizing) return
  const left = b.until - s.time
  return left > 4 ? '循环清洗' : left > 1 ? '缸内消毒' : '排水中'
}
export function cleanHint(s) {
  const b = s.blender
  if (!b) return '先装搅拌机'
  if (b.until || b.flow) return blenderHint(s)
  if (b.cup) return '先取下架上的杯子'
  if (b.mix) return '整缸弃料并冲洗 · 成品要留就拿杯接回'
  if (b.dirty) return '空手冲洗残料'
  if (b.contact)
    return b.contact + '料接触 · 空手启动洗缸消毒 ' + cleanSeconds(b) + ' 秒'
  return '搅拌缸已清洁'
}
function rinse(b, start, automatic) {
  b.dirty = true
  b.until = start + rinseTime
  if (automatic) b.autoCycle = true
}
export function rinseHint(s) {
  return s.blender?.sprayer
    ? '接完自动冲洗 · 不会自动弃掉整缸'
    : '空缸洗净后加装 ¥' + rinsePrice + ' · 接完自动洗缸'
}
// The machine holds the entire recipe in escrow until the stroke ends.
// A single clock partitions the volume without rounding or double-counting.
export const blendSeconds = (c) => (c.ice === 3 ? 4.5 : 3)
export const strokeTime = 0.94
function receiver(s) {
  return s.blender.flow.stand
    ? s.blender.cup
    : allHands(s).find((c) => c?.atBlender)
}
function receiveBlock(c, mix) {
  if (volume(c) !== (c.pearls || 0) * 45) return '用空杯接回'
  if (volume(c) + volume(mix) > 500 + 1e-6)
    return '珍珠占了杯底，装不下，换空杯'
}
function standBlock(b, now) {
  if (b.cup.label?.void) return '废签 · 取下换签'
  if (b.cup.until <= now || b.cup.stale || b.cup.tainted)
    return '底杯到期或不洁 · 取下回收'
  if (b.mix?.until <= now || b.mix?.slushUntil <= now)
    return '缸内料已失效 · 取杯后弃料'
}
export function standHint(s) {
  const b = s.blender
  if (!b?.stand)
    return '空手加装接杯架 ¥' + standPrice + ' · 搅打时挂杯，停机自动接'
  if (!b.cup) return '有料点架连倒带挂 · 铺珠先点机身'
  if (b.flow?.stand) return '自动接料中 · 别抽杯'
  if (b.cup.blended)
    return b.cup.label?.void
      ? '废签 · 取下换签'
      : b.cup.until <= s.time || b.cup.slushUntil <= s.time
        ? '已失效 · 取杯回收'
        : '接好了 · 空手取杯封口'
  return standBlock(b, s.time) ?? '等停机自动接 · 空手可提前取回'
}
function standAction(s, h) {
  const b = s.blender,
    c = s.hands[h]
  if (!b.stand) {
    if (c) return '空手加装接杯架'
    if (b.mix || b.flow || b.dirty || b.until) return '先清空洗净搅拌缸'
    if (s.money < standPrice) return standHint(s)
    buyEquipment(s, '接杯架', standPrice * 100)
    b.stand = true
    return standHint(s)
  }
  if (b.flow) return blenderHint(s)
  if (s.clean.hands[h]) return '先洗手'
  if (b.cup) {
    if (c) return '架上有杯，空手取回'
    s.hands[h] = b.cup
    delete b.cup
    return '取回架上杯'
  }
  if (!b.mix && c?.fruit && !c.blended && !c.tool && !c.lid) {
    if (c.label?.void) return '废签 · 先换签'
    if (recipe(c.label)?.pearls) return '珍珠款先点机身倒料，铺珠再挂杯'
    return pour(s, h, true)
  }
  if (!b.mix) return '先把瓜和茶倒进缸'
  if (!c || c.tool || c.lid) return standHint(s)
  if (c.stale || c.tainted || cupExpired(s, c) || c.label?.void)
    return '换干净杯和有效杯签'
  const block = receiveBlock(c, b.mix)
  if (block) return block
  b.cup = c
  s.hands[h] = null
  if (!b.until && !standBlock(b, s.time))
    b.flow = { start: s.time, out: true, stand: true }
  return standHint(s)
}
export function blenderFlow(s) {
  const b = s.blender
  if (!b?.flow) return
  const { out, start } = b.flow
  const elapsed = s.time - start
  const clamp = (v) => Math.max(0, Math.min(1, v))
  const fraction = clamp((elapsed - 0.26) / 0.46)
  const total = volume(b.mix)
  const inCup = total * (out ? fraction : 1 - fraction)
  const reach = Math.min(
    clamp(elapsed / 0.26),
    clamp((strokeTime - elapsed) / 0.22),
  )
  return {
    out,
    fraction,
    base: out ? (receiver(s)?.pearls || 0) * 45 * 0.0004 : 0,
    inCup,
    inJar: total - inCup,
    reach: reach * reach * (3 - 2 * reach),
  }
}
function begin(s, h, out) {
  s.hands[h].atBlender = true
  s.blender.flow = { start: s.time, out }
}
export function advanceBlender(s) {
  const b = s.blender
  if (b?.flow) {
    const end = b.flow.start + strokeTime
    if (s.time + 1e-8 < end) return
    const c = receiver(s)
    if (c) delete c.atBlender
    if (b.flow.out) {
      if (c) {
        const { pearls, until, trace } = c
        Object.assign(c, b.mix)
        // Jar and receiver have already been counted at their own stations.
        // Preserve both histories without recording another machine touch.
        if (pearls && trace && trace.day === s.day && c.trace !== trace)
          c.trace = {
            day: s.day,
            devices: [
              ...new Set([
                ...trace.devices,
                ...(c.trace?.day === s.day ? c.trace.devices : []),
              ]),
            ],
          }
        if (b.flow.stand) worked(s, c, '接杯架')
        if (pearls) {
          c.pearls = pearls
          if (until != null) c.until = Math.min(until, c.until ?? Infinity)
        }
        delete b.mix
        delete b.source
        b.dirty = true
        if (b.sprayer) rinse(b, end, true)
      }
    } else {
      b.until = end + blendSeconds(b.mix)
      if (c && b.flow.dock && b.stand && !b.cup && !c.label?.void) {
        for (const seat of [s, s.partner]) {
          const h = seat?.hands.indexOf(c) ?? -1
          if (h < 0 || (seat === s ? s.clean.hands : seat.dirty)[h]) continue
          b.cup = c
          seat.hands[h] = null
          break
        }
      }
    }
    delete b.flow
  }
  if (!b?.until || s.time + 1e-8 < b.until) return
  if (b.mix?.ice === 3)
    b.mix.slushUntil =
      b.until + slushLife(b.mix, b.until - blendSeconds(b.mix) - strokeTime)
  const stopped = b.until
  delete b.until
  if (b.sanitizing) {
    s.ledger.jarCycles = (s.ledger.jarCycles ?? 0) + 1
    if (b.contact === '奶')
      s.ledger.dairyCycles = (s.ledger.dairyCycles ?? 0) + 1
    delete b.sanitizing
    delete b.contact
    b.dirty = false
    return
  }
  if (b.mix) {
    Object.assign(b.mix, { hits: 4, shakes: 4, blended: true })
    worked(s, b.mix, '搅拌机')
    b.finished++
    s.ledger.blends = (s.ledger.blends ?? 0) + 1
    if (b.cup && !standBlock(b, stopped)) {
      b.flow = { start: stopped, out: true, stand: true }
      // A long tick can cross motor stop, dispensing and the entire rinse.
      advanceBlender(s)
    }
  } else {
    b.dirty = false
    const key = b.autoCycle ? 'autoRinses' : 'manualRinses'
    s.ledger[key] = (s.ledger[key] ?? 0) + 1
    delete b.autoCycle
  }
}
export function blenderHint(s) {
  const b = s.blender
  if (!b) return '搅拌机 ¥76 · 安装后上架绵瓜鲜奶茶'
  const flow = blenderFlow(s)
  if (flow)
    return (
      (flow.out ? '接杯中' : '倒料中') +
      ' · 缸内 ' +
      Math.round(flow.inJar) +
      ' ml'
    )
  if (b.until)
    return (
      (cleanStage(s) ??
        (b.mix ? '搅打中' : b.autoCycle ? '自动冲洗中' : '冲洗中')) +
      ' · ' +
      Math.ceil(b.until - s.time) +
      ' 秒'
    )
  if (b.mix?.slushUntil)
    return slushLeft(b.mix, s.time)
      ? '冰沙 · 持空杯接回，余 ' + Math.ceil(slushLeft(b.mix, s.time)) + ' 秒'
      : '冰沙已化 · 点下方弃料冲洗'
  if (b.mix) return '空杯或珍珠底杯接回 · 空手点下方弃料冲洗'
  if (b.dirty) return '空手点机身冲洗残料'
  return '瓜一份、茶按签、糖一泵 · 绵瓜加奶，冰沙三份冰不加奶，珍珠铺接料杯'
}
export function blend(s, id, h) {
  const c = s.hands[h],
    b = s.blender
  if (!b) {
    if (id !== '搅拌机' || c) return '空手购入搅拌机'
    if (s.money < blenderPrice) return '搅拌机需要 ¥' + blenderPrice
    buyEquipment(s, '搅拌机', 100 * blenderPrice)
    ;(s.book.off ??= {}).slush = true
    s.book.off.pearlVelvet = true
    s.book.off.pearlSlush = true
    s.blender = {
      finished: 0,
      register: { from: s.day, cost: blenderPrice * 100, sold: 0, sales: 0 },
    }
    return '绵瓜鲜奶茶上架 · 冰沙点上方红牌开卖'
  }
  if (id === '接杯架') return standAction(s, h)
  if (id === '加装洗缸') {
    if (b.sprayer) return rinseHint(s)
    if (c) return '空手加装洗缸喷头'
    if (b.mix || b.flow || b.dirty || b.until) return '先清空洗净搅拌缸'
    if (s.money < rinsePrice) return '自动洗缸需要 ¥' + rinsePrice
    buyEquipment(s, '自动洗缸', 100 * rinsePrice)
    b.sprayer = true
    return rinseHint(s)
  }
  return pour(s, h, false, id)
}
function pour(s, h, dock, id = '搅拌机') {
  const b = s.blender,
    c = s.hands[h]
  if (b.flow || b.until) return blenderHint(s)
  if (b.cup) return '先取下架上的杯子'
  if (id === '冲洗搅拌机' || (!c && b.dirty)) {
    if (c) return '空手冲洗'
    if (!b.mix && !b.dirty) {
      if (!b.contact) return '搅拌缸已干净'
      b.sanitizing = b.dirty = true
      b.until = s.time + cleanSeconds(b)
      return '启动洗缸消毒 · 可离开去收其他工位'
    }
    if (b.mix) {
      recordWaste(s.ledger, b.mix)
      s.ledger.dumpedBlends = (s.ledger.dumpedBlends ?? 0) + 1
      delete b.mix
      delete b.source
    }
    rinse(b, s.time, false)
    return '弃余料 · 冲洗中'
  }
  if (!c || b.dirty) return blenderHint(s)
  if (c.tool || c.lid) return '拿敞口杯操作'
  if (s.clean.hands[h] || c.tainted || c.stale || cupExpired(s, c))
    return '先洗手、换干净杯'
  if (b.mix) {
    const block = receiveBlock(c, b.mix)
    if (block) return block
    begin(s, h, true)
    return '对准出料嘴 · 接稳再封杯'
  }
  if (c.pearls) return '珍珠别进缸 · 倒完瓜再给接料杯铺珍珠'
  if (c.lemon) return '柠檬片别进破壁机，去暴锤台'
  if (!c.milk && c.fruit && c.ice !== 3) return '冰沙要三份冰 · 先贴签，再补冰'
  if (c.blended || !c.fruit || (!c.milk && c.ice !== 3) || !c.ice || !c.tea)
    return blenderHint(s)
  const { label, ...contents } = c
  b.contact = contents.milk || b.contact === '奶' ? '奶' : '果'
  b.mix = contents
  if (label) b.source = { id: label.id, n: label.n }
  else delete b.source
  s.hands[h] = { ...cup(), pouredAt: s.time, ...(label ? { label } : {}) }
  begin(s, h, false)
  if (dock) {
    b.flow.dock = true
    return '倒完顺手挂杯 · 绿灯取走'
  }
  return '倒完自动合盖搅打 · 杯签留在手上'
}

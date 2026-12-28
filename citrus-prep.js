import { takeFruitLot, rushSlices, citrusLife } from './lot-plan.js'
import { recipe } from './drinks.js'
import { worked } from './machine-log.js'
import { finishBasket, singleFruitCents, slicedPackCents } from './citrus-stock.js'
import { fill, binLimit, deposit } from './waste.js'
import { buyEquipment, post } from './day.js'

export const slicePeriod = 0.18
export const sliceX = -1.56
export { citrusLife }
export function staleCitrus(s, b) {
  return b && (b.day !== s.day || s.time >= b.until)
}
function expiredCount(s) {
  const p = s.citrus
  return (
    p.ready.filter((b) => staleCitrus(s, b)).length +
    Number(!!staleCitrus(s, p.fruit))
  )
}
export function citrusOverflow(s) {
  return fill(s.bin) + expiredCount(s) > binLimit
}
export const rinsePoint = [-0.945, 1.81, 0.27]
export function trayCount(s) {
  return (s.citrus?.ready.length || 0) + Number(!!s.citrus?.fruit)
}
export function trayUsed(s) {
  return s.citrus?.last != null || trayCount(s) > 0 || !!s.citrus?.wash
}
export function trayHint(s) {
  if (s.citrus?.wash)
    return '切片器冲洗中 · 还要 ' + Math.ceil(s.citrus.wash) + ' 秒'
  if (s.citrus?.motor) return '先到切片器 Shift 点击停机'
  if (!trayUsed(s)) return '刀盘已洗净'
  if (s.book.accepting || s.book.queue.length)
    return '先停单并交齐订单，再撤柠檬盘'
  const n = trayCount(s)
  if (fill(s.bin) + n > binLimit) return '厨余桶装不下 · 左端先扎袋'
  return n ? '撤盘报废 ' + n + ' 颗柠檬并冲洗' : '启动刀盘冲洗'
}
export function washTray(s, h) {
  if (s.hands[h]) return '空手点撤盘冲洗'
  if (
    !trayUsed(s) ||
    s.citrus.motor ||
    s.citrus.wash ||
    s.book.accepting ||
    s.book.queue.length
  )
    return trayHint(s)
  const n = trayCount(s)
  if (n) {
    if (!deposit(s, 'lemons', n)) return trayHint(s)
    s.ledger.wasteLemon = (s.ledger.wasteLemon || 0) + n
    s.clean.hands[h] = true
  }
  s.citrus = { ready: [], wash: 3 }
  return (n ? '弃柠檬 ' + n + ' 颗 · 记得洗手 · ' : '') + '刀盘开始冲洗'
}
export function citrusHint(s) {
  if (s.citrus?.wash) return trayHint(s)
  const p = s.citrus
  if (staleCitrus(s, p?.ready[0]) || staleCitrus(s, p?.fruit))
    return citrusOverflow(s)
      ? '厨余桶装不下 · 左端先扎袋'
      : '空手点切片器 · 清掉过期柠檬'
  if (p?.motor)
    return '电切还剩 ' + p.motor.left + ' 颗 · ' + (p.fruit?.n ?? 0) + '/7 片'
  if (p?.fruit) return '按住继续切 · ' + p.fruit.n + '/7 片'
  if (p?.ready.length === 3) return '冷盘已满 · 先拿杯夹七片'
  const b = s.citrusStock
  if (b?.place === 'rack')
    return b.dayWashed !== s.day
      ? '取左边的筐，隔夜重洗或退货'
      : '按住切一颗 · 筐剩 ' + b.count + ' 颗'
  return '空手按住切一颗净果 ¥0.80 · 已备 ' + (p?.ready.length || 0) + '/3 份'
}
export function cutCitrus(s, h, repeat) {
  if (s.citrus?.wash) return trayHint(s)
  if (s.citrus?.motor) return citrusHint(s)
  if (s.hands[h]) return '空一只手再压切片器'
  const p = (s.citrus ??= { ready: [] })
  if (staleCitrus(s, p.ready[0]) || staleCitrus(s, p.fruit)) {
    if (repeat) return citrusHint(s)
    // Move the expired batch together, preserving the newer tray portions.
    const n = expiredCount(s)
    if (!deposit(s, 'lemons', n)) return citrusHint(s)
    while (staleCitrus(s, p.ready[0])) {
      p.ready.shift()
    }
    if (staleCitrus(s, p.fruit)) {
      delete p.fruit
    }
    s.ledger.wasteLemon = (s.ledger.wasteLemon || 0) + n
    s.clean.hands[h] = true
    return '清掉过期柠檬 ' + n + ' 颗入厨余桶 · 去洗手'
  }
  if (p.ready.length >= 3) return citrusHint(s)
  if (p.day === s.day && s.time - p.last < slicePeriod - 1e-8)
    return '刀片回弹中'
  if (!p.fruit) {
    if (repeat) return '切完了，松手再切下一颗'
    const b = s.citrusStock
    if (b?.place === 'rack') {
      if (b.dayWashed !== s.day || b.through < s.day) return citrusHint(s)
    } else {
      if (s.money < singleFruitCents / 100) return '净果要 ¥0.80'
      post(s, '净柠檬', -singleFruitCents)
    }
    feedFruit(s, p, s.time)
  }
  return stroke(s, p, s.time)
}
function feedFruit(s, p, at) {
  if (rackReady(s) && --s.citrusStock.count === 0) finishBasket(s)
  p.fruit = { n: 0, day: s.day, until: at + citrusLife }
}
function stroke(s, p, at) {
  p.day = s.day
  p.last = at
  if (++p.fruit.n === 7) {
    p.ready.push(p.fruit)
    delete p.fruit
    return '七片入盘 · 共 ' + p.ready.length + ' 份'
  }
  return citrusHint(s)
}
export function addCitrus(s, c, source) {
  const ready = s.citrus?.ready
  if (staleCitrus(s, ready?.[0])) return citrusHint(s)
  if (!ready?.length) {
    if (source === '只夹自切') return '自切已取完 · 没有扣款'
    const wait = citrusWait(s)
    if (wait && source !== '急拆柠檬') return wait + ' · Shift 点击拆包 ¥1.20'
  }
  const bypass = source === '急拆柠檬' && rushSlices(s, c)
  const b = ready?.length && !bypass ? takeFruitLot(s, c, ready) : undefined
  if (!b) post(s, '柠檬片', -slicedPackCents)
  if (b?.motorCounted) worked(s, c, '电动压头')
  c.lemon = true
  c.until = Math.min(c.until ?? Infinity, b?.until ?? s.time + citrusLife)
  return (
    (b ? '夹了自切七片' : '拆包七片 ¥1.20') +
    (recipe(c.label)?.infusion ? ' · 不加冰，接茶敞口热浸' : ' · 加冰后捶打')
  )
}

// Commit to the source the player saw. An empty tray on the server must
// never turn a grab for the last portion into a purchase.
export function citrusIntent(s, rush, h) {
  if (rush && rushSlices(s, s.hands[h])) return '急拆柠檬'
  if (s.citrus?.ready.length) return '只夹自切'
  return rush ? '急拆柠檬' : '柠檬片'
}

export function citrusWait(s) {
  const p = s.citrus
  if (p?.fruit && !staleCitrus(s, p.fruit))
    return (
      (p.motor
        ? '电切中'
        : s.prepper?.task === '切柠檬'
          ? '小禾正切'
          : '左侧续切') +
      ' ' +
      p.fruit.n +
      '/7'
    )
  const b = s.citrusStock
  if (!b || b.through < s.day) return ''
  if (b.place === 'dock')
    return b.day === s.day && b.at > s.time
      ? '整果还有 ' + Math.ceil(b.at - s.time) + ' 秒到'
      : '整果在后门待收'
  if (b.place === 'sink') return '整果在洗瓜池'
  if (b.place === 'hand') return '果筐还在手上'
  return b.dayWashed === s.day ? '左侧有净果可切' : '隔夜果先重洗'
}

export const motorPrice = 24
export function motorIntent(s, h) {
  if (!s.sliceMotor) return '装电切'
  if (s.citrus?.motor) return '停电切'
  return h ? '电切满盘' : '电切一颗'
}
export function motorHint(s) {
  if (!s.sliceMotor) return 'Shift 左键装电切 ¥' + motorPrice
  if (s.citrus?.motor) return 'Shift 点击停机'
  return 'Shift 左键切一颗 · 右键备满盘'
}
export function rackReady(s) {
  const b = s.citrusStock
  return b?.place === 'rack' && b.dayWashed === s.day && b.through >= s.day
    ? b.count
    : 0
}
export function motorAction(s, h, id) {
  if (s.hands[h]) return '空手操作压头'
  const p = s.citrus
  if (id === '装电切') {
    if (s.sliceMotor) return '已装电动压头'
    if (h) return motorHint(s)
    if (p?.wash || p?.fruit) return '先完成切片和冲洗'
    if (s.money < motorPrice) return '电动压头要 ¥' + motorPrice
    buyEquipment(s, '电动压头', motorPrice * 100)
    s.sliceMotor = true
    return '电动压头就位 · ' + motorHint(s)
  }
  if (!s.sliceMotor) return motorHint(s)
  if (id === '停电切') {
    if (!p?.motor) return '压头已停'
    delete p.motor
    return '停机 · 可接手继续切'
  }
  if (
    p?.motor ||
    p?.wash ||
    staleCitrus(s, p?.ready[0]) ||
    staleCitrus(s, p?.fruit) ||
    p?.ready.length >= 3
  )
    return citrusHint(s)
  // Take a fixed number of portions. Emptying the tray mid-run
  // must not turn one press into an unlimited production order.
  const left = Math.min(
    id === '电切一颗' ? 1 : 3 - (p?.ready.length ?? 0),
    rackReady(s) + Number(!!p?.fruit),
  )
  if (!left) return '电切只用架上净果 · 不代买'
  const tray = (s.citrus ??= { ready: [] })
  tray.motor = {
    left,
    next: Math.max(s.time, tray.day === s.day ? tray.last + slicePeriod : 0),
  }
  advanceMotor(s)
  return tray.motor ? '压头启动 · 现在可以腾手了' : '七片入盘'
}
export function advanceMotor(s) {
  const p = s.citrus
  while (p?.motor && p.motor.next <= s.time + 1e-8) {
    const at = p.motor.next
    const expired = (b) => b && (b.day !== s.day || b.until <= at)
    if (
      expired(p.ready[0]) ||
      expired(p.fruit) ||
      p.ready.length >= 3 ||
      (!p.fruit && !rackReady(s))
    ) {
      delete p.motor
      return
    }
    if (!p.fruit) feedFruit(s, p, at)
    stroke(s, p, at)
    if (!p.fruit) {
      // Machine usage is per cup. Only trace portions completed with
      // a reader installed, then count them when actually transferred.
      if (s.ledger.machineLog) p.ready.at(-1).motorCounted = true
      s.ledger.motorLoads = (s.ledger.motorLoads ?? 0) + 1
      if (--p.motor.left === 0) {
        delete p.motor
        return
      }
    }
    p.motor.next = at + slicePeriod
  }
}

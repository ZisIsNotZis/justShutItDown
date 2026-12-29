import { buyEquipment } from './day.js'
import { recipe, volume, iceNeeded, itemFor, errorFor } from './drinks.js'
import { cupExpired } from './freshness.js'

// Training transfers between teas with the same measured cold milk dose.
// Foam, blended drinks, layers and hot cups need different handling.
export function scaleMilk(line) {
  const r = recipe(line)
  return r?.milk === 130 && !r.layered && !r.hot && !r.blended && !r.foam
}
function milkLesson(s, h) {
  const c = s.hands[h]
  if (!s.staff?.active) return '先请阿满上班，拿样杯给他看'
  if (s.clean.hands[h] || c.tainted || c.stale || cupExpired(s, c))
    return '手和样杯都得干净，过期杯不能教'
  const label = c.label
  const order =
    label && !label.void && s.book.queue.find((o) => o.id === label.id)
  const line = order && itemFor(order, label.n)
  if (!line || line.done || line.drink !== label.drink || !scaleMilk(line))
    return '拿在售的冷鲜奶茶来教，雪线、打浆和奶盖另做'
  if (!c.lid) return '先封好样杯，摇匀再来称'
  const issue = errorFor(c, line, s.time) || errorFor(c, label, s.time)
  if (issue || volume(c) > 500)
    return '阿满：这杯不能照着学。' + (issue || '杯满了')
  if (!s.milkLesson) {
    s.milkLesson = { day: s.day, id: order.id, cup: label.n }
    s.ledger.milkLesson = true
  }
  return '阿满：一份鲜奶 130 毫升。轻了我先对签。派我装袋、加奶糖和复秤就能补。'
}

export const bagScalePrice = 24
export function scaleInfo(s) {
  return s.bagScale
    ? (!s.staff
        ? '抽杯看减重 · 提袋保留橙灯'
        : s.milkLesson
          ? s.staff?.dairy
            ? '阿满已学查漏奶'
            : '派阿满加奶糖才查漏奶'
          : '拿封好摇匀的冷鲜奶茶点秤教阿满查漏奶') +
        (s.syrup?.reader ? ' · 联读糖线' : '') + ' · Tab 找已称杯' +
        (s.staff?.bagging
          ? ' · 右键' +
            (s.staff.fixIce ? '取消' : '派阿满') +
            (s.staff.portionDuty ? '查漏冰和珍珠' : '补漏冰') +
            (s.milkLesson && s.staff.dairy ? '、漏奶' : '')
          : ' · 开店员装袋后右键派工')
    : '甲乙位复秤 ¥' + bagScalePrice + ' · 逐杯读签称重，超差暂缓取件'
}
export function buyBagScale(s, h) {
  if (s.bagScale) {
    if (s.hands[h] && !s.hands[h].tool) return milkLesson(s, h)
    if (h !== 1 || !s.staff?.bagging) return scaleInfo(s)
    if (s.hands[h] || s.clean.hands[h]) return '洗净空手再派工'
    s.staff.fixIce = !s.staff.fixIce
    return s.staff.fixIce
      ? s.milkLesson && s.staff.dairy
        ? '阿满：复秤我看着，少一份鲜奶我会去补。开着补珠也查珍珠。能一起补的只揭一次盖。'
        : '阿满：橙灯漏冰我来补。教过的珍珠，开了补珠我也管。'
      : '阿满：这杯做完，橙灯归你。'
  }
  if (s.hands[h] || s.clean.hands[h]) return '洗净空手安装复秤'
  if (s.money < bagScalePrice)
    return '复秤还差 ¥' + (bagScalePrice - s.money).toFixed(2)
  buyEquipment(s, '核袋秤', 100 * bagScalePrice)
  s.bagScale = true
  return '复秤已装 · 已进袋的杯子单抽看减重'
}

// The load cell tares the bag and standard cup. The simulation treats each
// ml of displacement as one gram, including the water equivalent of ice.
// Only the change in load and the printed recipe are known to the reader.
export function bagLoad(bag) {
  return bag.cups.reduce((sum, c) => sum + volume(c), 0)
}
function compare(label, delta) {
  const r = recipe(label)
  const target = volume({ ...r, ice: iceNeeded(label), sugar: label.sugar })
  const grams = Math.round(delta)
  return {
    n: label.n,
    grams,
    target,
    held: Math.abs(grams - target) > r.tolerance,
  }
}
export function weighRemoved(s, bag, label, before) {
  const reading = compare(label, before - bagLoad(bag))
  bag.removed = { ...reading, at: s.time }
  const log = (s.ledger.pullChecks ??= { count: 0, off: 0 })
  log.count++
  if (reading.held) log.off++
  return removalText(reading)
}
function removalText(r) {
  return '抽' + (r.held ? weightText(r) : r.n + '号 ' + r.grams + 'g')
}
export function removalDisplay(s, bag) {
  const last = bag?.removed
  if (last && last.at <= s.time && s.time - last.at < 4)
    return removalText(last)
}
export function weighAdded(s, bag, cup, before) {
  const { label } = cup
  const reading = compare(label, bagLoad(bag) - before)
  // Sample marks on insertion only. A later retrofit cannot see inside the bag.
  const pumps = (cup.sugar || 0) - (label.sugar || 0)
  if (s.syrup?.reader && pumps) {
    reading.sugarDelta = pumps
    reading.held = true
    s.ledger.sugarHolds = (s.ledger.sugarHolds || 0) + 1
  }
  delete bag.removed
  ;(bag.readings ??= []).push(reading)
  const day = (s.ledger.weighing ??= { count: 0, held: 0 })
  day.count++
  if (reading.held) day.held++
  return reading
}
export function weightHold(bag) {
  return bag?.readings?.find((r) => r.held)
}
export function weightText(r) {
  if (r.sugarDelta)
    return r.n + '号 ' + (r.sugarDelta < 0 ? '少糖' : '多糖') + Math.abs(r.sugarDelta) + '泵'
  const diff = r.grams - r.target
  return r.n + '号 ' + (diff < 0 ? '轻' : '重') + Math.abs(diff) + 'g'
}
export function weightHint(r, picked) {
  return (
    (r.sugarDelta ? '糖线不符 · ' : '复秤超差 · ') +
    weightText(r) +
    '（' +
    r.grams +
    '/' +
    r.target +
    'g）' +
    (picked === r.n ? '' : picked == null
      ? ' · 腾手后对准取餐牌抽橙盖'
      : ' · 改瞄取餐牌选橙盖')
  )
}

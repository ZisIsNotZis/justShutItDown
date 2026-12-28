import { pearlGap } from './staff-dry.js'
import { caseBalance } from './case-budget.js'
import { queuePrep } from './prep-screen.js'
import { refillAdvice } from './boiler.js'
import {
  itemFor,
  traySize,
  recipe,
  transferBlock,
  pearlDeadline,
} from './drinks.js'
import {
  dryLead,
  dryMoving,
  boxCount,
  shelfLimit,
  scoopsPerBag,
  dryShortage,
  dryCredit,
  boxPrice,
} from './pearl-stock.js'

// Order sealed stock while earlier drinks are being made. Starting a
// perishable batch remains a separate decision, even with the screen on.
export function dryPlan(s) {
  if (
    s.phase !== 'service' ||
    !queuePrep(s) ||
    s.partner ||
    s.open ||
    s.hands.some(Boolean) ||
    s.clean.hands.some(Boolean) ||
    s.dry.count + boxCount > shelfLimit ||
    s.dry.eta !== null ||
    dryMoving(s) ||
    (s.prepper?.active && s.prepper.dryDuty) ||
    caseBalance(s) < boxPrice * 100
  )
    return
  const orders = s.book.queue.filter((o) => o.due > s.time + dryLead)
  const gap = pearlGap(s, s.dry.count * scoopsPerBag, orders)
  if (gap > 0)
    return [
      '订干珠',
      '合算还差 ' +
        gap +
        ' 勺 · 左键订干珠 ¥' +
        boxPrice +
        '，送货时继续做杯 · J 暂缓',
    ]
}

// The screen can count printed labels and cups in front of the worker.
// Never reserve a pot or spend money just because a suggestion appeared.
export function pearlPlan(s) {
  if (
    s.phase !== 'service' ||
    !s.stirrer ||
    !queuePrep(s) ||
    s.partner ||
    s.open ||
    s.brew ||
    s.clean.hands.some(Boolean)
  )
    return
  const { pot, tray } = s.kitchen
  if (tray?.landing) return [null, '等分装勺落稳']
  if (s.hands.some(Boolean) || !['empty', 'dirty', 'ready'].includes(pot.stage))
    return
  const orders = s.book.queue
    .filter((o) => o.left && o.due > s.time)
    .sort((a, b) => a.due - b.due)
  if (!orders.length) return
  const near = new Set()
  let ahead = 0
  for (const o of orders) {
    if (ahead > 3) break
    if ((o.pickupAt ?? o.riderAt ?? 0) - s.time < 200) near.add(o.id)
    ahead += o.left
  }
  let need = 0
  function count(label, added = 0) {
    if (!label?.void && near.has(label?.id))
      need += Math.max(0, (recipe(label)?.pearls || 0) - added)
  }
  for (const l of s.printer.roll) count(l)
  for (const c of s.slots)
    if (c && !c.lid && !c.stale && !c.tainted) count(c.label, c.pearls || 0)
  const stored = tray?.stage === 'ready' ? tray.left : 0
  const inPot = pot.stage === 'ready' ? pot.left : 0
  const missing = need - stored - inPot
  if (missing <= 0) return
  const bags = missing <= scoopsPerBag || s.dry.count === 1 ? 1 : 2
  if (s.dry.count < bags) {
    if (s.dry.eta === 0)
      return ['收干珠', '左键搬干珠，接下来还差 ' + missing + ' 勺']
    return
  }
  if (
    inPot &&
    inPot <= 2 &&
    tray?.stage === 'dirty' &&
    !tray.left &&
    pearlDeadline(pot) - s.time >= 25
  )
    return ['洗珍珠盒', '左键洗空盒，下一锅别混进上一锅']
  if (inPot) {
    if (inPot > 2 || pearlDeadline(pot) - s.time < 25 || transferBlock(s))
      return
    return ['珍珠盒', '左键分装锅底 ' + inPot + ' 勺，腾锅续煮']
  }
  if (pot.stage === 'dirty')
    return ['清锅', '左键洗空锅，准备再煮 ' + missing + ' 勺']
  if (!s.boiler.on || s.boiler.litres < bags || dryShortage(s, bags)) return
  if (!!s.halfPot !== (bags === 1))
    return [
      '珍珠份量',
      '左键切到' +
        (bags === 1 ? '半锅' : '整锅') +
        '，接下来差 ' +
        missing +
        ' 勺',
    ]
  return [
    '珍珠锅',
    '左键提前开' +
      (bags === 1 ? '半锅' : '整锅') +
      '珍珠，' +
      (s.pearlLift ? '两声出锅' : '三声提篮'),
  ]
}

// A timed pickup can need more than the six scoops in a full pot.
// Count only missing portions. A cup keeps its number when it moves into
// the blender stand, a hand or a bag, including the other player's hand.
export function pearlBatch(s, o) {
  if (
    !o ||
    o.pickupAt == null ||
    o.pickupAt > s.time + 200 ||
    o.items ||
    o.qty > 4 ||
    o.qty < 2 ||
    !recipe(o)?.blended ||
    !recipe(o).pearls ||
    s.open ||
    s.blender?.flow
  )
    return
  const { pot, tray } = s.kitchen
  const hands = [
    ...s.hands,
    ...(s.partner?.hands ?? []),
    ...(s.staff?.hands ?? []),
  ]
  if (hands.some((c) => c?.tool === '端珠盒')) return
  if (tray?.landing) return [null, '等珍珠落进盒里再舀']
  const h = s.hands.findIndex((c, i) => !c && !s.clean.hands[i])
  if (h < 0) return
  const key = h ? '右键' : '左键'
  const need = new Map()
  for (let i = 1; i <= o.qty; i++) {
    const line = itemFor(o, i)
    if (line && !line.done) need.set(i, recipe(line).pearls)
  }
  for (const obj of [
    ...s.slots,
    ...hands,
    ...Object.values(s.bays),
    s.blender?.cup,
  ]) {
    if (!obj) continue
    for (const c of obj.cups ?? [obj]) {
      const l = c.label
      if (
        l?.id !== o.id ||
        l.void ||
        !need.has(l.n) ||
        c.stale ||
        c.tainted ||
        c.until <= s.time
      )
        continue
      need.set(
        l.n,
        Math.min(
          need.get(l.n),
          Math.max(0, recipe(o).pearls - (c.pearls || 0)),
        ),
      )
    }
  }
  const required = [...need.values()].reduce((a, b) => a + b, 0)
  const stored = tray?.stage === 'ready' ? tray.left : 0
  const missing = required - stored
  if (missing <= 0) return
  const step = (id, msg) => [id, key + msg]
  const raw =
    missing -
    (['ready', 'boiling', 'rest', 'drain', 'straining', 'coating'].includes(
      pot.stage,
    )
      ? pot.left
      : 0)
  if (
    raw > s.dry.count * scoopsPerBag &&
    !hands.some((c) => c?.tool === '干珠盒') &&
    s.prepper?.hands[0]?.tool !== '干珠盒' &&
    !['boiling', 'drain', 'coating'].includes(pot.stage)
  ) {
    if (s.dry.eta === 0)
      return step('收干珠', '搬到货干珠，续锅还缺 ' + raw + ' 勺')
    if (s.dry.eta === null && (s.money >= boxPrice || dryCredit(s)))
      return step(
        dryCredit(s) ? '赊干珠' : '订干珠',
        '先补干珠，送货时继续备杯',
      )
  }
  if (pot.stage === 'ready') {
    if (
      recipe(o).pearls === 2 &&
      !stored &&
      pot.left === 3 &&
      [...need.values()].includes(1)
    )
      return
    if (
      pot.left >= missing ||
      pot.left + stored > traySize ||
      !s.dry.count ||
      pearlDeadline(pot) <= s.time + 25
    )
      return
    if (tray?.stage === 'dirty' && !tray.left)
      return step('洗珍珠盒', '洗空盒，给锅底腾地方')
    if (!transferBlock(s))
      return step('珍珠盒', '分装余下 ' + pot.left + ' 勺，腾锅续煮')
    return
  }
  if (pot.stage === 'dirty')
    return step('清锅', '清空锅，还差 ' + missing + ' 勺')
  if (pot.stage === 'empty') {
    const half =
      missing <= scoopsPerBag || missing > 2 * scoopsPerBag || s.dry.count === 1
    if (
      !s.dry.count ||
      (missing > 3 && missing <= 6 && s.dry.count === 1 && s.dry.eta != null)
    )
      return
    if (!!s.halfPot !== half)
      return step(
        '珍珠份量',
        '切到' + (half ? '半锅' : '整锅') + '，还差 ' + missing + ' 勺',
      )
    if (!s.boiler.on) return step('烧水机', '先烧水，给珍珠续锅')
    if (s.boiler.litres < (half ? 1 : 2))
      return s.boiler.hold
        ? step('补水开关', refillAdvice(s, half ? 1 : 2, '恢复补水煮珍珠'))
        : undefined
    return step(
      '珍珠锅',
      (half ? '开半锅' : '开整锅') + '，还差 ' + missing + ' 勺',
    )
  }
  if (pot.stage === 'boiling' && !s.stirrer && pot.stirs < 3)
    return step('珍珠锅', '按住搅开珍珠，还差 ' + (3 - pot.stirs) + ' 下')
  if (pot.stage === 'drain') return step('珍珠锅', '提篮沥水，接着备茶底')
  if (pot.stage === 'coating' && !s.stirrer)
    return step('珍珠锅', '按住拌糖，还差 ' + (2 - pot.folds) + ' 下')
}

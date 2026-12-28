import { blackStage } from './black-pot-state.js'
import { boilSeconds, pearlDeadline, recipe, restTime } from './drinks.js'
import { nextLabel } from './labels.js'
import { dryShortage } from './pearl-stock.js'
import {
  exposureLeft,
  milkLead,
  milkPrice,
  milkPurchase,
  receiveAhead,
  shelfSize,
  smallMilkPrice,
} from './milk-stock.js'
import { tipMissing } from './sugar-tip.js'
import { syrupExpired } from './syrup.js'
import { checkSeconds } from './pickup.js'

// A printed reservation and the prep screen expose the shortfall.
// These suggestions do not reserve supplies or perform actions.
function milkTrip(s, order, current, helper) {
  if (
    helper?.milkDuty ||
    helper?.milkOrders ||
    !recipe(current.label).milk ||
    order.due <= s.time + milkLead
  )
    return
  const { dock, shelf, eta } = s.dairy
  if (shelf.length >= shelfSize || eta !== null) return
  if (dock.length) {
    if (
      dock.every((c) => c.through >= s.day && exposureLeft(c) > 0) &&
      receiveAhead(s, [order])
    )
      return ['收奶', '收奶入柜，先别开盒']
    return
  }
  const purchase = milkPurchase(s)
  if (purchase === '订小奶') return [purchase, '订两小盒奶 ¥' + smallMilkPrice]
  if (purchase === '订奶') return [purchase, '订两大盒奶 ¥' + milkPrice]
}

// Leave a hand and a litre for the red pot. Only look one printed cup ahead.
function startPearls(s, order, current, steep) {
  const litres = s.halfPot ? 1 : 2
  if (
    s.kitchen.pot.stage !== 'empty' ||
    s.kitchen.tray?.stage === 'ready' ||
    order.due <= s.time + boilSeconds + restTime ||
    order.pickupAt + checkSeconds >=
      pearlDeadline({ end: s.time + boilSeconds }) ||
    !s.boiler.on ||
    s.boiler.litres < litres + (steep ? 0 : 1) ||
    dryShortage(s, litres)
  )
    return
  const label =
    recipe(current.label).pearls > (current.pearls || 0)
      ? current.label
      : nextLabel(s)
  if (label?.id === order.id && !label.void && recipe(label)?.pearls)
    return ['珍珠锅', '开锅煮珍珠']
}

export function redInterval(s, order, current, free, earlyMilk, earlyPearls) {
  if (
    !s.prepPage ||
    s.partner ||
    free < 0 ||
    s.clean.hands.some(Boolean) ||
    !current?.label ||
    current.label.id !== order.id ||
    current.label.void ||
    current.lid ||
    current.dose ||
    order.pickupAt == null ||
    s.open ||
    s.jug?.running ||
    s.brew ||
    s.reserve?.brew
  )
    return
  const stage = blackStage(s)
  const steep = stage === '浸泡中'
  const remaining = steep
    ? s.blackPot.ready - s.time
    : stage === '空壶'
      ? s.redStock.eta
      : 0
  if (!(remaining > 0)) return
  const helper = s.prepper?.active && s.prepper
  const key = free ? '右键' : '左键'
  const p = s.kitchen.pot
  // After starting a pot, finish stirring even if J was pressed meanwhile.
  if (!helper?.potDuty && p.stage === 'boiling' && !s.stirrer && p.stirs < 3)
    return ['珍珠锅', key + '按住搅开珍珠，还差 ' + (3 - p.stirs) + ' 下']
  // Leave the last part of the steep free to get back to the basket.
  if (remaining < (steep ? 7 : 5)) return
  const during = steep ? '趁红茶浸泡' : '趁红茶包在路上'
  if (earlyPearls && !helper?.potDuty && !s.stirrer && p.stage === 'coating')
    return ['珍珠锅', key + '按住拌糖，还差 ' + (2 - p.folds) + ' 下']
  if (earlyPearls && !helper?.potDuty && p.stage === 'drain')
    return ['珍珠锅', key + during + '提珍珠篮沥水']
  const work =
    (earlyMilk && milkTrip(s, order, current, helper)) ||
    (earlyPearls && !helper?.potDuty && startPearls(s, order, current, steep))
  if (work) return [work[0], key + during + work[1] + ' · J 暂缓']
  // A sealed bottle can be fitted without starting its open life.
  if (
    earlyMilk &&
    !steep &&
    !s.staff?.active &&
    !helper &&
    !tipMissing(s) &&
    current.label.sugar > (current.sugar || 0) &&
    s.syrup.full &&
    (!s.syrup.left || syrupExpired(s))
  )
    return [
      '糖瓶架',
      key + during + (s.syrup.left ? '换过期糖瓶' : '取整瓶换糖') + ' · J 暂缓',
    ]
}

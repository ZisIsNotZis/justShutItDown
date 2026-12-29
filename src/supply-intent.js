import { canBorrow, milkCredit } from './milk-stock.js'
import { milkSlots } from './milk-lots.js'
import {
  arrived,
  dockBasket,
  basketPrice,
  canOrderBasket,
} from './citrus-stock.js'
import { throughDay } from './melon-lots.js'
import { emptyBasketStatus, melonCredit } from './supply.js'

const fruit = new Set([
  '收货',
  '取瓜',
  '存瓜',
  '取小瓜',
  '入筐',
  '洗瓜',
  '柠檬架',
  '收柠檬',
])
const dairy = new Set(['奶架', '收奶', ...milkSlots])
const delivery = new Set(['收干珠', '干珠架', '收茶', '收杯', '收袋'])

// Compare what the next click would move, not a continuously ticking timer.
// Two operators may take equivalent units from the same shipment.
function lot(c) {
  if (!c) return ''
  return [
    c.tool || '货',
    c.through,
    c.count,
    c.litres,
    c.dayWashed,
    !!c.mini,
    !!c.due,
    !!c.small,
    !!c.consigned,
    !!c.clip,
  ].join(':')
}
function stage(eta) {
  return eta == null ? 'empty' : eta > 0 ? 'road' : 'dock'
}
function produce(s, id) {
  const b = s.supply
  if (id === '洗瓜') {
    const citrus = s.citrusStock
    return [lot(s.prep.sink), citrus?.place === 'sink' && lot(citrus)]
  }
  if (id === '收柠檬' || id === '柠檬架') {
    const front = s.citrusStock
    const dock = dockBasket(s)
    if (id === '柠檬架') return [front?.place, lot(front)]
    return [
      front?.place,
      lot(front),
      lot(dock),
      dock && arrived(s, dock),
      canOrderBasket(s),
    ]
  }
  if (id === '取小瓜') return [stage(b.mini?.eta), lot(b.mini)]
  if (id === '收货') return [stage(b.eta), b.dockThrough]
  const key = id === '存瓜' ? 'spare' : 'stock'
  if (b[key]) {
    const lots = b[key + 'Lots']
    const first =
      lots?.length === b[key]
        ? lots[0]
        : {
            through: throughDay(s),
            due: key === 'stock' && b.consigned >= b.stock,
          }
    return [lot(first)]
  }
  if (key === 'spare') return []
  return [!emptyBasketStatus(s)]
}
function milk(s, id) {
  const m = s.dairy
  if (id === '收奶') return [lot(m.dock[0]), m.dock[0]?.exposed]
  if (id === '奶架')
    return [canBorrow(s), m.shelf.filter((c) => c.through < s.day).map(lot)]
  const c = m.shelf[milkSlots.indexOf(id)]
  return [lot(c), c?.exposed]
}
export function supplyIntent(s, id, h, beforePickup = false) {
  if (h !== 0 && h !== 1) return
  let state
  if (fruit.has(id)) state = produce(s, id)
  else if (dairy.has(id)) state = milk(s, id)
  else if (delivery.has(id)) {
    const dock = {
      收干珠: s.dry,
      干珠架: s.dry,
      收茶: s.leaves,
      收杯: s.cupDock,
      收袋: s.bagDock,
    }[id]
    state = [stage(dock?.eta), dock?.dockBags, dock?.dock]
  } else return
  const other =
    id === '收货' ||
    id === '入筐' ||
    (id === '取瓜' && s.hands[0]?.tool === '瓜箱')
  return [s.day, beforePickup ? '' : lot(s.hands[h]), other && lot(s.hands[1 - h]), ...state].join(
    '/',
  )
}

export function changedSupply(s, id, h) {
  if (!s.hands[h]) {
    if (id === '收柠檬' && canOrderBasket(s))
      return '后门货变了 · 没有再订 ¥' + basketPrice + ' 的柠檬'
    if (id === '奶架' && canBorrow(s))
      return '奶架已空 · 没有赊购 ¥' + milkCredit + ' 的奶'
    if (id === '取瓜' && !s.supply.stock && !emptyBasketStatus(s))
      return '前筐已空 · 没有赊购 ¥' + melonCredit + ' 的瓜'
  }
  return '货物或手里有变化，重新确认收发货'
}

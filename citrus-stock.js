import { recipe } from './drinks.js'
import { receiveCost } from './day.js'
import { allHands } from './hands.js'

export const dockPoint = [-3.82, 2.23, 3.015]
export const binPoint = [-1.91, 1.65, 0.27]
export const fruitSink = [-3.53, 1.044, 0.32]
export const boxCount = 4
export const singleFruitCents = 80
export const slicedPackCents = 120
export const basketPrice = 2
export const deliveryTime = 24
export const rinseTime = 2.4
export const isBasket = (c) => c?.tool === '柠檬筐'
export function citrusListed(s) {
  return (
    s.book.off?.blackLemon === false ||
    s.book.off?.hotBlackLemon === false ||
    s.book.off?.lemon === false ||
    s.book.off?.melonLemon === false ||
    s.book.off?.warmLemon === false
  )
}
export function basketVisible(s) {
  return !!(
    s.citrusStock ||
    citrusListed(s) ||
    s.citrus?.fruit ||
    s.citrus?.ready.length ||
    allHands(s).some(isBasket) ||
    s.book.queue.some((o) =>
      o.items
        ? o.items.some((line) => !line.done && recipe(line)?.lemon)
        : recipe(o)?.lemon,
    )
  )
}
export function arrived(s, b) {
  return s.day > b.day || s.time >= b.at
}
export function rinsing(s, b) {
  return b?.place === 'sink' && b.dayWashed === s.day && s.time < b.end
}
export function basketLabel(s, b) {
  const date =
    b.through < s.day
      ? '过期'
      : b.through === s.day
        ? '今到期'
        : '至第' + b.through + '天'
  return (
    (b.dayWashed === s.day ? '净果' : '待洗') + ' ' + b.count + ' 颗 · ' + date
  )
}
// The working basket can move between hands, rack and sink. Only the
// rear shelf can hold an extra delivery, including a consignment in transit.
export function dockBasket(s) {
  return s.citrusStock?.place === 'dock' ? s.citrusStock : s.citrusReserve
}
export function finishBasket(s) {
  if (s.citrusReserve) s.citrusStock = s.citrusReserve
  else delete s.citrusStock
  delete s.citrusReserve
}
// Both positions can expire overnight. Clearing the rack first promotes
// the reserve to the dock, without buying another basket.
export function expiredBasket(s) {
  const front = s.citrusStock
  if (front?.place === 'rack' && front.through < s.day) return '柠檬架'
  const dock = dockBasket(s)
  if (dock && dock.through < s.day && arrived(s, dock)) return '收柠檬'
}
export function stockHint(s, id) {
  const b = s.citrusStock
  if (id === '收柠檬') {
    if (s.citrusReserve) {
      const r = s.citrusReserve
      if (!arrived(s, r)) return '补筐还要 ' + Math.ceil(r.at - s.time) + ' 秒'
      if (r.through < s.day) return '空手退后门过期筐'
      return '补筐已到 · 先用完或退掉前筐'
    }
    if (b?.place === 'rack' && b.through >= s.day)
      return '前筐剩 ' + b.count + ' 颗 · 再订四颗 ¥2 · 24 秒到货'
    if (!b) return '点一次订四颗 ¥2 · 24 秒后原处提筐'
    if (b.place !== 'dock')
      return b.place === 'rack'
        ? '先退前台过期筐'
        : b.place === 'sink'
          ? '柠檬还在洗瓜池'
          : '柠檬筐已提走'
    if (!arrived(s, b)) return '还要 ' + Math.ceil(b.at - s.time) + ' 秒送到'
    return b.through < s.day
      ? '空手退过期筐'
      : '提筐去洗瓜池 · ' + basketLabel(s, b)
  }
  if (id === '柠檬架' && s.citrus?.motor) return '压头运转中 · 先停机再取筐'
  if (id === '柠檬架')
    return b?.place === 'rack'
      ? '取下 · ' + basketLabel(s, b)
      : '洗好的筐放这里 · 后门上层订货'
  if (id === '洗瓜' && b?.place === 'sink')
    return rinsing(s, b) ? '整筐冲洗中，绿灯再取' : '取柠檬筐，装到切片器左边'
  return null
}
export function canOrderBasket(s) {
  const b = s.citrusStock
  return !s.citrusReserve && (!b || (b.place === 'rack' && b.through >= s.day)) && basketVisible(s)
}
export function citrusAction(s, h, id) {
  const held = s.hands[h],
    b = s.citrusStock
  if (s.citrus?.motor && (id === '柠檬架' || id === '切柠檬'))
    return '压头运转中 · 先停机再取筐'
  if (s.clean.hands[h]) return '先去洗手'
  if (id === '洗瓜' && b?.place === 'sink' && held)
    return '池里有柠檬筐 · 空手取出再洗瓜'
  if (held && !isBasket(held)) return '这只手先腾出来'
  if (held) {
    if (id === '收柠檬') {
      if (held.through < s.day) {
        s.ledger.wasteLemon = (s.ledger.wasteLemon || 0) + held.count
        finishBasket(s)
        s.clean.hands[h] = true
        s.hands[h] = null
        return '退过期筐 · 去洗手'
      }
      if (s.citrusReserve) return '后门留给补筐 · 放回前架'
      delete held.dayWashed
      s.citrusStock = { ...held, place: 'dock', at: s.time, day: s.day }
    } else if (held.through < s.day) return '到后门退过期筐'
    else if (id === '洗瓜') {
      if (s.prep.sink) return '池里有西瓜，先取出来'
      s.citrusStock = {
        ...held,
        place: 'sink',
        dayWashed: s.day,
        end: s.time + rinseTime,
      }
    } else if (id === '柠檬架' || id === '切柠檬') {
      if (held.dayWashed !== s.day) {
        if (!s.citrusReserve || id !== '柠檬架') return '整筐先到洗瓜池冲洗'
        // An overnight basket came from this rack. It can go back but
        // remains locked out of slicing until washed again.
        s.citrusStock = { ...held, place: 'rack' }
        s.hands[h] = null
        return '原筐放回前架 · 仍要重洗'
      }
      s.citrusStock = { ...held, place: 'rack' }
    } else
      return held.dayWashed === s.day
        ? '点切片器左边的柠檬架'
        : '整筐提去洗瓜池'
    s.hands[h] = null
    return id === '收柠檬'
      ? '已退回后架，使用前重洗'
      : id === '洗瓜'
        ? '整筐开始冲洗 · 绿灯再拿'
        : '装好柠檬筐，按住切片'
  }
  if (id === '收柠檬' && s.citrusReserve) {
    const r = s.citrusReserve
    if (r.through >= s.day || !arrived(s, r)) return stockHint(s, id)
    s.ledger.wasteLemon = (s.ledger.wasteLemon || 0) + r.count
    delete s.citrusReserve
    s.clean.hands[h] = true
    return '退后门过期筐 · 去洗手'
  }
  if (id === '收柠檬' && !basketVisible(s)) return '先上架柠檬茶'
  if (id === '收柠檬' && canOrderBasket(s)) {
    if (s.money < basketPrice) return '四颗一筐要 ¥2'
    receiveCost(s, 'lemon', boxCount, '整筐柠檬', 100 * basketPrice)
    s[b ? 'citrusReserve' : 'citrusStock'] = {
      place: 'dock',
      count: boxCount,
      day: s.day,
      through: s.day + 1,
      at: s.time + deliveryTime,
    }
    return '已订四颗 · 24 秒送到后门'
  }
  if (id === '收柠檬' && b?.place === 'dock' && arrived(s, b)) {
    if (b.through < s.day) {
      s.ledger.wasteLemon = (s.ledger.wasteLemon || 0) + b.count
      delete s.citrusStock
      s.clean.hands[h] = true
      return '退过期筐 · 去洗手'
    }
  } else if (id === '洗瓜' && b?.place === 'sink') {
    if (rinsing(s, b)) return stockHint(s, id)
  } else if (id !== '柠檬架' || b?.place !== 'rack') return stockHint(s, id)
  s.hands[h] = {
    tool: '柠檬筐',
    count: b.count,
    through: b.through,
    dayWashed: b.dayWashed,
  }
  s.citrusStock = { place: 'hand' }
  return basketLabel(s, s.hands[h])
}
// Only collect a paid delivery. An empty dock doubles as the purchase
// button, so never direct the player there to wait for a missing basket.
export function collectBasket(s, h) {
  const b = s.citrusStock
  if (
    !b ||
    h < 0 ||
    s.clean.hands[h] ||
    s.hands[h] ||
    s.open ||
    s.prep.sink ||
    s.citrus?.motor ||
    s.partner ||
    s.prepper?.hands?.some(isBasket)
  )
    return
  const key = h ? '右键' : '左键'
  if (b.place === 'dock' && arrived(s, b))
    return [
      '收柠檬',
      key + (b.through < s.day ? '后门退过期柠檬筐' : '后门提已付的柠檬筐'),
    ]
  if (b.place === 'rack' && (b.dayWashed !== s.day || b.through < s.day))
    return [
      '柠檬架',
      key + (b.through < s.day ? '取过期筐去后门退' : '取隔夜筐，先重洗'),
    ]
  if (rinsing(s, b)) return [null, '等绿灯，柠檬冲洗中']
}
export function basketGuide(s, h) {
  const held = s.hands[h]
  const key = h ? '右键' : '左键'
  if (held.through < s.day) return ['收柠檬', key + '后门退过期筐']
  if (held.dayWashed === s.day) return ['柠檬架', key + '放到切片器左边']
  if (s.prep.sink)
    return s.citrusReserve
      ? ['柠檬架', key + '洗瓜池占用，隔夜筐先放回架上']
      : ['收柠檬', key + '洗瓜池占用，先退筐到后门']
  return ['洗瓜', key + '把整筐放进洗瓜池']
}

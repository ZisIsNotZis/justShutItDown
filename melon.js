import { addPortions, withdrawPortions } from './fruit-receiver.js'
import { loseFruit } from './fruit-loss.js'
import { markOpening } from './opening-notes.js'
import { coldCredit } from './fruit-cooling.js'
import {
  miniHint,
  yieldOf,
  sizeOf,
  boardLeft,
  putWhole,
  takeWhole,
  throughDay,
} from './melon-lots.js'
import { fruitDocked } from './layout.js'
import { buyEquipment } from './day.js'
import { deposit } from './waste.js'
import { allHands } from './hands.js'
import { scoopStage } from './wash-station.js'
import { fruitWindow, scoopExpired, lastCall } from './freshness.js'
import { withdraw } from './supply.js'
// Gameplay timing and portion yield are tuning values, not food safety guidance.
export const washSeconds = 1.6
export const chopInterval = 0.22
export const produceStations = [
  '取小瓜',
  '取瓜',
  '洗瓜',
  '存瓜',
  '切瓜',
  '清果皮',
]
export function newPrep() {
  return {
    catchDates: [],
    sink: null,
    board: null,
    rinds: 0,
    lastCut: -1,
    finished: 0,
    discarded: 0,
  }
}
// During an employee action the worker's hands are already in s.hands.
function fruitHands(s) {
  const hands = allHands(s)
  const result = hands.slice()
  for (const w of [s.staff, s.prepper])
    if (w && w.hands !== s.hands) result.push(...w.hands)
  return result
}
export function storedPortions(s) {
  return (
    s.melon +
    s.prep.catchDates.length +
    fruitHands(s).reduce((n, x) => n + (x?.tool === '瓜盆' ? x.count : 0), 0)
  )
}
export function handleProduce(s, id, h) {
  const p = s.prep,
    item = s.hands[h]
  if (item && item.tool !== '整瓜') return '先腾出这只手'
  if (item?.through < s.day) return '整瓜过期 · 送后场厨余桶'
  switch (id) {
    case '取小瓜': {
      if (item) return '小瓜放前筐或后架'
      const lot = s.supply.mini
      if (!lot) return '先点前瓜筐上方的订小瓜牌'
      if (lot.eta) return miniHint(s)
      s.hands[h] = {
        tool: '整瓜',
        mini: true,
        washed: false,
        through: lot.through,
      }
      delete s.supply.mini
      return lot.through < s.day
        ? '小瓜过期 · 送厨余桶'
        : '小瓜两份 · 放进洗瓜池'
    }
    case '存瓜': {
      const n = s.supply.spare ?? 0
      if (item) {
        if (n >= 2) return '后架已满，送回前筐或留着备料'
        putWhole(s, 'spare', item)
        s.hands[h] = null
        return '整瓜存入后架，取用前重新洗'
      }
      if (!n) return '后架空着 · 可放两颗整瓜'
      if (takeWhole(s, 'spare', h).through < s.day)
        return '整瓜过期 · 送后场厨余桶'
      return '取出存瓜 · 放进洗瓜池'
    }
    case '取瓜':
      if (item) {
        if (s.supply.stock >= 2) return '筐满了 · 后门收货台下可存整瓜'
        putWhole(s, 'stock', item)
        s.hands[h] = null
        return '放回瓜筐，下次取用要重新洗'
      }
      return withdraw(s, h)
    case '洗瓜':
      if (s.citrusStock?.place === 'sink') return '池里有柠檬筐'
      if (item) {
        if (p.sink) return '池里还有一颗'
        if (item.washed) {
          p.sink = {
            ...sizeOf(item),
            remaining: 0,
            through: item.through ?? throughDay(s),
          }
          s.hands[h] = null
          return '净瓜放回池里，空手取回'
        }
        p.sink = {
          ...sizeOf(item),
          remaining: washSeconds,
          through: item.through ?? throughDay(s),
        }
        s.hands[h] = null
        return '开始冲洗，可以先做别的'
      }
      if (!p.sink) return '从左边瓜筐拿一颗'
      if (p.sink.remaining > 0) return '还在冲洗'
      s.hands[h] = {
        tool: '整瓜',
        ...sizeOf(p.sink),
        washed: true,
        through: p.sink.through ?? throughDay(s),
      }
      p.sink = null
      return p.cutter?.on ? '洗好啦，放上切配机' : '洗好啦，按住砧板切瓜'
    case '切瓜':
      if (item) {
        if (!item.washed) return '先洗瓜，再上砧板'
        if (p.board) return '砧板上还有瓜'
        p.board = {
          ...sizeOf(item),
          cuts: 0,
          through: item.through ?? throughDay(s),
        }
        s.hands[h] = null
        if (p.cutter?.on) {
          p.board.next = s.time + cutterCycle
          return '自动切配中 · 可以离手'
        }
        return '按住切瓜 · 松手可中断'
      }
      if (!p.board) return '最左边取瓜，洗好放上来'
      if (p.cutter?.on) return cutterHint(s)
      if (s.time - p.lastCut < chopInterval - 1e-8) return ''
      return cutBlocked(s, s.time) || cut(s, s.time, h)
    case '清果皮':
      if (item) return '先放下整瓜'
      if (!p.rinds) return '皮桶是空的'
      if (!deposit(s, 'peels', p.rinds)) return '厨余桶放不下，先点下方扎袋'
      p.rinds = 0
      delete p.rindAt
      s.clean.hands[h] = true
      return '果皮已清走'
  }
}
export function closingFruit(s) {
  const p = s.prep
  return s.melon + p.catchDates.length + boardLeft(p.board)
}
export function spoilsOvernight(item) {
  return !!(
    item &&
    !item.tool &&
    (item.pouredAt != null ||
      item.fruit ||
      item.lemon ||
      item.tea ||
      item.ice ||
      item.milk ||
      item.pearls ||
      item.sugar)
  )
}
export function closeProduce(s) {
  const p = s.prep
  p.discarded += closingFruit(s)
  p.board = null
  p.catchDates = []
  p.lastCut = -1
  delete p.stroke
  for (const item of [...allHands(s), ...s.slots]) {
    if (spoilsOvernight(item)) item.stale = true
    if (item?.coolAt) delete item.coolAt
  }
}

export const cutterPrice = 48
export const cutterCycle = 0.32
const stops = {
  expired: ['板上瓜到期，点下方弃板瓜', '瓜已到期'],
  peel: ['皮桶满了，点下方清果皮', '皮桶满'],
  missing: ['接瓜盒还没放回来', '缺接瓜盒'],
  full: ['接瓜盒满了 · 拿空瓜盆来换，或端盒补台', '接瓜盒满'],
  stock: ['果料已满，先用掉一些', '果料满'],
}
function stopReason(s, at) {
  const p = s.prep
  if (p.board.until <= at) return stops.expired
  if (p.board.cuts === 1 && p.rinds >= 4) return stops.peel
  if (p.board.cuts >= 2 && !fruitDocked(s)) {
    if (trayOut(s)) return stops.missing
    if (p.catchDates.length >= 5) return stops.full
  }
  if (p.board.cuts >= 2 && storedPortions(s) >= 10) return stops.stock
}
export function cutBlocked(s, at) {
  return stopReason(s, at)?.[0]
}
export function boardReadout(s) {
  const p = s.prep
  if (!p.board) return
  const stop = stopReason(s, s.time)
  if (stop) return { text: stop[1], blocked: true }
  if (!p.cutter?.on) return
  const done = Math.max(0, p.board.cuts - 2)
  const text =
    p.board.cuts < 2
      ? ['剖开中', '去皮中'][p.board.cuts]
      : '已切 ' + done + '/' + yieldOf(p.board)
  return { text, blocked: false }
}
function cut(s, at, hand) {
  const p = s.prep
  const previous = p.stroke?.slot >= 0 ? p.lastCut : null
  p.lastCut = at
  s.clean.board = Math.min(5, s.clean.board + 1)
  p.board.cuts++
  p.stroke = { ...sizeOf(p.board), n: p.board.cuts }
  if (previous != null) p.stroke.previous = previous
  if (hand != null) {
    p.stroke.manual = true
    if (s.staff?.hands !== s.hands && s.prepper?.hands !== s.hands) {
      p.stroke.hand = hand
      p.stroke.seat = 0
    }
  }
  if (p.board.cuts >= 3) p.stroke.until = p.board.until
  if (p.board.cuts === 1) {
    p.board.until = at + fruitWindow
    return '一分为二'
  }
  if (p.board.cuts === 2) {
    if (!p.rinds) p.rindAt = at
    p.rinds++
    return '去皮完成'
  }
  markOpening(s, 'fruit', at)
  p.lastCatch = !fruitDocked(s)
  if (p.lastCatch) {
    p.stroke.slot = p.catchDates.length
    p.catchDates.push(p.board.until)
  } else {
    s.melon++
    const until = p.board.until + coldCredit(s, at, p.board.until)
    addPortions(s, [until])
    p.stroke.slot = s.fruitDates.lastIndexOf(until)
  }
  if (!boardLeft(p.board)) {
    const picked = p.board.mini ? '两份' : '五份'
    p.board = null
    p.finished++
    return p.lastCatch
      ? picked + '切完 · 砧板右侧取盒，点加瓜台补料或直接扫杯'
      : picked + '齐活！'
  }
  return '切好 ' + (p.board.cuts - 2) + ' / ' + yieldOf(p.board) + ' 份'
}
export function cutterHint(s) {
  const p = s.prep
  if (!p.cutter) return '切配机 ¥' + cutterPrice + ' · 放净瓜，大瓜五份小瓜两份'
  if (!p.cutter.on) return '手切中 · 点牌恢复自动'
  if (!p.board) return '自动切配 · 放洗好的瓜，点牌切回手动'
  return (
    cutBlocked(s, s.time) ||
    '自动切配 · 已出 ' +
      Math.max(0, p.board.cuts - 2) +
      '/' +
      yieldOf(p.board) +
      ' 份 · 点牌停机'
  )
}
export function switchCutter(s) {
  const p = s.prep
  if (!p.cutter) {
    if (p.board) return '先腾空砧板'
    if (s.money < cutterPrice) return '切配机需要 ¥' + cutterPrice
    buyEquipment(s, '切配机', 100 * cutterPrice)
    p.cutter = { on: true, finished: 0 }
  } else {
    p.cutter.on = !p.cutter.on
    if (p.board) {
      if (p.cutter.on) p.board.next = s.time + cutterCycle
      else delete p.board.next
    }
  }
  return cutterHint(s)
}
export function advanceCutter(s, dt) {
  const p = s.prep
  if (!p.cutter?.on || !p.board) return
  const b = p.board
  if (cutBlocked(s, s.time - dt)) {
    delete b.next
    return
  }
  b.next ??= s.time - dt + cutterCycle
  while (p.board && b.next <= s.time + 1e-9) {
    if (cutBlocked(s, b.next)) {
      delete b.next
      return
    }
    cut(s, b.next)
    if (!p.board) {
      p.cutter.finished++
      return
    }
    b.next += cutterCycle
    if (cutBlocked(s, p.lastCut)) {
      delete b.next
      return
    }
  }
}

export function trayOut(s) {
  return fruitHands(s).some((c) => c?.catchTray)
}
export function fruitTrayAction(s, id, h) {
  const item = s.hands[h],
    dates = s.prep.catchDates
  if (id === '加瓜') {
    if (!item.count) {
      if (item.catchTray) return '空盒放回砧板右侧'
      if (!s.melon) return '台上没瓜 · 砧板右侧取盒补料'
      if (s.fruitDates[0] <= s.time) return '先空手清过期瓜'
      item.dates = withdrawPortions(s, s.fruitDates, 0, 5)
      item.count = item.dates.length
      s.melon -= item.count
      return '装盆 ' + item.count + ' 份'
    }
    if (item.catchTray && item.dates[0] <= s.time)
      return '接瓜盒有过期瓜，归盒后空手清理'
    addPortions(s, item.dates)
    const n = item.count
    s.melon += n
    item.count = 0
    item.dates = []
    return (
      '补入 ' +
      n +
      ' 份 · ' +
      (item.catchTray ? '空盒放回砧板右侧' : '空盆归架')
    )
  }
  if (item?.catchTray) {
    dates.push(...item.dates)
    s.hands[h] = null
    return '接瓜盒已放稳'
  }
  if (item?.tool === '瓜盆') {
    if (item.count) return '换盆前先用完余瓜或倒回加瓜台'
    if (trayOut(s)) return '接瓜盒已被端走'
    if (dates[0] <= s.time) return '盒内瓜到期 · 空手清理'
    if (!dates.length) return '接瓜盒还是空的'
    // The two identical inserts trade roles. The replacement stays under
    // the chute, so a cutter can resume without waiting for a return trip.
    s.hands[h] = {
      tool: '瓜盆',
      count: dates.length,
      dates,
      exchange: { day: s.day, at: s.time },
    }
    if (s.prep.lastCatch && s.prep.stroke) s.prep.stroke.slot = -1
    s.prep.catchDates = item.dates
    return '换出 ' + dates.length + ' 份 · 空盆已接好，切配可继续'
  }
  if (item) return '空手端接瓜盒'
  if (trayOut(s)) return '接瓜盒已被端走'
  const expired = dates.filter((t) => t <= s.time).length
  if (expired) {
    withdrawPortions(s, dates, 0, expired)
    loseFruit(s.ledger, 'catch', expired)
    s.prep.discarded += expired
    return '撤下到期瓜 ' + expired + ' 份'
  }
  if (!dates.length) return '盒里还没有瓜'
  s.hands[h] = {
    tool: '瓜盆',
    catchTray: true,
    count: dates.length,
    dates: withdrawPortions(s, dates, 0, dates.length),
  }
  return '接瓜盒 · 点加瓜台补料，或按住扫杯'
}

export function fruitHint(s, id) {
  if (id === '取小瓜' && !s.supply.mini) return '订小瓜 · 在对面瓜筐上方'
  if (id === '订小瓜' || id === '取小瓜') return miniHint(s)
  if (id === '接瓜盒') {
    if (trayOut(s))
      return s.hands.some((c) => c?.catchTray)
        ? '用端盒的手放回原位'
        : s.prepper?.hands[0]?.catchTray
          ? '小禾正端着接瓜盒'
          : s.staff?.hands.some((c) => c?.catchTray)
            ? '阿满正端着接瓜盒'
            : '搭档正端着接瓜盒'
    if (s.prep.catchDates[0] <= s.time) return '盒内瓜到期 · 空手清理'
    if (
      s.prep.catchDates.length &&
      s.hands.some((c) => c?.tool === '瓜盆' && !c.count)
    )
      return '空盆手点这里换出 ' + s.prep.catchDates.length + ' 份 · 不用归盒'
    return '接瓜盒 ' + s.prep.catchDates.length + '/5 · 空手取盒，补台或扫杯'
  }
  if (id === '加瓜' && s.hands.some((c) => c?.tool === '瓜盆'))
    return '满盒补台 · 空盆装瓜'
  if (id === '加瓜') {
    if (s.hands.some((c) => c?.tool === '瓜勺'))
      return '点这里挂回 · 清洗站送洗'
    if (s.fruitDates[0] <= s.time) return '瓜已到期 · 空手点这里清掉'
    if (s.clean.scoopWash) return '瓜勺' + scoopStage(s.clean) + ' · 可改用瓜盆'
    if (s.clean.scoop === 'held')
      return s.prepper?.hands[0]?.tool === '瓜勺'
        ? '小禾送勺去洗 · 可改用瓜盆'
        : '搭档拿了瓜勺 · 可改用瓜盆'
    if (scoopExpired(s)) return '瓜勺残留到期 · 空手取勺送洗，或改用瓜盆'
    if (s.clean.scoop === 'dirty') {
      const left = Math.ceil(s.clean.scoopUntil - s.time)
      return (left <= lastCall ? '勺上残留还剩 ' + left + ' 秒 · ' : '持杯加瓜 · ') + '空手取勺送洗'
    }
  }
  if (id === '瓜盆' && !fruitDocked(s))
    return '拿空盆点接瓜盒换盆 · 或去加瓜台装瓜'
}

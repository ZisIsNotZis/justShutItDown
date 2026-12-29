import {
  emptyFilmHint,
  filmBlock,
  filmHead,
  filmHint,
  spareRolls,
  rollSize,
} from './film.js'
import { baseTicket } from './sweep-ticket.js'
import { buyEquipment } from './day.js'
import {
  hotEnough,
  infusionLeft,
  ingredientError,
  recipe,
  slushLeft,
  stratified,
  warmth,
} from './drinks.js'
import { flagged } from './freshness.js'

export const feedPrice = 42
export const feedSize = 5
export const pressSeconds = 0.56
export const feedPad = { 左盖仓: 11, 右盖仓: 12 }
export const feedName = (i) => (i === 11 ? '左盖仓' : '右盖仓')

export function installFeed(s, h) {
  if (!s.shaker) return '先装双头摇茶机'
  if (s.shaker.feed) return '空手从封杯台取五盖，点左右盖仓补盖'
  if (s.hands[h]) return '空手安装压盖头'
  if (s.slots[11] || s.slots[12]) return '先腾空两个摇茶位'
  if (s.money < feedPrice) return '双头压盖需要 ¥' + feedPrice
  buyEquipment(s, '双头压盖', 100 * feedPrice)
  s.shaker.feed = { 11: 0, 12: 0, finished: 0 }
  return '装好压盖头 · 空手去封杯台取五盖，点盖仓装入'
}
export function toggleFeed(s, h) {
  const f = s.shaker?.feed
  if (!f) return '先装压盖头'
  if (s.hands[h]) return '空手切换压盖头'
  f.paused = !f.paused
  return f.paused
    ? '暂停压盖 · 已进机的照常完成，封好的奶茶仍会摇'
    : '恢复压盖 · 台上的杯子提起重放'
}
export function feedHint(s, id) {
  if (id === '卷膜架')
    return '架上 ' + spareRolls(s.shaker?.feed?.film) + ' 卷 · 点取或归架，不扣钱'
  if (id === '压盖开关' && s.shaker?.feed)
    return (
      '已压 ' +
      s.shaker.feed.finished +
      ' 杯 · ' +
      (s.shaker.feed.paused ? '左键恢复压盖' : '左键暂停压盖') +
      '\n' +
      filmHint(s)
    )
  if (id === '装压盖')
    return s.shaker?.feed
      ? '已压 ' + s.shaker.feed.finished + ' 杯 · 取五盖点上方盖仓'
      : '双头压盖 ¥' + feedPrice + ' · 装盖后放配齐的贴签杯'
  if (!Object.hasOwn(feedPad, id)) return
  const i = feedPad[id]
  const feed = s.shaker?.feed
  if (!feed) return
  const empty = emptyFilmHint(s, i)
  if (empty) return empty
  if (filmHead(feed, i))
    return (
      id +
      ' · 卷膜余 ' +
      feed[i] +
      '/' +
      rollSize +
      (feed.paused ? ' · 已暂停' : ' · 冷饮放杯封膜，热饮用扣盖')
    )
  return (
    id +
    ' ' +
    feed[i] +
    '/' +
    feedSize +
    ' · ' +
    (feed.paused
      ? '已暂停自动压盖'
      : feed[i] === feedSize
        ? '放贴签杯自动压盖'
        : '拿五盖点这里补满')
  )
}
// Check at insertion only. A tagged but unfinished drink can still wait on this pad.
export function feedBlock(s, c) {
  if (!c?.label || c.label.void || !recipe(c.label)) return '需要有效杯签'
  if (flagged(s, c)) return '这杯得回收'
  const error = ingredientError(c, c.label)
  if (error) return error
  const r = recipe(c.label)
  if (r.icePortions && !slushLeft(c, s.time)) return '冰沙化了，先重做'
  if (!r.hot && warmth(c, s.time) > 0) return '这杯还是热的'
  if (r.infusion && infusionLeft(c) > 1e-8)
    return '柠檬还差 ' + Math.ceil(infusionLeft(c)) + ' 秒热浸 · 敞口放回热垫'
  if (r.hot && !hotEnough(c, s.time)) return '先放阀下升温，再压盖'
  if (r.hot && r.milk && !(c.heatMix >= 1)) return '奶没混匀，放回热垫'
  if (r.layered && !stratified(c)) return '雪线还没分层'
}
// The host checks the actual cup again after any preceding ice command.
export function lidTicket(s, c) {
  const key = baseTicket(s, c)
  if (key && c.tea && !feedBlock(s, c)) return key
}
export function tryPress(s, i) {
  const feed = s.shaker?.feed,
    c = s.slots[i]
  if (!feed || feed.paused || !c?.tea || c.lid) return
  const why = feedBlock(s, c) || filmBlock(feed, i, c)
  if (why) return '未压盖 · ' + why
  if (!feed[i])
    return emptyFilmHint(s, i) || feedName(i) + '空了 · 拿五盖补仓，或手动扣盖'
  const film = filmHead(feed, i)
  feed[i]--
  if (film) {
    s.shaker.jobs[i] = { press: true, film: true, start: s.time }
    return '封膜中 · 绿灯再取'
  }
  s.shaker.jobs[i] = { press: true, start: s.time }
  return '压盖中 · 绿灯再取'
}
export function loadFeed(s, id, h) {
  const i = feedPad[id],
    feed = s.shaker?.feed,
    c = s.hands[h]
  if (!feed) return '先装压盖头'
  if (c?.tool === '卷膜') {
    if (!feed.film || c.count !== rollSize) return '检查卷膜和封膜组件'
    if (feed[i] || s.shaker.jobs[i]) return '等这一侧用空、松夹再装卷'
    if (s.clean.hands[h]) return '先放回卷膜，洗净手'
    feed.film[i] = true
    feed[i] = rollSize
    s.hands[h] = null
    return id + '装好卷膜 · ' + (tryPress(s, i) || '冷饮放杯自动封膜')
  }
  if (filmHead(feed, i)) return '这一侧还有膜，不能混装'
  if (c?.tool !== '杯盖' || feed[i] >= feedSize) return feedHint(s, id)
  if (s.shaker.jobs[i]) return '等这一侧松夹再补盖'
  const n = Math.min(feedSize - feed[i], c.count)
  if (feed.film) delete feed.film[i]
  feed[i] += n
  c.count -= n
  if (!c.count) s.hands[h] = null
  return (
    id +
    '补了 ' +
    n +
    ' 只 · ' +
    (tryPress(s, i) || '手里还剩 ' + c.count + ' 只')
  )
}

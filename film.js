import { buyEquipment, post } from './day.js'
import { allHands, carriedPackaging } from './hands.js'
import { recipe } from './drinks.js'

export const filmPrice = 58
export const rollSize = 25
export const rollPrice = 2
export const rollPlaces = 4
// Keep the first cradle compatible with single-spare saves and staff routes.
export function spareRolls(film) {
  return film?.spare ? 1 + (film.extra ?? 0) : 0
}
function setRolls(film, n) {
  film.spare = n > 0
  if (n > 1) film.extra = n - 1
  else delete film.extra
}
export function freeFilm(s, held = carriedPackaging(s).film) {
  const feed = s.shaker?.feed
  return (
    held +
    spareRolls(feed?.film) * rollSize +
    (filmHead(feed, 11) ? feed[11] : 0) +
    (filmHead(feed, 12) ? feed[12] : 0)
  )
}
export const filmSeconds = 0.86
export function filmHead(feed, i) {
  return !!feed?.film?.[i] && feed[i] > 0
}
export function filmBlock(feed, i, c) {
  if (filmHead(feed, i) && recipe(c?.label)?.hot)
    return '热饮用扣盖，换另一侧或手动封杯'
}
export function emptyFilmHint(s, i) {
  const feed = s.shaker?.feed
  if (!feed?.film?.[i] || feed[i]) return
  const side = i === 11 ? '左' : '右'
  const w = s.staff
  if (w?.task === '换卷膜' && w.target === side + '盖仓')
    return side + '仓 · 阿满正在装卷'
  if (recipe(s.slots[i]?.label)?.hot) return side + '膜用完 · 热饮拿五盖补仓'
  if (feed.paused) return side + '膜用完 · 压盖已暂停'
  if (s.hands.some((c) => c?.tool === '卷膜'))
    return side + '膜用完 · 持卷点盖仓'
  if (w?.hands.some((c) => c?.tool === '卷膜'))
    return side + '膜用完 · 阿满拿着备用卷'
  if (s.partner?.hands.some((c) => c?.tool === '卷膜'))
    return side + '膜用完 · 搭档拿着备用卷'
  if (feed.film.spare) return side + '膜用完 · 开关处右键取备用卷，或补五盖'
  return side + '膜用完 · 开关处右键买卷 ¥' + rollPrice + '，或补五盖'
}
export function filmHint(s) {
  const f = s.shaker?.feed
  if (!f) return
  if (!f.film)
    return (
      'Shift＋右键改装封膜 ¥' + filmPrice + ' · 冷饮一卷 ' + rollSize + ' 杯'
    )
  if (s.staff?.hands.some((c) => c?.tool === '卷膜'))
    return '阿满正在换膜 · 等他装好或归架'
  if (s.hands.some((c) => c?.tool === '卷膜'))
    return '持卷点空盖仓，或点这里放回'
  if (s.partner?.hands.some((c) => c?.tool === '卷膜'))
    return '搭档拿着备用卷 · 面对面按 Y 或 U 递接'
  return (
    (f.film.spare ? '右键取架上卷膜' : '右键取新卷 ¥' + rollPrice) +
    ' · 架上 ' +
    spareRolls(f.film) +
    '/' +
    rollPlaces +
    (f.film.spare && spareRolls(f.film) < rollPlaces
      ? ' · Shift＋右键另买一卷 ¥' + rollPrice
      : '') +
    ' · 每卷 ' +
    rollSize +
    ' 杯 · 已封膜 ' +
    f.film.used +
    ' 杯'
  )
}
export function filmRack(s, h, install = false, buyNew = false) {
  const f = s.shaker?.feed
  if (!f) return '先装双头压盖'
  const item = s.hands[h]
  const stock = spareRolls(f.film)
  if (item?.tool === '卷膜' && f.film && !buyNew) {
    if (stock >= rollPlaces) return '卷架已满，点空盖仓装卷'
    setRolls(f.film, stock + 1)
    s.hands[h] = null
    return '整卷归架，下次取用不再扣钱'
  }
  if (item) return '先空出手'
  if (s.clean.hands[h]) return '洗净手再拿卷膜'
  if (install) {
    if (f.film) return filmHint(s)
    if (s.slots[11] || s.slots[12] || s.shaker.jobs[11] || s.shaker.jobs[12])
      return '先腾空两侧夹具'
    if (s.money < filmPrice) return '改装封膜需要 ¥' + filmPrice
    buyEquipment(s, '封膜组件', filmPrice * 100)
    f.film = { used: 0, spare: false }
    return '装好封膜组件 · 右键取卷，点空盖仓'
  }
  if (!f.film) return filmHint(s)
  if (s.staff?.hands.some((c) => c?.tool === '卷膜'))
    return '阿满正拿着备用卷，等他装好或归架'
  if (allHands(s).some((c) => c?.tool === '卷膜'))
    return '外面还有一卷，先上机或归架'
  if (buyNew && stock >= rollPlaces) return '四格卷架已满，右键取架上卷'
  if (!stock || buyNew) {
    if (s.staff?.hands === s.hands) return '没有备用卷膜'
    if (s.money < rollPrice) return '一卷封口膜需要 ¥' + rollPrice
    post(s, '杯材', -rollPrice * 100)
    s.ledger.filmRolls = (s.ledger.filmRolls ?? 0) + 1
  } else setRolls(f.film, stock - 1)
  s.hands[h] = { tool: '卷膜', count: rollSize }
  return '拿到整卷 · 点空的左盖仓或右盖仓'
}

// A stale return must never turn into buying a new roll on the host.
export function filmIntent(s, id, h) {
  const f = s.shaker?.feed?.film
  const c = s.hands[h]
  if (id === '卷膜架')
    return (c?.tool === '卷膜' ? 'back/' : 'rack/') + spareRolls(f)
  if (id === '另买卷膜')
    return f && !c
      ? 'fresh/' + spareRolls(f) + '/' + (s.ledger.filmRolls || 0)
      : 'blocked'
  if (id === '压盖开关') {
    if (c?.tool === '卷膜') return 'return'
    if (!f || h === 0) return 'pause'
    return f.spare ? 'take' : 'buy'
  }
  if ((id === '左盖仓' || id === '右盖仓') && c?.tool === '卷膜') return 'mount'
}
export function filmReceipt(d) {
  if (!d.filmRolls && !d.filmCups) return ''
  return (
    '封膜 ' +
    (d.filmCups ?? 0) +
    ' 杯 · 购 ' +
    (d.filmRolls ?? 0) +
    ' 卷 ¥' +
    (d.filmRolls ?? 0) * rollPrice +
    '（已计入杯材）'
  )
}

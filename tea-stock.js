import { teaStep } from './tea-portions.js'
import { basketHint } from './basket-cycle.js'
import { deposit } from './waste.js'
import { allHands } from './hands.js'
export const teaBoxSize = 5
// One rack slot holds three separately wrapped one-litre portions.
export function teaAmount(litres) {
  return litres + (litres % 1 ? ' 升份' : ' 袋')
}
export function cartonBags(item) {
  return item.litres ?? teaBoxSize * 3
}
export function teaLitres(b) {
  return b.packets * 3 + (b.singles || 0)
}
// The same rack click can take, top up, stow or return tea. A delayed
// command must not silently become a different one after either seat acts.
export function teaRackIntent(s, id, h) {
  if (id !== '小茶包' && id !== '茶包') return
  const c = s.hands[h]
  const held = c?.tool === '茶盒' ? cartonBags(c) : c?.litres ?? 0
  return [teaLitres(s.leaves), c?.tool || (c ? '杯' : ''), held].join('/')
}
export function teaInTransit(s) {
  return s.prepper?.hands[0]?.tool === '茶盒'
}
export function teaRackSpace(s) {
  const held = [
    ...new Set([...allHands(s), ...(s.prepper?.hands ?? [])]),
  ].reduce((n, item) => n + (item?.tool === '茶包' ? (item.litres ?? 3) : 0), 0)
  return (
    teaBoxSize * 3 -
    teaLitres(s.leaves) -
    held -
    (s.loader?.packet?.litres ?? 0)
  )
}
function setLitres(b, n) {
  b.packets = Math.floor(n / 3)
  b.singles = n % 3
}
export function initialTeaStock() {
  return { packets: teaBoxSize, eta: null, spent: false, rinse: 0 }
}
export function advanceStock(s, dt) {
  const b = s.leaves
  if (b.eta !== null) b.eta = Math.max(0, b.eta - dt)
  b.rinse = Math.max(0, b.rinse - dt)
}
export function teaTask(s) {
  const b = s.leaves
  if (!b) return
  if (b.spent) return '点桶顶取茶渣'
  if (b.rinse) return '等滤篮冲洗'
  if (allHands(s).some((x) => x?.tool === '湿茶包'))
    return '湿茶包丢到左端倒掉口'
  if (allHands(s).some((x) => x?.tool === '茶包' || x?.tool === '茶盒'))
    return '茶包归架或茶盒退回后场'
}
export function teaHint(s, id) {
  if (id === '取茶渣') return basketHint(s.leaves, s.reserve?.flow)
  const b = s.leaves
  if (teaInTransit(s) && (id === '订茶' || id === '收茶' || !teaLitres(b)))
    return '小禾正在搬茶盒 · 等她补架或退回余袋'
  if ((id === '茶包' || id === '小茶包') && !teaLitres(b) && b.eta === 0)
    return '茶架空了 · 后场制冰机旁有一盒，拿来拆盒上架'
  if (id === '小茶包')
    return (
      '每点取 ' +
      teaStep(s) +
      ' 升 · 最多拿 3 升 · 架上余 ' +
      teaLitres(b) +
      ' 升 · 空手 Shift 点击换' +
      (b.half ? '整升' : '半升') +
      '档'
    )
  if (id === '茶包' && s.hands.some((c) => c?.tool === '茶包'))
    return '持干包点绿牌全退 · Shift 点击只退半升 · 空手取整组'
  if (id === '茶包' && allHands(s).some((c) => c?.tool === '茶盒'))
    return '持盒补空位 · 余袋拿回后场收茶台'
  if (id === '茶包')
    return (
      '余 ' +
      b.packets +
      ' 组整包、' +
      (b.singles || 0) +
      ' 升散包 · 取整组 / 退茶 / 拆盒'
    )
  if (id !== '订茶' && id !== '收茶') return
  if (allHands(s).some((x) => x?.tool === '茶盒'))
    return '茶盒已取 · 可点收茶台放回'
  if (id === '收茶' && b.eta === null) return '待收货 · 在前台茶包架下方订茶'
  return b.eta === null
    ? '订茶 · 每盒五组，投茶按 ¥1/升扣款'
    : b.eta
      ? '茶盒还有 ' + Math.ceil(b.eta) + ' 秒到货'
      : '后场收茶 · 盒内 ' + teaAmount(b.dockBags ?? teaBoxSize * 3)
}
export function teaStockAction(s, id, h) {
  const b = s.leaves,
    c = s.hands[h]
  if (id === '半升档' || id === '整升档') {
    if (c) return '空手切换取茶档位'
    b.half = id === '半升档'
    return b.half
      ? '每次半升 · 小禾和跟单也按半升估量'
      : '每次一升 · 零头可退回绿牌'
  }
  if (id === '退半升') {
    if (c?.tool !== '茶包') return '只能退未用的干茶包'
    const held = c.litres ?? 3
    if (held < 0.5 || teaLitres(b) + 0.5 > teaBoxSize * 3) return '先核对茶架和手中余量'
    setLitres(b, teaLitres(b) + 0.5)
    if (held === 0.5) s.hands[h] = null
    else c.litres = held - 0.5
    return '退回半升 · 手里还剩 ' + (held - 0.5) + ' 升份'
  }
  if (c?.tool === '湿茶包') {
    if (id !== '倒掉') return '湿茶包送到最左侧倒掉口'
    if (!deposit(s, 'tea', 1)) return '桶满了，先扎袋或把湿茶包送后场'
    s.hands[h] = null
    s.clean.hands[h] = true
    return '茶渣已弃 · 洗手'
  }
  if (c?.tool === '茶盒') {
    if (id === '收茶') {
      b.eta = 0
      b.dockBags = cartonBags(c)
      s.hands[h] = null
      return '茶盒放回后场'
    }
    if (id !== '茶包') return '拿茶盒点前台茶包架'
    const put = Math.min(cartonBags(c), teaRackSpace(s))
    if (put <= 0) return '茶架已满 · 已给手里的茶包留位'
    setLitres(b, teaLitres(b) + put)
    c.litres = cartonBags(c) - put
    c.count = Math.ceil(c.litres / 3)
    if (!c.litres) s.hands[h] = null
    return (
      '补架 ' +
      teaAmount(put) +
      (c.litres
        ? ' · 盒余 ' + teaAmount(c.litres) + '，可退回后场'
        : ' · 已拆完')
    )
  }
  if (id === '小茶包' && (!c || c.tool === '茶包')) {
    const held = c ? (c.litres ?? 3) : 0
    if (held >= 3) return '手里已有三升份，点绿牌退回'
    if (!teaLitres(b)) return teaHint(s, '收茶')
    const take = Math.min(teaStep(s), 3 - held, teaLitres(b))
    setLitres(b, teaLitres(b) - take)
    s.hands[h] = { tool: '茶包', count: 1, litres: held + take }
    return '茉莉 ' + (held + take) + ' 升份 · 投茶或再取一袋'
  }
  if (c?.tool === '茶包') {
    if (id !== '茶包') return '对准茶桶投茶，或点架子退回'
    setLitres(b, teaLitres(b) + (c.litres ?? 3))
    s.hands[h] = null
    return '茶包放回架上'
  }
  if (c) return '腾一只手'
  if (id === '茶包') {
    if (!teaLitres(b)) return teaHint(s, '收茶')
    const litres = Math.min(3, teaLitres(b))
    setLitres(b, teaLitres(b) - litres)
    s.hands[h] = { tool: '茶包', count: 1, litres }
    return '茉莉茶包 ' + litres + ' 升份 · 点茶桶投茶'
  }
  if (teaInTransit(s)) return '小禾正在搬茶盒'
  if (allHands(s).some((x) => x?.tool === '茶盒')) return '茶盒已取走'
  if (id === '订茶') {
    if (b.eta === null) b.eta = 18
    return teaHint(s, id)
  }
  if (b.eta !== 0) return b.eta === null ? '先在茶包架下方订茶' : teaHint(s, id)
  b.eta = null
  const litres = b.dockBags ?? teaBoxSize * 3
  delete b.dockBags
  s.hands[h] = { tool: '茶盒', count: Math.ceil(litres / 3), litres }
  return '茶盒 ' + teaAmount(litres) + ' · 点茶包架补空位'
}

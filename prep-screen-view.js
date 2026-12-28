import { rackPrice, dockReady, quoteSummary, prepBalance } from './rack.js'
import { prepPrice } from './prep-screen.js'
export function prepKeys(sign, box) {
  const x = 3.33,
    z = -0.21
  const key = (name, y, label, fill) =>
    sign(label, x, y, z, 0.416, 0.143, fill, '#fff8de', name)
  const buy = key('装备料屏', 1.97, '备料 ¥' + prepPrice, '#a34522')
  const gross = key('看备料', 1.97, '看备料', '#12705f')
  const tomorrow = key('看明早', 1.97, '看明早', '#933a25')
  const shortage = key('算缺口', 1.8, '算缺口', '#933a25')
  const stagger = key('错峰取餐', 1.8, '约错峰', '#935115')
  const agreed = key('错峰取餐', 1.8, '已错峰', '#12705f')
  const roll = key('看余签', 1.8, '看余签', '#935115')
  const orders = key('回订单', 1.63, '回订单', '#314756')
  const pin = key('固定合算', 1.63, '固定合算', '#935115')
  const pinned = key('固定合算', 1.63, '已合算', '#12705f')
  const install = key('货架感应', 1.46, '感应 ¥' + rackPrice, '#a34522')
  const rack = key('货架感应', 1.46, '查货架', '#12705f')
  const ready = key('货架感应', 1.46, '有到货', '#ab3d1b')
  const frame = box(x, 1.715, z - 0.04, 0.46, 0.73, 0.07, 0x112e31)
  return (s) => {
    install.visible = !!s.prepPage && !s.rack
    ready.visible = !!s.rack && dockReady(s)
    rack.visible = !!s.rack && !ready.visible
    buy.visible = !s.prepPage
    frame.visible = !!s.prepPage
    tomorrow.visible = s.phase === 'service' && s.prepPage === 'gross'
    gross.visible = !!s.prepPage && !tomorrow.visible
    shortage.visible = !!s.rack && ['rack', 'tomorrow'].includes(s.prepPage)
    const show = !!s.prepPage && s.phase === 'prep' && !shortage.visible
    stagger.visible = show && s.book.staggerDay !== s.day
    agreed.visible = show && s.book.staggerDay === s.day
    roll.visible = !!s.prepPage && s.phase === 'service' && !shortage.visible
    pin.visible = s.prepPage === 'orders' && !s.queuePrep
    pinned.visible = s.prepPage === 'orders' && !!s.queuePrep
    orders.visible = !!s.prepPage && s.prepPage !== 'orders'
  }
}
export function drawPrep(ctx, report, label) {
  ctx.fillStyle = '#112f33'
  ctx.fillRect(0, 0, 960, 450)
  function text(str, x, y, size, color, w) {
    ctx.font = 'bold ' + size + 'px sans-serif'
    ctx.fillStyle = color
    ctx.fillText(str, x, y, w)
  }
  text(report.title, 28, 57, 45, '#ffdb76', 465)
  text(label, 530, 55, 35, '#e2f6eb', 404)
  if (report.rows) {
    const x = [31, 185, 300, 410, 524, 642, 788]
    ;['原料', '要用', '架上', '配送', '还差', '共补', '下一步'].forEach(
      (name, i) => text(name, x[i], 112, 32, '#ade0cf', 156),
    )
    const step = Math.floor(260 / report.rows.length)
    report.rows.forEach(
      ({ name, need, shelf, delivery, gap, packs, pack, next }, i) => {
        const y = 123 + i * step
        ctx.fillStyle = '#20484a'
        ctx.fillRect(20, y, 920, step - 5)
        if (gap) {
          ctx.fillStyle = '#813923'
          ctx.fillRect(505, y, 435, step - 5)
        }
        const values = [
          name,
          need,
          shelf,
          delivery,
          gap,
          packs ? packs + ' ' + pack : '够用',
          next,
        ]
        values.forEach((v, k) =>
          text(
            String(v),
            x[k],
            y + Math.round(step * 0.66),
            k === 0 || k === 6 ? 32 : 37,
            k >= 5 ? '#ffdb76' : '#fff6df',
            k === 0 || k === 6 ? 142 : 106,
          ),
        )
      },
    )
    const { withCups, packed } = report.quote
    const warnBags =
      packed &&
      !withCups.short &&
      (packed.short || (!withCups.risk && packed.risk))
    const q = warnBags ? packed : withCups
    const low = report.quote.cups.need > 0 && report.quote.afterPrep < 0
    text(
      (low
        ? '留款开工后' + prepBalance(report.quote)
        : quoteSummary(q, warnBags ? '全装袋 ' : '料＋杯 ')) + ' · Tab 明细',
      242,
      417,
      34,
      low || q.short || q.risk ? '#ffbb85' : '#daede3',
      684,
    )
    return
  }
  report.cells.forEach(([name, value, pack, alert], i) => {
    const x = 22 + (i % 3) * 308,
      y = 81 + Math.floor(i / 3) * 148
    ctx.fillStyle = alert ? '#813923' : '#20484a'
    ctx.fillRect(x, y, 298, 137)
    text(name, x + 15, y + 43, 32, '#ade0cf', 90)
    text(pack, x + 112, y + 43, 30, '#ffdb76', 175)
    text(value, x + 15, y + 112, 54, '#fff6df', 266)
  })
  if (report.risk) {
    text(report.risk, 242, 410, 34, '#ffbb85', 675)
    text(report.note, 242, 442, 26, '#daede3', 684)
  } else if (report.batch) {
    // The movable lid rack can cover the lower left corner of this display.
    text(
      '热水 ' + report.batch.water + ' L · Tab 查余量',
      242,
      410,
      32,
      '#ffdb76',
      675,
    )
    text(report.note, 242, 442, 26, '#daede3', 684)
  } else text(report.note, 242, 417, 30, '#daede3', 684)
}

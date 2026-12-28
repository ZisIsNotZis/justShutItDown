import { schoolParty } from './school-party.js'
// This is the platform's own recommendation balance, shared with demand.
// Capture applied changes before the rolling feed drops older messages.
export function rate(s, kind, score) {
  const book = s.book
  const before = book.trust
  const log = (s.ledger.reputation ??= {
    ...(book.reviews.some((v) => v.day === s.day && !v.kind)
      ? { partial: true }
      : {}),
    opening: before,
    closing: before,
    好评: 0,
    退杯: 0,
    久等: 0,
    取消: 0,
  })
  log[kind] = (log[kind] ?? 0) + 1
  book.trust = Math.max(-4, Math.min(10, before + score))
  log.closing = book.trust
  return {
    kind,
    delta: book.trust - before,
    limit: score !== 0 && book.trust === before,
  }
}
export function points(n) {
  return n > 0 ? '+' + n : String(n)
}
export function reach(trust) {
  return trust > 0 ? '推荐高于常规' : trust < 0 ? '推荐低于常规' : '正常推荐'
}
export function impact(v) {
  if (!v.kind) return ''
  const text = v.delta ? points(v.delta) : v.limit ? '已到限额' : '同单不重扣'
  return v.kind + ' ' + text
}
export function platform(book) {
  return '街坊榜 · 口碑 ' + points(book.trust) + ' · ' + reach(book.trust)
}
export function lateMessage(o) {
  if (o.stagger) return '听你的，晚了 ' + o.stagger + ' 秒才来。怎么峰也跟着我来了？'
  if (o.catering) return '盒饭都装好了，司机师傅在门口陪我一杯一杯地数茶。'
  if (schoolParty(o) && o.handoffs?.length > 1) {
    const span = Math.round(o.handoffs.at(-1).at - o.handoffs[0].at)
    if (o.event === '撤场班组')
      return '头一袋到最后一袋隔了 ' + span + ' 秒。台子拆完了，车还在等这袋茶。'
    return '第一批到最后一批隔了 ' + span + ' 秒。我在校门口站得都快入编了。'
  }
  if (o.riderAt != null) return '下单这么久，骑手才拿到茶。'
  if (o.qty > 1) return o.qty + ' 杯总算齐了，等最后这杯等得我都数了三遍。'
  return (
    {
      一中小周: '我进店时还在课间。现在我在想怎么跟老师说。',
      跑团老秦: '他们跑完一圈，我这杯刚好。',
      小区保安: '接班的以为我连人带杯子丢了。',
      楼上会计: '我连今天的发票都理完了，才叫到我。',
    }[o.guest] ??
    (o.admin
      ? '楼上催我回工位，我还在楼下等茶。'
      : '等得我把墙上的价目表都背下来了。')
  )
}

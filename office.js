import { waitDeadline } from './wait-deadline.js'
import { capacity } from './pickup.js'
import { menu } from './drinks.js'
import { cutoff, bets } from './day.js'

const sizes = [1, 5, 30, 100]
export const officeChoices = [5, 30, 100, 0]
const occasions = {
  1: '行政小叶',
  5: '小叶·部门会',
  30: '小叶·团建',
  100: '小叶·年会',
}
export function officeName(qty, catering = false) {
  if (catering) return '小叶·送餐组'
  return occasions[qty]
}
// The lunch route has one departure, including when another shop shares it.
export const vanDeparture = 960
const vanTarget = waitDeadline({ start: 0, due: vanDeparture })
export function patience(qty, catering = false) {
  if (catering) return vanDeparture
  return qty === 1 ? 180 : 60 + qty * 28
}
// Saves before the invitation system have the counts, but no source order.
export function proposal(s) {
  const b = s.book
  if (b.office) return b.office
  const qty = b.visits < 3 ? 1 : sizes[Math.min(3, 1 + b.contracts)]
  return { qty, take: qty }
}
// Previewing available seats must not commit a declined company order.
export function officeTake(s) {
  return s.book.off?.melon ? 0 : proposal(s).take
}
export function visitOutcome(o, good) {
  if (o.left) return '取消'
  if (o.rejected) return '退过杯'
  if (o.sawFlies) return '卫生'
  if (o.melted) return '化冰'
  return good ? '' : '久等'
}

// Keep the terms at settlement, independent of later changes to the offer.
function reply(s, o, good, qty) {
  const outcome = visitOutcome(o, good)
  const paid = o.qty - o.left
  const wait = Math.round(s.time - o.start)
  let text
  if (o.left)
    text = paid
      ? '只拿到 ' + paid + ' 杯，剩下的我退了。'
      : '人都散了，一杯也没拿到。'
  else if (o.rejected)
    text = o.firstReturn
      ? '第 ' + o.firstReturn.n + ' 杯退过。' + o.firstReturn.reason
      : '有杯返工了，我得留点余量。'
  else if (o.sawFlies) text = '果蝇都来尝鲜了。先收拾瓜皮吧。'
  else if (o.melted)
    text = '第 ' + o.melted.n + ' 杯拿到手就没冰了。下回临出杯再加吧。'
  else if (!good && o.catering) text = '装车等了茶，下回会场先少订点。'
  else if (!good) text = '等了 ' + wait + ' 秒，我得给同事留点喝的时间。'
  else if (o.colleague) text = '她问下次开会能不能也订你家的。我明天来问。'
  else if (qty === 1)
    text =
      s.book.visits === 1
        ? '给我留个店名，同事问哪儿买的。'
        : '又有人问了。下回我替他们带。'
  else if (o.qty === 1)
    text =
      qty === 5
        ? s.book.department
          ? '上回带去冰的同事也来开会。五号给她，行吗？'
          : '部门开会算上我五个，能一起做吗？'
        : '下场活动的茶，还找你做。'
  else if (o.noIce && qty === 30)
    text = '五号一眼就认出来了。下次团建，三十杯都要冰。'
  else if (qty === o.qty) text = '这一百杯都齐了。下回还照这个数。'
  else if (o.requested > o.qty) text = '这次分两家取，下回能接整单吗？'
  else
    text =
      qty === 30 ? '会上没人喝水，全抢你的茶了。' : '团建那批不错，年会也找你。'
  return {
    id: o.id,
    day: s.day,
    qty: o.qty,
    paid,
    wait,
    outcome,
    ...(o.firstReturn && { returnedCup: o.firstReturn.n }),
    text,
    next: qty,
  }
}
export function officeReply(s) {
  const from = s.book.office?.from
  if (!from || s.book.queue.some((o) => o.admin)) return
  if (s.ledger.reply?.id === from) return s.ledger.reply
  return s.history.find((d) => d.reply?.id === from)?.reply
}
export function replyTitle(r) {
  return (
    '小叶 #' +
    r.id +
    ' · 收到 ' +
    r.paid +
    '/' +
    r.qty +
    ' 杯 · ' +
    (r.outcome || '满意')
  )
}
export function nextVisit(r) {
  return r.next === 1 ? '下次先来一杯' : '下次想订 ' + r.next + ' 杯'
}
function nextQuantity(b, o, good, visits) {
  const tier = Math.max(0, sizes.indexOf(o.qty))
  if (!good) return sizes[Math.max(0, tier - 1)]
  if (o.qty === 1 || o.colleague)
    return visits >= 3 ? (b.office ? 5 : sizes[Math.min(3, 1 + b.contracts)]) : 1
  return Math.max(o.requested ?? o.qty, sizes[Math.min(3, tier + 1)])
}

// Remember a specific failed handoff only when the original receipt exists.
export function retryFrom(s, plan) {
  if (!plan.from || plan.good !== false) return
  const r = officeReply(s)
  if (!r?.outcome || r.id !== plan.from) return
  const reason = r.outcome === '取消'
    ? '少了 ' + (r.qty - r.paid) + ' 杯'
    : r.outcome === '久等' ? '等了 ' + r.wait + ' 秒'
    : r.outcome === '退过杯' ? (r.returnedCup ? '第 ' + r.returnedCup + ' 杯退过' : '退过杯')
    : r.outcome === '卫生' ? '看见了果蝇' : r.outcome === '化冰' ? '冰都化了' : null
  if (!reason) return
  return { id: r.id, reason, outcome: r.outcome }
}

export function officeClock(s) {
  const o = s.book.queue.find(order => order.admin)
  if (!o) return
  const left = waitDeadline(o) - s.time
  const fault = o.rejected ? '退过杯' : o.sawFlies ? '有果蝇' : o.melted ? '冰化了' : ''
  const risk = !!fault || left < 0
  const qty = nextQuantity(s.book, o, !risk, s.book.visits + Number(!risk))
  const target = qty === 1 ? '一杯' : ' ' + qty + ' 杯'
  const title = '小叶 #' + o.id + ' · ' +
    (left < 0 ? '已久等' : left < 1 ? '现在要齐' : '还剩 ' + Math.floor(left) + ' 秒交齐') +
    ' · ' + Math.ceil(o.due - s.time) + ' 秒撤单'
  const note = risk
    ? (fault || '赶不上了') + '，下回先订' + target
    : o.retry ? '上回' + o.retry.reason + '，这次先拿 ' + o.qty + ' 杯'
    : qty === 1 ? '这次喝着好，还来试一杯。'
    : '这单顺利，下回想订' + target
  if (o.catering) {
    const departure = Math.max(0, o.due - s.time)
    const pace = Math.max(0, left < 0 ? departure : left) / o.left
    return {
      catering: true,
      title: '送餐组 · 全去冰 · ' + Math.ceil(departure) + ' 秒发车',
      note: '余 ' + o.left + ' 杯 · ' +
        (left < 0 ? '已久等，赶车' : '按点交齐') + '每杯约 ' + pace.toFixed(1) + ' 秒' +
        (fault ? ' · ' + fault : ''),
      risk,
    }
  }
  return { title, note, risk }
}

export function followUp(s, o, good) {
  if (!o.admin) return
  const b = s.book
  const qty = nextQuantity(b, o, good, b.visits)
  if (good && o.colleague && o.items?.[1]?.ice === false)
    b.department = { from: o.id, day: s.day }
  s.ledger.reply = reply(s, o, good, qty)
  if (o.retry && good) {
    const r = s.ledger.reply
    r.recovered = o.retry.id
    r.text = '上回' + o.retry.reason + '。' + ({
      '取消': o.qty === 1 ? (qty === 5 ? '今天这杯稳了，下回开会再找你。' : '这回拿到了！') : '今天数了两遍，齐了。',
      '久等': '这回赶得上了。',
      '退过杯': '这回一杯都没返工。',
      '卫生': '今天没见那几只。',
      '化冰': '今天晃一下，听得见冰了。',
    })[o.retry.outcome]
  }
  b.office = { qty, take: qty, from: o.id, day: s.day, previous: o.qty, good }
  // Only full, well received hall orders earn the next off-site referral.
  // Keep this on the invitation so previews, partial acceptance and reload agree.
  if (good && o.catering) {
    s.ledger.reply.text = o.qty === 100
      ? '茶齐了，盒饭还在装车。下回会场自取，恢复正常冰。'
      : '两家拼车，赶上了。下回会场自取，正常冰。'
  } else if (good && o.qty === 100 && s.wins >= bets.length) {
    if (s.time - o.start > vanTarget) {
      s.ledger.reply.text = '会场等得起，送餐车等不起。开门后 ' + vanTarget + ' 秒交齐，连着两场，我就敢推你。'
    } else if (o.hallFrom) {
      b.office.catering = true
      b.office.referredBy = o.hallFrom
      s.ledger.reply.text = '两场都没耽误开席。送餐组要一百杯跟盒饭走，全去冰。'
    } else {
      b.office.hallFrom = o.id
      s.ledger.reply.text = '这场齐了。再有一场开门后 ' + vanTarget + ' 秒交齐，我把你推给送餐组。'
    }
  }
  if (qty === 5 && b.department) b.office.noIce = 5
  if (qty > 1) s.ledger.invitation = { qty, from: o.id }
}
export function visibleOffer(s) {
  if (
    s.phase === 'closed' ||
    (s.phase === 'prep' && s.time >= cutoff) ||
    s.book.queue.some((o) => o.admin)
  )
    return
  const plan = proposal(s)
  if (plan.qty > 1) return plan
}
export function selectOffice(s, id, h) {
  const plan = visibleOffer(s)
  if (!plan) return '现在没有待回复的团单'
  if (s.book.off?.melon) return '西瓜已下架，重新上架才能接'
  if (s.hands[h]) return '空手回复小叶'
  const take = Number(id.slice(3))
  if (!officeChoices.includes(take) || take > plan.qty) return '小叶没订这么多'
  s.book.office = { ...plan, take }
  return take === 0
    ? '这回先不接，照常卖散单'
    : take === plan.qty
      ? '整单接下 · 开门生效'
      : '先接 ' + take + ' 杯，剩下的我去问隔壁'
}
export function orderPlan(s) {
  const plan = proposal(s)
  const { qty, take } = plan
  if (qty > 1) {
    s.ledger.office = {
      requested: qty,
      ...(plan.catering && { catering: true }),
      take: s.book.off?.melon ? 0 : take,
      from: plan.from ?? null,
    }
    if (!take || s.book.off?.melon) s.book.office = { qty: 1, take: 1 }
  }
  return plan
}
export function officeItems(plan) {
  if (!plan.noIce || plan.take < plan.noIce) return null
  return Array.from({ length: plan.take }, (_, i) => ({
    drink: 'melon',
    sugar: 0,
    ice: i + 1 !== plan.noIce,
  }))
}
export function supplies(n, noIce, catering = false) {
  return (
    Math.ceil(n / 5) +
    ' 颗瓜 · ' +
    Math.ceil((n * menu.melon.tea) / 3000) +
    ' 包茶 · ' +
    (catering ? '全去冰' : noIce ? n - 1 + ' 份冰（' + noIce + '号去冰）' : n + ' 份冰') +
    ' · ' +
    Math.ceil(n / capacity) +
    ' 袋'
  )
}
export function offerNote(p) {
  return p.catering
    ? '全去冰 · ' + vanTarget + ' 秒交齐 · ' + vanDeparture + ' 秒发车'
    : supplies(p.take, p.noIce)
}
export function summary(s, p) {
  const when = s.phase === 'prep' ? '开门' : '下次'
  return (
    officeName(p.qty, p.catering) +
    ' ' +
    p.qty +
    ' 杯 · ' +
    (s.book.off?.melon
      ? '西瓜已下架'
      : p.take
        ? when + '接 ' + p.take + ' 杯'
        : '这回不接')
  )
}
export function invitation(s, p) {
  const lines = [summary(s, p)]
  if (p.catering)
    lines.push((p.referredBy && p.from
      ? '会场 #' + p.referredBy + '、#' + p.from + ' 都赶上了 · '
      : '') + '送餐车只跑一趟，拆单也不改点')
  const r = officeReply(s)
  if (r && r.id === p.from)
    lines.push('第 ' + r.day + ' 天 · ' + replyTitle(r), r.text)
  else if (p.from)
    lines.push(
      '第 ' +
        p.day +
        ' 天 #' +
        p.from +
        ' ' +
        p.previous +
        ' 杯' +
        (p.good ? '交得漂亮' : '没赶好，这回少来点'),
    )
  if (p.take && !s.book.off?.melon)
    lines.push(
      '接单备料约 ' + supplies(p.take, p.noIce, p.catering),
      '开门起 ' +
        waitDeadline({start: 0, due: patience(p.take, p.catering)}) +
        ' 秒内交齐 · ' + patience(p.take, p.catering) + ' 秒撤单 · 满额 ¥' +
        (p.take * menu.melon.price) / 100,
    )
  if (p.take && !s.book.off?.melon && r?.id === p.from && r?.paid && r.wait > 0) {
    const goal = waitDeadline({start: 0, due: patience(p.take, p.catering)})
    lines.push('上单 ' + r.wait + ' 秒交 ' + r.paid + ' 杯，平均 ' +
      (r.wait / r.paid).toFixed(1) + ' 秒/杯 · 这单单做约需 ' +
      (goal / p.take).toFixed(1) + ' 秒/杯以内')
  }
  return lines
}

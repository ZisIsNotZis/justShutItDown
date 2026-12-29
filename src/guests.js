import { recipe } from './drinks.js'
import { blackStage } from './black-pot-state.js'
import { runnerPlaces } from './street-path.js'
import { outstanding } from './intake.js'
import { reserveDaily } from './daily-limit.js'
import { expire, enqueue } from './labels.js'
import { waitDeadline } from './wait-deadline.js'
import { packedContents, packedCaps } from './bag-pocket.js'
import { bulk, schedule } from './pickup.js'
// A short response at the sill, separate from the later platform review.
export function farewell(s, o) {
  if ((!o.colleague && o.qty !== 1) || o.riderAt != null || o.pickupAt != null)
    return
  if (o.sawFlies) return '那几只飞虫也在等茶？'
  if (s.time > waitDeadline(o)) return '先走了，赶时间！'
  if (o.rejected) return '这杯换好了，谢了。'
  if (o.melted) return '冰呢？怎么晃不响了？'
  if (o.colleague) return '去冰那杯我给她带走。谢了！'
  if (o.changedTea) return '茉莉也香，还省一块！'
  if (o.changedSugar) return o.sugar ? '半糖，没错！' : '没再加糖，谢谢！'
  if (o.amended) return '去冰了，谢啦！'
  if (o.admin && o.retry) return '今天这单稳，回去我跟他们说。'
  if (o.admin && !s.book.visits) return '你家几点开？明早我还来。'
  if (o.admin) return '还是这杯，我同事也爱喝。'
  return ['拿到了，谢谢！', '好嘞，走了啊。', '谢啦，回见！'][o.id % 3]
}
export function lastReply(s) {
  const last = s.book.departures?.at(-1)
  return last?.reply &&
    last.day === s.day &&
    s.time >= last.at &&
    s.time - last.at < 2.4
    ? last.guest + ' · ' + last.reply
    : ''
}
export function windowHint(s) {
  const first = line(s)[0]
  if (wantsExtra(s, first))
    return request(s, first) + ' · 空手 Shift 点击接下，照原单递杯也行'
  if (teaSwap(s, first))
    return request(s, first) + ' · 空手 Shift 点击换签，取原签照做也行'
  if (sugarCup(s, first))
    return request(s, first) + ' · 另一只空手 Shift 点击改杯签，也可照原签做'
  const routes = []
  let redirected = false
  for (const [h, item] of s.hands.entries()) {
    const cup = item?.cups?.[0] ?? item
    if (!cup?.lid || !cup.label || cup.label.void) continue
    const o = s.book.queue.find((o) => o.id === cup.label.id)
    if (!o) continue
    if (o !== first) redirected = true
    const dest =
      o.riderAt != null
        ? '整袋放甲乙位'
        : o.pickupAt > s.time
          ? '预订客还没到'
          : o === first
            ? '递窗口'
            : '走出餐口'
    routes.push((h ? '右' : '左') + '手 #' + o.id + ' ' + dest)
  }
  if (redirected && !asking(s, first)) return routes.join(' · ')
  if (!first) return lastReply(s) || '窗口没人'
  return (
    request(s, first) +
    (asking(s, first) ? ' · 空手 Shift 点击答应，取签照旧也行' : ' · 点击递杯')
  )
}
// The printer prioritizes deadlines. People keep their place in the street.
export function arrival(o) {
  return o.pickupAt ?? o.start
}
export function waited(s, o) {
  return (s.time - arrival(o)) / (o.due - arrival(o))
}
export function line(s) {
  return s.book.queue
    .filter((o) => o.riderAt == null && arrival(o) <= s.time)
    .sort((a, b) => arrival(a) - arrival(b) || a.id - b.id)
}
// The operator annotates the paper already on the cup. Never change a
// partner's cup or recall syrup that entered the dispensing chamber.
export function sugarCup(s, o) {
  if (
    o?.askSugar == null ||
    o.amended ||
    o.rejected ||
    o.qty !== 1 ||
    o.items ||
    o.riderAt != null ||
    o.pickupAt != null ||
    o.admin ||
    o.sugar !== o.askSugar + 1 ||
    s.time >= o.due
  )
    return
  return s.hands.find(
    (c) =>
      c?.label?.id === o.id &&
      !c.label.void &&
      c.label.sugar === o.sugar &&
      c.milk &&
      !c.lid &&
      !c.tainted &&
      !c.stale &&
      !(c.until <= s.time) &&
      !c.dose &&
      !c.nextDose &&
      (c.sugar || 0) <= o.askSugar,
  )
}
export function changeSugar(s, id, h) {
  if (s.hands[h]) return '另一只手腾空，再给杯签改糖'
  const o = line(s)[0]
  const cup = sugarCup(s, o)
  if (!cup || o.id !== id) return '窗口或杯里糖量有变，按现签做'
  o.sugar = cup.label.sugar = o.askSugar
  delete o.askSugar
  o.amended = cup.label.amended = true
  o.changedSugar = true
  o.note = '窗口改签 · ' + (o.sugar ? '半糖共一泵' : '不另加糖')
  s.ledger.changedSugar = (s.ledger.changedSugar ?? 0) + 1
  return '#' + id + ' ' + o.note + '，取餐时间不变'
}
// A new walk-in sees one tap ready while their red pot is empty.
// Both recipes spend the same shared milk and pearl allowances.
export function teaSwap(s, o) {
  const drink = o?.drink === 'blackMilk' ? 'latte'
    : o?.drink === 'blackPearl' ? 'boba' : null
  if (!drink || o.teaFixed || o.amended || o.rejected || o.admin || o.suggestion ||
      o.qty !== 1 || o.items || o.riderAt != null || o.pickupAt != null ||
      o.askSugar != null || s.book.people?.[o.guest] ||
      s.book.off?.[drink] || s.book.remaining?.[drink] === 0 ||
      s.time < o.start + 3 || s.time >= o.due ||
      !(s.teaDate > s.time) || s.tea < recipe({ ...o, drink }).tea ||
      (blackStage(s) === '可接茶' && s.blackPot.ml >= recipe(o).tea) ||
      !s.printer.roll.some(l => l.id === o.id && !l.void && l.at <= s.time)) return
  return drink
}
export function changeTea(s, id, h) {
  if (s.hands[h]) return '空手确认换茶底'
  const o = line(s)[0]
  const drink = teaSwap(s, o)
  if (!drink || o.id !== id) return '窗口、茶桶或杯签有变，按现签做'
  const stock = s.book.remaining
  if (o.heldTeaLimit && stock?.[o.drink] != null) stock[o.drink]++
  if (stock?.[drink] != null) stock[drink]--
  delete o.heldTeaLimit
  expire(s, id)
  o.changedTea = o.drink
  o.drink = drink
  o.amended = true
  o.note = '换茉莉 · 少收 ¥1 · 糖冰小料照旧'
  enqueue(s, o)
  s.ledger.changedTea = (s.ledger.changedTea || 0) + 1
  return '#' + id + ' ' + o.note + ' · 重打新签，取餐时间不变'
}
// A request is optional and expires when the ticket leaves the printer.
export function asking(s, o) {
  if (
    !o?.askIce ||
    !o.ice ||
    o.rejected ||
    o.amended ||
    o.qty !== 1 ||
    o.items ||
    o.riderAt != null ||
    o.pickupAt != null ||
    o.admin
  )
    return false
  const age = s.time - o.start
  return (
    age >= 3 &&
    age < 30 &&
    s.printer.roll.some((l) => l.id === o.id && l.at <= s.time)
  )
}
// A successful first visit can bring a second drink, not a second visit.
// Keep the original paper even if it is already attached to a cup.
export function wantsExtra(s, o) {
  const b = s.book
  return !!(
    o?.admin &&
    o.qty === 1 &&
    o.drink === 'melon' &&
    o.ice &&
    !o.items &&
    !o.rejected &&
    b.visits === 1 &&
    b.office?.good &&
    b.office.previous === 1 &&
    s.time >= o.start + 2 &&
    s.time < o.start + 45 &&
    !b.off?.melon &&
    b.remaining?.melon !== 0 &&
    (!b.limit || outstanding(b) < b.limit)
  )
}
export function addExtra(s, id, h) {
  if (s.hands[h]) return '空手确认加杯'
  const o = line(s)[0]
  if (o?.id !== id || !wantsExtra(s, o)) return '窗口或余量有变，按现签做'
  const first = { drink: o.drink, sugar: o.sugar, ice: true }
  o.items = [first, { ...first, ice: false }]
  o.colleague = true
  o.qty = o.left = 2
  o.note = '同事加单 · 1 号正常冰，2 号去冰'
  reserveDaily(s.book, { drink: o.drink, qty: 1 })
  enqueue(s, o, new Set([1]))
  return '#' + id + ' 加一杯去冰 · 原签留着，取餐时间不变'
}
export function changeIce(s, id, h) {
  if (s.hands[h]) return '空手确认改冰'
  const o = line(s)[0]
  if (!o || o.id !== id || !asking(s, o)) return '窗口或杯签有变，按现签做'
  expire(s, id)
  o.amended = true
  o.ice = false
  o.note = '窗口改去冰 · 按新签做'
  enqueue(s, o)
  s.ledger.changedIce = (s.ledger.changedIce ?? 0) + 1
  return '#' + id + ' 改去冰 · 新签重打，取餐时间不变'
}
export function request(s, o) {
  if (!o) return '窗口没人'
  if (wantsExtra(s, o)) return '#' + o.id + ' 小叶 · 同事也要，能再加杯去冰的？'
  if (o.colleague && !o.rejected && waited(s, o) < 0.5)
    return (
      '#' +
      o.id +
      ' 小叶 · ' +
      (o.left === 2
        ? '我的正常冰，她的去冰'
        : o.items[0].done
          ? '还差同事的去冰'
          : '还差我的正常冰')
    )
  if (teaSwap(s, o)) return '#' + o.id + ' ' + o.guest + ' · 红茶要等？换茉莉省一块行吗？'
  if (o.changedTea && !o.rejected) return '#' + o.id + ' ' + o.guest + ' · ' + o.note
  if (sugarCup(s, o))
    return (
      '#' +
      o.id +
      ' ' +
      o.guest +
      (o.askSugar ? ' · 能改半糖吗？' : ' · 能不另加糖吗？')
    )
  if (o.changedSugar && !o.rejected)
    return '#' + o.id + ' ' + o.guest + ' · ' + o.note
  if (asking(s, o)) return '#' + o.id + ' ' + o.guest + ' · 能改去冰吗？'
  if (o.amended && !o.changedSugar && !o.rejected && waited(s, o) < 0.5)
    return '#' + o.id + ' ' + o.guest + ' · 改去冰了，谢谢！'
  if (bulk(o)) {
    const job = schedule(s).find((j) => j.order === o)
    if (job)
      return (
        '#' +
        o.id +
        ' ' +
        o.guest +
        ' · ' +
        job.key +
        '核单中 · 还差' +
        o.left +
        '杯'
      )
  }
  if (o.pickupAt != null) {
    for (const [key, bag] of Object.entries(s.bays)) {
      if (bag?.cups[0]?.label?.id !== o.id) continue
      const status = bag.problem
        ? '请查袋'
        : bag.cups.length === o.left
          ? '核单中'
          : '还差' + (o.left - bag.cups.length) + '杯'
      return '#' + o.id + ' ' + o.guest + ' · ' + key + status
    }
  }
  const wait = waited(s, o)
  if (o.admin && o.retry && !o.rejected && wait < 0.5)
    return '#' + o.id + ' 小叶 · ' + ({
      '取消': '这回可别少了啊。',
      '退过杯': '这次帮我对一下签。',
      '久等': '我得赶回去开会。',
      '卫生': '上次那几只飞虫呢？',
      '化冰': '冰最后再下，行吗？',
    })[o.retry.outcome]
  const call =
    wait >= 0.75
      ? '要迟到了！'
      : o.rejected
        ? '这杯得重做'
        : o.qty > 1
          ? '还差' + o.left + '杯'
          : wait >= 0.5
            ? '到我了吗？'
            : '等茶中'
  return '#' + o.id + ' ' + o.guest + ' · ' + call
}

// The lower board is always the handoff target. The upper one relays
// the nearest deadline among people actually visible behind that target.
export function streetQueue(s) {
  const orders = line(s)
  const riders = s.book.queue.filter(
    (o) => o.riderAt != null && o.riderAt <= s.time,
  )
  orders.splice(1, 0, ...riders)
  const first = orders[0]
  const text =
    first?.riderAt != null
      ? '骑手 #' + first.id + ' · 等整袋'
      : request(s, first)
  if (s.book.waiting) orders.push(s.book.waiting)
  const urgent = orders
    .filter((o) => o !== first || o.leaveAt != null)
    .filter(
      (o) => o.leaveAt != null || o.riderAt != null || waited(s, o) >= 0.5,
    )
    .sort((a, b) => (a.leaveAt ?? a.due) - (b.leaveAt ?? b.due))[0]
  let call = ''
  if (urgent) {
    const left = Math.max(0, Math.ceil((urgent.leaveAt ?? urgent.due) - s.time))
    if (urgent.leaveAt != null) call = '队尾候补 · 再等 ' + left + ' 秒'
    else if (urgent.riderAt != null)
      call = '骑手 #' + urgent.id + ' · 剩 ' + left + ' 秒取袋'
    else call = '#' + urgent.id + ' ' + urgent.guest + ' · ' + left + ' 秒后走'
  }
  return { orders, text, call }
}

export function receivedItem(held, atWindow) {
  return held.tool === '打包袋'
    ? {
        bag: held.cups.length,
        ...(atWindow && { atWindow }),
        ...(held.coldUntil != null && { coldUntil: held.coldUntil }),
        ...(held.sealed && { sealed: true }),
        ...(held.straws && { straws: held.straws }),
        contents: packedContents(held),
        caps: packedCaps(held),
      }
    : {
        fruit: !!held.fruit,
        milk: !!held.milk,
        pearls: !!held.pearls,
        label: { ...held.label },
        ...(atWindow && { atWindow }),
      }
}
// Only the last physical handoff leaves the queue. Never issue a prop
// for a timeout, a rejected cup, or a batch already collected earlier.
export function leaveWithTea(s, o, held, bay, atWindow = false) {
  const departures = (s.book.departures ??= [])
  departures.push({
    day: s.day,
    id: o.id,
    at: s.time,
    guest: o.guest,
    start: o.start,
    ...(o.admin && { admin: true }),
    ...(o.riderAt != null
      ? { riderAt: o.riderAt }
      : { place: line(s).indexOf(o) }),
    ...(bay && { bay }),
    ...receivedItem(held, atWindow),
    ...(atWindow && !held.tool && { reply: farewell(s, o) }),
    ...((o.sawFlies || o.melted || s.time > waitDeadline(o)) && { unhappy: true }),
    ...(o.firstCarry && { firstCarry: o.firstCarry }),
  })
  if (departures.length > 6) departures.shift()
}
export function carriedOut(s, id) {
  return s.book.departures?.find(
    (d) =>
      d.day === s.day && d.id === id && s.time >= d.at && s.time - d.at < 3,
  )
}

const tripSpan = 1.65
export function clearRunners(book, now) {
  const trips = book.runners
  if (!trips) return
  while (trips.length && now - trips[0].at >= tripSpan) trips.shift()
  if (!trips.length) delete book.runners
}

// Only accepted partial deliveries belong here. Sale history stays independent
// of the number of models available for simultaneous on-screen departures.
export function sendRunner(s, order, held, atWindow, handoff, paid) {
  clearRunners(s.book, s.time)
  const trips = (s.book.runners ??= [])
  const item = receivedItem(held, atWindow)
  const previous = item.label && trips.findLast(t => t.id === order.id)
  const pair = previous?.item.label && !previous.item.pair && s.time - previous.at <= 0.45
  let lane
  if (pair) {
    lane = previous.lane
    trips.splice(trips.indexOf(previous), 1)
    item.pair = previous.item
  } else {
    lane = runnerPlaces.findIndex((_, i) => !trips.some(t => t.lane === i))
    if (lane < 0) lane = trips.shift().lane
  }
  if (item.label || item.atWindow) Object.assign(item, { id: order.id, at: s.time })
  if (item.bag) item.bay = handoff.via
  trips.push({
    lane, id: order.id, at: s.time, item,
    text: '#' + order.id + ' ' + handoff.via + ' · 已收 ' + paid + '/' + order.qty + ' 杯',
  })
}

export function runnerTrips(s) {
  if (s.phase === 'closed') return []
  const slots = []
  for (const t of s.book.runners ?? []) {
    const age = s.time - t.at
    if (age >= 0 && age < tripSpan) slots[t.lane] = { ...t.item, age, text: t.text }
  }
  return slots
}

// Older saves carry only the most recent item on each group receipt.
function legacyRelay(s) {
  let recent
  for (const [id, group] of Object.entries(s.ledger.groups ?? {})) {
    const { last, paid, qty } = group
    if (!last || paid >= qty) continue
    const single = last.via === '手递杯'
    if (single && !group.single?.label) continue
    const age = s.time - last.at
    if (age >= 0 && age < tripSpan && (!recent || age < recent.age))
      recent = {
        age,
        ...(single ? {
          ...group.single,
          ...(group.firstSingle && { pair: group.firstSingle }),
          id: group.single.label.id,
          at: last.at,
        } : {
          bag: last.numbers.length,
          bay: last.via,
          contents: group.contents,
          ...(group.caps && { caps: group.caps }),
        }),
        text: '#' + id + ' ' + last.via + ' · 已收 ' + paid + '/' + qty + ' 杯',
      }
  }
  return recent
}

export function relay(s, trips = runnerTrips(s), approaching = approachingHelper(s)) {
  if (s.phase === 'closed') return
  if (s.book.runners) {
    for (let i = s.book.runners.length - 1; i >= 0; i--) {
      const { id, lane } = s.book.runners[i]
      const group = s.ledger.groups?.[id]
      if (trips[lane] && group?.paid < group?.qty) return trips[lane]
    }
  } else {
    const recent = legacyRelay(s)
    if (recent) return recent
  }
  return approaching
}

export function approachingHelper(s) {
  if (s.phase === 'closed') return
  const job = schedule(s).find(
    (j) => bulk(j.order) && j.order.left > s.bays[j.key].cups.length,
  )
  if (job && job.at - s.time <= 1.35) return { age: s.time - job.at }
}

// The collection sign never changes the person at the head of the line.
export function collectionNotice(s, expected) {
  const last = s.book.departures?.at(-1)
  if (
    last?.day === s.day &&
    last.bay &&
    s.time >= last.at &&
    s.time - last.at < 1.8
  )
    return last.guest + ' · ' + last.bay + '已取 ' + last.bag + '杯'
  if (!expected) return
  const job = schedule(s).find((j) => j.order === expected)
  return (
    expected.guest + ' · ' + (job ? job.key + '待取' : '来取 #' + expected.id)
  )
}

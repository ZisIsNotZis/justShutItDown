import { waitDeadline, collectionClock } from './wait-deadline.js'
// One line per named neighbourhood regular and day, bounded by the receipt
// window. No inference from streaks, preferences or uncollected orders.
export const tableEvent = '街坊拼桌'

export function keepRegular(s, order, good) {
  if (!s.calls?.plaque?.served || s.ledger.legacy || order.event || order.admin)
    return
  const visits = (s.ledger.regulars ??= {})
  const mark = { id: order.id, good }
  visits[order.guest] = mark
  if (!good) return
  const line = order.items?.[0] ?? order
  mark.line = {
    drink: line.drink ?? 'melon',
    sugar: line.sugar ?? 0,
    ice: !!line.ice,
    ...(line.extraPearls && { extraPearls: true }),
  }
}

// A bad visit breaks that neighbour's run. A successful table spends its
// invitations, even when the group ordered the exact same drink twice.
export function tableGuests(s) {
  const through = s.phase === 'closed' ? s.day : s.day - 1
  // Bookings use yesterday's slips. Ordinary sales on table day begin
  // the next cycle, regardless of which bag the runner picked up first.
  const since = Math.max(through - 7, (s.calls.table?.day ?? 1) - 1)
  const visits = new Map()
  const stopped = new Set()
  for (const d of s.history) {
    if (d.day <= since) break
    if (d.day > through || d.legacy) continue
    for (const [guest, v] of Object.entries(d.regulars ?? {})) {
      if (stopped.has(guest)) continue
      if (!v.good) {
        stopped.add(guest)
        continue
      }
      const rows = visits.get(guest) ?? []
      rows.push({ ...v, day: d.day })
      visits.set(guest, rows)
      if (rows.length === 2) stopped.add(guest)
    }
  }
  return [...visits].map(([guest, rows]) => ({ guest, rows: rows.reverse() }))
}

export function tableHint(s) {
  if (s.ledger.table) return s.ledger.table.quote
  if (s.phase !== 'prep') {
    const order = s.book.queue.find((o) => o.event === tableEvent)
    if (order)
      return '拼桌余 ' + order.left + ' 杯 · ' + collectionClock(order, s.time)
    return '拼桌看近七天 · 两位街坊各两天好评，次晨点匾'
  }
  if (s.book.host)
    return (
      '街坊拼桌 ' + s.book.host.party.length + ' 杯 · Tab 核对，空手右键取消'
    )
  const n = tableGuests(s).filter((g) => g.rows.length === 2).length
  return n >= 2
    ? '空手左键约街坊拼桌 · ' + n + ' 袋 ' + n * 4 + ' 杯，Tab 看口味'
    : '街坊拼桌 · 近七天各两天好评，已有 ' + n + '/2 人 · B ↑ 查回头票'
}

export function bookTable(s) {
  const guests = tableGuests(s).filter((g) => g.rows.length === 2)
  if (guests.length < 2) return
  s.book.host = {
    event: tableEvent,
    back: s.day,
    copies: 1,
    reservedFrom: guests[0].rows[1].id,
    guests: guests.map(({ guest, rows }) => ({
      guest,
      days: rows.map((v) => v.day),
      ids: rows.map((v) => v.id),
    })),
    party: guests.flatMap(({ rows }) =>
      rows.flatMap(({ line }) => [{ ...line }, { ...line }]),
    ),
  }
}

export function tableSlips(plan, items, describe) {
  return plan.guests.flatMap(({ guest, days }, i) => {
    const lines = items
      .slice(i * 4, i * 4 + 4)
      .flatMap((line, j) =>
        line.done ? [] : [i * 4 + j + 1 + '号 ' + describe(line)],
      )
    return lines.length
      ? [guest + ' · 第' + days.join('、') + '天\n' + lines.join('、')]
      : []
  })
}

export function tableReceipt(s, o) {
  const paid = o.qty - o.left
  const guests = o.guests.map((g, i) => {
    const paidLines = o.items
      .slice(i * 4, i * 4 + 4)
      .filter((line) => line.done)
    return {
      ...g,
      paid: paidLines.length,
      cents: paidLines.reduce((total, line) => total + line.tableCents, 0),
    }
  })
  return {
    day: s.day,
    id: o.id,
    guests,
    paid,
    margin: Math.floor(waitDeadline(o) - s.time),
    waiting: Math.max(0, Math.round(s.time - o.pickupAt)),
  }
}

export function finishTable(s, o, good) {
  const receipt = tableReceipt(s, o)
  const { guests, paid } = receipt
  const quote = o.left
    ? '拿到 ' + paid + ' 杯，剩下的不用做了。下次再凑桌。'
    : o.rejected
      ? '老口味都能做错，老客人可记得比你清楚。'
      : o.sawFlies
        ? '街坊都来了。果蝇谁叫的？'
        : o.melted
          ? '拼桌拼的是人，冰都拼成水了。'
          : !good
            ? '最后一袋迟了 ' +
              -receipt.margin +
              ' 秒。茶我照付，再攒桌的事缓缓。'
            : s.calls.table
              ? '又凑了 ' +
                guests.length +
                ' 袋茶。上回 ' +
                s.calls.table.paid +
                ' 杯，这回 ' +
                paid +
                ' 杯。你留的那几张小票，比我的直播管用。'
              : guests[0].guest +
                '今天带了三个人。你问我去哪儿找客人？这不，人家自己带来了。'
  s.ledger.table = { ...receipt, good, quote }
  if (good) {
    s.calls.table = {
      ...s.ledger.table,
      count: (s.calls.table?.count ?? 0) + 1,
    }
  }
  return quote
}

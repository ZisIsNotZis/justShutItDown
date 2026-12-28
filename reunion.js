import { bookTable, tableHint } from './regular-table.js'
// Keep only real paid combinations. Reserve three places for distinct
// drinks and a fourth for the first repeat, without copying any labels.
export function rememberTaste(s, line) {
  const board = s.calls?.plaque
  if (!s.ledger.street && (!board || board.bags?.length === 2)) return
  const tray = (s.ledger.tastes ??= [])
  const drink = line.drink ?? 'melon'
  if (tray.length === 4) return
  const kinds = new Set(tray.map((x) => x.drink))
  if (kinds.has(drink) && kinds.size < tray.length) return
  tray.push({
    drink,
    ice: !!line.ice,
    sugar: line.sugar ?? 0,
    ...(line.extraPearls && { extraPearls: true }),
  })
}

export function keepTastes(board, d) {
  if (!board || d.tastes?.length !== 4 || d.legacy) return
  const bags = (board.bags ??= [])
  if (bags.length < 2 && !bags.some((b) => b.day === d.day))
    bags.push({ day: d.day, lines: d.tastes })
}

export const hostName = '梁叔'
export const reunion = '挂匾酒'
export function hostHint(s) {
  const board = s.calls?.plaque
  if (!board) return '等梁叔题匾'
  if (s.ledger.hostMissed) return s.ledger.hostMissed
  if (board.served) return tableHint(s)
  if (s.ledger.reunion) return s.ledger.reunion.quote
  const bags = board.bags
  if (bags?.length !== 2)
    return (
      '旧票没写口味 · 再做 ' +
      (2 - (bags?.length ?? 0)) +
      ' 天街坊单，每天至少四杯三款'
    )
  if (s.phase !== 'prep')
    return s.book.queue.some((o) => o.event === reunion)
      ? '梁叔在等两袋茶 · Tab 看杯号'
      : '下次开门前点匾请梁叔来喝茶'
  if (s.book.host) return '挂匾酒八杯 · Tab 看口味 · 空手右键取消'
  return (
    '梁叔请客 · 照第' +
    bags[0].day +
    '天和第' +
    bags[1].day +
    '天的签各做四杯 · 空手左键约今天'
  )
}

export function hostAction(s, h) {
  const board = s.calls?.plaque
  if (!board || s.phase !== 'prep' || (!board.served && board.bags?.length !== 2))
    return hostHint(s)
  if (s.hands[h]) return '空手点匾回话'
  if (h === 1) {
    if (!s.book.host) return hostHint(s)
    delete s.book.host
    return '梁叔：行，哪天有空再约。'
  }
  if (board.served) {
    if (!s.book.host) bookTable(s)
    return hostHint(s)
  }
  if (!s.book.host)
    s.book.host = {
      reservedFrom: board.last.day,
      back: s.day,
      event: reunion,
      copies: 1,
      party: board.bags.flatMap((b) => b.lines.map((l) => ({ ...l }))),
    }
  return hostHint(s)
}

export function finishReunion(s, o, good) {
  const quote = o.left
    ? '剩下那 ' + o.left + ' 杯就别做了。改天再请。'
    : o.rejected
      ? '我带了八张嘴，你还给我带了返工。下次再约。'
      : o.sawFlies
        ? '我请的街坊，谁请的果蝇？'
        : o.melted
          ? '冰化了。光顾着赶第二袋，头一袋放多久了？'
          : !good
            ? '茶齐了。我在门口站得都快成第二块匾了。'
            : '当年我叫你关店。今天我站你门口，挨个问街坊喝什么。'
  const receipt = { day: s.day, id: o.id, paid: o.qty - o.left, good, quote }
  s.ledger.reunion = receipt
  if (good) s.calls.plaque.served = receipt
  return quote
}

// Reuse the serial numbers from opening through partial handoffs.
// The dates are a packing suggestion, never a restriction on handoff order.
export function guestSlips(board, items, describe) {
  return board.bags.flatMap(({ day }, i) => {
    const cups = items
      .slice(i * 4, i * 4 + 4)
      .flatMap((line, j) =>
        line.done ? [] : [i * 4 + j + 1 + '号 ' + describe(line)],
      )
    return cups.length ? ['第' + day + '天 · ' + cups.join('、')] : []
  })
}

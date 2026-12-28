import { loseFruit } from './fruit-loss.js'
import { yieldOf } from './melon-lots.js'
import { allHands } from './hands.js'
// Bin graduations, not weights. A melon's peel occupies two marks.
export const binLimit = 12
export function emptyBin() {
  return { peels: 0, tea: 0 }
}
export function fruitWaste(b) {
  return b.peels + (b.lemons || 0)
}
export function fill(b) {
  return b.peels * 2 + b.tea + (b.lemons || 0)
}
// Catch the last single-trip opportunity. Even a small melon uses two marks.
export function lastLiner(s) {
  const n = s.prep.rinds
  const total = fill(s.bin) + 2 * n
  return n > 0 && n < 4 && total <= binLimit && total + 2 > binLimit
}
export function linerHint(s) {
  const n = s.prep.rinds
  if (!n) return ''
  const total = fill(s.bin) + 2 * n
  if (total > binLimit) return '一袋装不下 · 先扎袋，再清皮'
  if (n === 4) return '皮桶满了 · 清皮后一起扎袋'
  if (n !== 3 && !lastLiner(s)) return ''
  return (
    (total + 2 > binLimit ? '再切一颗得跑两趟' : '再切一颗皮桶就满') +
    ' · 现在清皮能合一袋'
  )
}
// A call follows the two physical batches. Replacing a liner removes its
// request even when the other player beat the worker to the bag.
function collector(s) {
  for (const w of [s.prepper, s.staff]) if (w?.collection) return w
  return s.prepper?.active
    ? s.prepper
    : s.staff?.active
      ? s.staff
      : (s.prepper ?? s.staff)
}
// Move only the outstanding request. A tied bag, dirty hand or unfinished
// delivery belongs to the person holding it, even during a break.
function relief(s, w) {
  if (!w?.collection || w.active) return
  const other = w === s.staff ? s.prepper : s.staff
  if (other?.active && !other.collection) return other
}
function takeOver(w, next) {
  next.collection = w.collection
  delete w.collection
}
export function resumeCleanup(s) {
  if (s.prepper?.autoClean && relief(s, s.staff) === s.prepper)
    takeOver(s.staff, s.prepper)
}
export function callCleanup(s) {
  const w = collector(s)
  const name = w === s.staff ? '阿满' : '小禾'
  if (!w) return '先请阿满或小禾，才能喊人清运'
  const next = relief(s, w)
  if (next) {
    takeOver(w, next)
    return (
      (next === s.staff ? '阿满' : '小禾') +
      '：' +
      name +
      '歇着，剩下的我来收。'
    )
  }
  if (!w.active && w === s.staff) return '阿满在休息 · 点排班牌复工'
  if (!w.active) return '小禾在休息 · 点瓜台排班牌复工'
  if (w.collection) return name + '：听见啦，这趟我来。'
  if (!s.prep.rinds && !fill(s.bin))
    return w.hands[0]?.tool === '厨余袋'
      ? name + '：袋子在我手上。'
      : '皮桶和厨余桶都空着'
  w.collection = { rinds: !!s.prep.rinds, bin: !!fill(s.bin) }
  return w.hands.some(Boolean)
    ? name + '：手上的放好就来清。'
    : name + '：这趟厨余我来送。'
}

export function collectionHint(s) {
  const w = collector(s)
  const name = w === s.staff ? '阿满' : '小禾'
  if (!w) return ''
  const next = relief(s, w)
  if (next)
    return (
      name +
      '休息中 · G 让' +
      (next === s.staff ? '阿满' : '小禾') +
      '接手剩余清运'
    )
  if (w.hands[0]?.tool === '厨余袋') return name + ' · 正送厨余'
  if (w.collection)
    return w.active
      ? name + ' · 已接清运，' + w.task
      : '清运暂停 · 让' + name + '复工'
  if (!w.active || (!s.prep.rinds && !fill(s.bin))) return ''
  if (w === s.staff) return 'G 喊阿满清这趟厨余 · 先做完手里这杯'
  return w.autoClean
    ? '小禾负责清运 · Shift+G 撤分工'
    : 'G 喊小禾清这趟厨余 · Shift+G 常清'
}

export function deposit(s, key, n) {
  if (fill(s.bin) + n * (key === 'peels' ? 2 : 1) > binLimit) return false
  if (key === 'peels' && n)
    s.bin.rindAt = Math.min(s.bin.rindAt ?? Infinity, s.prep.rindAt ?? s.time)
  const worker = collector(s)
  if (key === 'peels' && worker?.collection?.rinds) {
    worker.collection = { rinds: false, bin: true }
  }
  if (key === 'lemons' && n)
    s.bin.rindAt = Math.min(s.bin.rindAt ?? Infinity, s.time)
  s.bin[key] = (s.bin[key] || 0) + n
  return true
}
export function binTask(s) {
  if (allHands(s).some((c) => c?.tool === '厨余袋')) return '厨余袋送后场'
  if (s.bin && fill(s.bin)) return '左端扎袋倒厨余'
}
export function wasteAction(s, id, h) {
  const item = s.hands[h]
  if (id === '厨余桶' && item?.tool === '整瓜') {
    if (
      !(item.through < s.day) &&
      (s.supply.stock < 2 || !(s.supply.spare >= 2))
    )
      return '整瓜还能存，放回前筐或后门收货台下层'
    loseFruit(
      s.ledger,
      item.through < s.day ? 'expired' : 'full',
      yieldOf(item),
    )
    s.prep.discarded += yieldOf(item)
    s.hands[h] = null
    s.clean.hands[h] = true
    return item.mini ? '小瓜报废两份 · 去洗手' : '整瓜报废五份 · 去洗手'
  }
  if (item?.tool === '厨余袋' || (id === '厨余桶' && item?.tool === '湿茶包')) {
    if (id !== '厨余桶') return '拿到清洗站背后的绿桶'
    const log = (s.ledger.trash ??= { bags: 0, ...emptyBin() })
    if (item.tool === '湿茶包') log.tea++
    else {
      log.bags++
      log.peels += item.peels
      log.tea += item.tea
      if (item.lemons) log.lemons = (log.lemons || 0) + item.lemons
    }
    s.hands[h] = null
    s.clean.hands[h] = true
    return '厨余已投放 · 记得洗手'
  }
  if (id === '厨余桶') return '前台左端先扎袋，再拿来投放'
  if (item) return '空手取走厨余袋'
  const count = fill(s.bin)
  if (!count) return '桶是空的'
  s.hands[h] = { tool: '厨余袋', count, ...s.bin }
  s.clean.hands[h] = true
  const worker = collector(s)
  if (worker?.collection) {
    if (worker.collection.rinds) worker.collection.bin = false
    else delete worker.collection
  }
  s.bin = emptyBin()
  return '已扎袋换新袋 · 送到清洗站背后的绿桶'
}

// Elapsed shop seconds for feedback and intervention, not food safety limits.
// Both containers empty in one action, so the oldest rind represents the batch.
export const rindWarning = 150,
  flyDelay = 210,
  noticeDelay = 8
export function rindAge(s) {
  const first = Math.min(
    s.prep.rinds ? (s.prep.rindAt ?? Infinity) : Infinity,
    fruitWaste(s.bin) ? (s.bin.rindAt ?? Infinity) : Infinity,
  )
  return s.time - first
}
export function rindHint(s) {
  const age = rindAge(s)
  if (age < rindWarning) return ''
  return (
    (age >= flyDelay
      ? '果蝇围上来了'
      : !s.prep.rinds && !s.bin.peels
        ? '废柠檬有味了'
        : '瓜皮有味了') +
    ' · ' +
    (!s.prep.rinds || fill(s.bin) + s.prep.rinds * 2 > binLimit
      ? '先扎袋送后场'
      : '清果皮后扎袋')
  )
}

// Snapshot the oldest physical batch before it can move or be discarded.
export function witness(s, o) {
  if (o.sawFlies) return
  o.sawFlies = true
  const first = s.ledger.witness
  if (first?.orders) first.orders++
  // Retain the organiser's own sighting even if a walk-in spoke first.
  if (first && !o.admin) return
  const p = s.prep,
    b = s.bin,
    w = s.staff?.collection ? s.staff : s.prepper
  const bin = fruitWaste(b) && (!p.rinds || b.rindAt <= p.rindAt)
  const record = {
    id: o.id,
    guest: o.guest,
    ...(o.admin ? { admin: true } : {}),
    at: s.time,
    since: bin ? b.rindAt : p.rindAt,
    source: bin
      ? '厨余桶' + (b.peels ? ' · 瓜皮' : '') + (b.lemons ? ' · 废柠檬' : '')
      : '皮桶 · 瓜皮',
    assignment:
      w && w === s.staff
        ? w.active
          ? '已喊阿满清运'
          : '阿满休息中'
        : !w
          ? '未请小禾'
          : !w.active
            ? '小禾休息中'
            : w.collection
              ? '已喊小禾清运'
              : w.autoClean
                ? '小禾负责清运'
                : '自己清运',
    worker: w?.active ? (w === s.staff ? '阿满' : '小禾') : null,
    task: w?.active ? w.task : null,
  }
  if (!first) s.ledger.witness = { ...record, orders: 1 }
  else first.office = record
}

export function reviewCleanup(log, d) {
  if (d.witness) {
    log.cleanupDue = { day: d.day, cups: d.cups, century: d.contracts >= 100 }
    return
  }
  const due = log.cleanupDue
  if (
    !due ||
    d.day <= due.day ||
    !d.cups ||
    (due.century ? !(d.contracts >= 100) : d.cups < due.cups) ||
    !(d.trash?.peels || d.trash?.lemons) ||
    d.errors ||
    d.missed ||
    d.reputation?.卫生 ||
    d.spilled ||
    d.net <= 0
  )
    return
  d.cleanupQuote =
    '第' +
    due.day +
    '天卖了' +
    due.cups +
    '杯，还有人盯着果蝇看。' +
    (due.century ? '今天又接了百杯大单。' : '') +
    '全天交了' +
    d.cups +
    '杯，一杯没跑，也没人看见果蝇。' +
    (d.prepper?.bags ? '小禾送了' + d.prepper.bags + '袋厨余，这句夸她。' : '')
  log.cleanupWin = { day: d.day, quote: d.cleanupQuote }
  delete log.cleanupDue
}

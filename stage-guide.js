import { schoolParty } from './school-party.js'
import { fruitDocked } from './layout.js'
import { availableCups } from './cup-stock.js'
import { fruitBlock } from './prep.js'
import { fruitTicket, sweepTicket } from './sweep-ticket.js'
import { bulk } from './pickup.js'
import { readyStrip } from './labels.js'
import { locked, rimReady, singleWashDue, washLead } from './press.js'
import { citrusWait, staleCitrus, rackReady } from './citrus-prep.js'
import { mainSocket } from './wash-station.js'
import { readyReserve } from './reserve.js'
import { jugCapacity, returningPump, fillRate, jugWait } from './jug.js'
import { cupExpired, fruitExpired } from './freshness.js'
import { recipe, volume } from './drinks.js'

export function stageOrder(o) {
  return (
    (o?.qty >= 2 && o.qty <= 4) ||
    schoolParty(o) ||
    (bulk(o) && o.drink === 'melon' && !o.items)
  )
}

// The two rows share the same physical tools. Only plan a full sweep into
// free space. A partial sweep resumes at its next pad even after a save.
export function blank(c) {
  return c && !c.tool && !c.lid && !c.stale && !c.tainted && !volume(c)
}
function available(s, i) {
  return !s.slots[i] && !locked(s, i) && !s.shaker?.jobs[i]
}
function clear(s, start, n) {
  for (let i = start; i < start + n; i++) if (!available(s, i)) return false
  return true
}
export function inPlannedRow(order, stage, i) {
  if (!stage || !stageOrder(order)) return false
  const start = stage === 'left' ? 3 : 8
  return i >= start && i < start + rowSize(order)
}
export function rowSize(order) {
  return order.left >= 2 && order.left < 5 ? order.left : 5
}
function ready(s, order) {
  const strip = readyStrip(s)
  return (
    strip.length === rowSize(order) &&
    strip.every((l) => !l.void && !l.remake && l.id === order.id)
  )
}
export function startRow(s, order, stage, handedOff) {
  if (
    !stage ||
    !stageOrder(order) ||
    s.partner ||
    availableCups(s) < rowSize(order) ||
    s.hands.some(Boolean) ||
    s.slots.some((c, i) => c?.label?.id === order.id && !handedOff?.(c, i))
  )
    return false
  return clear(s, stage === 'left' ? 3 : 8, rowSize(order)) && ready(s, order)
}
export function rowStep(s, order, stage) {
  if (!stage || !stageOrder(order) || s.partner) return
  const stack = s.hands.findIndex((c) => c?.tool === '五连杯')
  const paper = s.hands.findIndex((c) => c?.tool === '标签')
  if (stack < 0 && paper < 0) return
  const end = stage === 'left' ? 8 : 13
  const side = stage === 'left' ? '左排' : '右排'
  const n = s.hands[stack]?.count ?? 0
  const pads = Array.from({ length: rowSize(order) }, (_, i) => end - 5 + i)
  const empty = pads.filter((i) => available(s, i))
  if (empty.length < n) return
  if (paper < 0) {
    if (
      n === 5 &&
      rowSize(order) === 5 &&
      !s.hands[1 - stack] &&
      ready(s, order)
    )
      return [
        '标签机',
        (stack ? '左键' : '右键') + '撕五张连签，去' + side + '一起贴',
      ]
    return
  }
  const labels = s.hands[paper]
  if (!labels.strip.every((l) => !l.void && !l.remake && l.id === order.id))
    return
  if (
    stack < 0 &&
    labels.count === rowSize(order) &&
    availableCups(s) >= labels.count &&
    empty.length === labels.count &&
    !s.hands[1 - paper]
  )
    return [
      '五连杯',
      (paper ? '左键' : '右键') +
        (labels.count < 5
          ? '点五连杯，按签只取 ' + labels.count + ' 杯'
          : '取五连杯，去' + side + '一起贴'),
    ]
  if (labels.count > n) {
    const missed = pads.find(
      (i) =>
        blank(s.slots[i]) &&
        !s.slots[i].label &&
        !locked(s, i) &&
        !s.shaker?.jobs[i],
    )
    if (missed != null)
      return [missed, (paper ? '右键' : '左键') + '补贴刚放下的杯子']
  }
  if (n && labels.count === n)
    return [empty[0], side + '按住双键向右扫，边排边贴 · 还剩 ' + n + ' 杯']
}

// Leave the manual two-minute buffer unless an unobstructed pump row
// has enough tea and a staffed receiving lane. Allow two 30 s cycles for
// filling, transferring and sealing. Actual expiry is still checked per cup.
function fruitLead(s, stage, order) {
  const pot = s.jug?.dock
  if (
    stage !== 'left' ||
    !order.admin ||
    s.book.accepting ||
    s.book.queue.length !== 1 ||
    !s.staff?.active ||
    ![0, 3].includes(s.staff.assignment ?? 0) ||
    !s.press?.pump ||
    s.press.stage !== 'idle' ||
    !s.auto ||
    !pot ||
    s.slots.slice(8, 13).some(Boolean) ||
    (order.ice && s.ice.bin < 5)
  )
    return 120
  const deadline = s.time + 60
  if (cupExpired(s, pot, deadline)) return 120
  if (pot.tea >= jugCapacity - 1e-7) return 60
  return s.teaDate > deadline && s.tea + pot.tea >= jugCapacity - 1e-7 ? 60 : 120
}

// Lay out fruit only for a full row of matching fresh blanks. After the
// first tip, resume from the actual remaining cups and portion dates.
export function fruitRow(s, order, stage) {
  if (
    !stage ||
    s.partner ||
    !stageOrder(order) ||
    order.items ||
    order.drink !== 'melon' ||
    s.open ||
    s.slots[1] ||
    s.clean.hands.some(Boolean)
  )
    return
  const start = stage === 'left' ? 3 : 8
  const basin = s.hands.findIndex((c) => c?.tool === '瓜盆')
  const tray = s.hands[basin]
  if (tray?.catchTray || s.hands.some((c) => c && c !== tray)) return
  const pads = []
  for (let i = start; i < start + 5; i++) {
    const c = s.slots[i]
    if (
      c?.label?.id !== order.id ||
      c.label.drink !== 'melon' ||
      !blank(c) ||
      locked(s, i) ||
      s.shaker?.jobs[i] ||
      !fruitTicket(s, c)
    )
      continue
    pads.push(i)
  }
  if (!tray) {
    if (
      pads.length === 5 &&
      fruitDocked(s) &&
      s.melon >= 5 &&
      s.fruitDates[0] > s.time + fruitLead(s, stage, order)
    )
      return ['瓜盆', '左键端五份瓜，沿刚贴好的杯排扫一趟']
  } else if (
    pads.length &&
    tray.count &&
    !fruitBlock(s, basin, s.slots[pads[0]], pads[0])
  ) {
    return [
      pads[0],
      'Shift + ' +
        (basin ? '右键' : '左键') +
        '按住向右扫，按签加瓜 · 还差 ' +
        pads.length +
        ' 杯',
    ]
  }
}

// A single order may borrow the first pad. The start button scans the
// entire rail, so never recommend it beside another work in progress.
export function singlePressOrder(s, order) {
  if (!s.press || s.partner || order?.qty !== 1) return false
  const line = order.items?.[0] ?? order
  const r = recipe(line)
  return !!(
    r &&
    !r.blended &&
    !r.layered &&
    (r.lemon ? s.press.rim && line.ice : r.fruit)
  )
}
export function singlePressStep(s, order) {
  const p = s.press
  if (
    !singlePressOrder(s, order) ||
    s.open ||
    s.slots[1] ||
    s.clean.hands.some(Boolean) ||
    s.slots.slice(4, 8).some(Boolean)
  )
    return
  const h = s.hands.findIndex(Boolean)
  const c = h < 0 ? s.slots[3] : s.hands[h]
  if (
    !c ||
    c.label?.id !== order.id ||
    !sweepTicket(s, c) ||
    c.tea ||
    c.milk ||
    c.sugar ||
    c.pearls ||
    c.blended ||
    (h >= 0 && (s.slots[3] || s.hands[1 - h]))
  )
    return
  if (h < 0 && locked(s, 3)) return [null, '等锤头抬起再取杯']
  const r = recipe(c.label)
  const hand = h === 1 ? '右键' : '左键'
  if (r.lemon) {
    if (!rimReady(s, c)) return
    if (r.fruit && !c.fruit) {
      if (
        h >= 0 &&
        p.stage === 'idle' &&
        s.melon &&
        !fruitExpired(s) &&
        !s.clean.scoopWash &&
        s.clean.scoop !== 'held'
      )
        return ['加瓜', hand + '先放瓜，偏心锤头一次捣完瓜和柠檬']
      return
    }
  } else if (!c.fruit || c.lemon || c.ice || c.hits >= 4) return
  if (h >= 0) {
    if (p.stage === 'idle')
      return [
        3,
        hand +
          (p.trigger && !singleWashDue(s)
            ? '放左排第一格，感应后自动捣'
            : '放左排第一格，交给五杯锤'),
      ]
    return
  }
  if (p.stage === 'wash') return [null, '等锤头洗净再开机']
  if (p.stage !== 'idle') {
    if (p.index === 3 && p.stage === 'travel' && !p.stop)
      return [null, '等锤头移开，捣完就取杯']
    return
  }
  if (singleWashDue(s)) return ['洗锤头', '左键先洗锤头，洗净后再开机']
  return ['五杯锤', '左键开五杯锤，锤头移开就取杯']
}

// Leave 30 shop seconds for the row after the jug is full. A dry jug
// still carries the previous batch's deadline until it has been washed.
function rowDeadline(s, ml) {
  return s.time + 30 + (jugCapacity - ml) / fillRate
}
export function washBeforeRow(s, pot) {
  return (
    cupExpired(s, pot) || (!pot.tea && cupExpired(s, pot, rowDeadline(s, 0)))
  )
}
// Only count a batch that can reach the main tank without another person.
function reserveForRow(s, deadline) {
  const v = s.reserve
  return v &&
    v.teaDate > deadline &&
    (v.flow ||
      (s.autoFeed && !s.brew && s.steepedAt == null && readyReserve(s)))
    ? v.tea
    : 0
}
export function fillRowStep(s, staged = false) {
  const pot = s.jug?.dock
  if (
    !s.press?.pump ||
    !s.auto ||
    (s.press.linked && !returningPump(s)) ||
    s.open ||
    !pot ||
    s.jug.running ||
    pot.tea >= jugCapacity - 1e-7 ||
    s.clean.hands.some(Boolean) ||
    cupExpired(s, pot, rowDeadline(s, pot.tea))
  )
    return
  const missing = jugCapacity - pot.tea
  const deadline = rowDeadline(s, pot.tea)
  if (s.tea && !(s.teaDate > deadline)) return
  if (s.tea < missing - 1e-7) {
    // Walk-ins may take priority before the next strip is even printed.
    // Before staging, a fruit shortage can also force single-cup service.
    if (!staged && (s.book.accepting || s.melon < 5)) return
    if (s.tea + reserveForRow(s, deadline) < missing - 1e-7) return
    if (!s.tea) return staged ? [null, '等备茶流入主桶，再开大口阀'] : undefined
    if (!s.reserve.flow) return ['大口阀', '左键接完主桶尾茶，自补后再开一次']
  }
  if (pot.tea > 0)
    return [
      '大口阀',
      '左键再开大口阀，壶里还差 ' + Math.ceil(missing - 1e-7) + ' ml',
    ]
  return [
    '大口阀',
    staged ? '主桶够一排了，左键接满壶再联动' : '左键备满一壶，趁接茶排杯贴签',
  ]
}

export function rowMachine(s, order, stage, ticket) {
  const p = s.press
  if (
    !p ||
    stage !== 'left' ||
    s.partner ||
    !order ||
    s.open ||
    s.slots[1] ||
    s.hands.some(Boolean) ||
    s.clean.hands.some(Boolean)
  )
    return
  const row = s.slots.slice(3, 8)
  const index = row.findIndex(
    (c) => c?.label?.id === order.id && c.label.n === ticket?.n,
  )
  if (index < 0) return
  const c = row[index]
  if (c.lemon && p.rim) {
    if (locked(s, index + 3)) return [null, '等锤头抬起再取杯']
    if (!rimReady(s, c)) return
    if (p.stage !== 'idle') {
      if (p.stage === 'wash') return [null, '偏心锤头清洗中']
      if (p.stage !== 'home' && p.index <= index + 3)
        return [null, '等偏心锤头捣完这杯，先取先接茶']
      return
    }
    if (row.filter((x) => rimReady(s, x)).length < 2) return
    if (p.dirtyUntil != null && p.dirtyUntil <= s.time + washLead)
      return ['洗锤头', '左键先洗锤头，免得残留中途到期']
    return ['五杯锤', '左键启动偏心锤头 · 柠檬杯捣完另接茶']
  }
  if (!order.admin || order.drink !== 'melon' || order.items) return
  if (!c.fruit || !sweepTicket(s, c) || c.ice || c.milk || c.pearls || c.sugar)
    return
  if (p.stage !== 'idle') {
    if (p.stage === 'wash') return [null, '锤头冲洗中，洗好再启机']
    if (
      p.stage !== 'home' &&
      p.index <= index + 3 &&
      (c.hits < 4 || (p.linked && c.tea < 300) || locked(s, index + 3))
    )
      return [null, '等锤头移开 · 第 ' + ticket.n + ' 杯抬起就能取']
    return
  }
  if (
    c.hits >= 4 ||
    c.tea ||
    !row.every(
      (x, i) =>
        x?.label?.id === order.id &&
        sweepTicket(s, x) &&
        x.fruit &&
        !x.ice &&
        !x.milk &&
        !x.sugar &&
        !x.pearls &&
        !x.tea &&
        !s.shaker?.jobs[i + 3],
    )
  )
    return
  if (p.dirtyUntil != null && p.dirtyUntil <= s.time + washLead)
    return ['洗锤头', '左键先洗锤头，免得残留中途到期，再启机']
  const j = s.jug
  if (
    p.pump &&
    s.auto &&
    s.tea + reserveForRow(s, rowDeadline(s, 0)) >= jugCapacity - 1e-7 &&
    (!s.tea || s.teaDate > rowDeadline(s, 0))
  ) {
    if (j?.wash) return [null, '分茶壶冲洗中，取回净壶再联动']
    if (j?.dock && !j.running && washBeforeRow(s, j.dock) && !mainSocket(s))
      return [
        '壶座',
        j.dock.tea
          ? '壶里茶过期了，左键取壶送洗'
          : '空壶残茶快到期了，左键取壶送洗再联动',
      ]
  }
  if (p.pump && j?.dock && !(j.dock.until <= s.time)) {
    if (j.running) return [null, jugWait(s)]
    const fill = fillRowStep(s, true)
    if (fill) return fill
    if (j.dock.tea >= jugCapacity - 1e-7)
      return ['联动泵', '左键捣瓜分茶，第一杯接好就取']
  }
  return ['五杯锤', '左键启动五杯锤，第一杯捣好就取']
}

// Only use fruit already paid for. The right motor button fills the
// tray, so a single serving requires the left hand or a manual stroke.
export function cutPlan(s, free, needed = 1) {
  const p = s.citrus
  const ready = p?.ready.length ?? 0
  if (
    free < 0 ||
    s.clean.hands[free] ||
    ready >= Math.min(needed, 3) ||
    p?.wash ||
    p?.motor ||
    s.prepper?.task === '切柠檬' ||
    staleCitrus(s, p?.ready[0]) ||
    staleCitrus(s, p?.fruit) ||
    (!rackReady(s) && !p?.fruit)
  )
    return
  if (s.sliceMotor) {
    if (needed >= 3 && !s.hands[1] && !s.clean.hands[1])
      return ['切柠檬', 'Shift + 右键电切备满盘']
    if (!s.hands[0] && !s.clean.hands[0])
      return ['切柠檬', 'Shift + 左键电切一颗']
  }
  return [
    '切柠檬',
    (free ? '右键' : '左键') + '按住切柠檬 · ' + (p?.fruit?.n ?? 0) + '/7',
  ]
}

// Recover the batch from actual cups, including a pair lifted before saving.
// Leave incomplete rows and mixed tickets to the single-cup guide.
export function stageCitrus(s, order, stage) {
  if (
    stage !== 'left' ||
    !s.press?.rim ||
    s.press.stage !== 'idle' ||
    s.partner ||
    s.open ||
    s.slots[1] ||
    s.clean.hands.some(Boolean) ||
    !order ||
    order.items ||
    order.left !== order.qty ||
    order.qty < 2 ||
    order.qty > 4 ||
    !recipe(order)?.lemon ||
    recipe(order).infusion
  )
    return
  const melon = recipe(order).fruit
  const row = s.slots.slice(3, 3 + order.qty)
  const cups = [...row, ...s.hands].filter(Boolean)
  if (
    cups.length !== order.qty ||
    new Set(cups.map((c) => c.label?.n)).size !== order.qty ||
    cups.some(
      (c) =>
        c.label?.id !== order.id ||
        !sweepTicket(s, c) ||
        !c.label.ice ||
        c.hits ||
        c.tea ||
        c.sugar ||
        c.milk ||
        c.pearls ||
        c.blended ||
        (c.fruit && !melon) ||
        Number(c.ice) > 1,
    )
  )
    return
  // Keep the first signed cups on the press when a walk-in has used
  // the last portion for the tail of the row. Count portions already
  // in cups so picking up a pair never changes the batch boundary.
  if (
    melon &&
    (fruitExpired(s) || s.clean.scoopWash || s.clean.scoop === 'held')
  )
    return
  const batch = []
  let ice = s.ice.bin
  let fruit = s.melon
  for (const c of cups.sort((a, b) => a.label.n - b.label.n)) {
    if ((!c.ice && ice < 1) || (melon && !c.fruit && fruit < 1)) break
    if (!c.ice) ice--
    if (melon && !c.fruit) fruit--
    batch.push(c)
  }
  if (batch.length < 2 || s.hands.some((c) => c && !batch.includes(c))) return
  const missing = (c) => !c.lemon || !c.ice || (melon && !c.fruit)
  if (!batch.some(missing) && !s.hands.some(Boolean)) return
  const p = s.citrus
  const first = p?.ready[0]
  const free = s.hands.indexOf(null)
  const next = row.findIndex((c) => batch.includes(c) && missing(c))
  const hand = (h) => (h ? '右键' : '左键')
  const needed = batch.filter((c) => !c.lemon).length
  if (needed && staleCitrus(s, first)) return
  const cut = cutPlan(s, free, needed)
  if (cut) return cut
  if (needed && !first && !p?.motor && free < 0 && (rackReady(s) || p?.fruit)) {
    const i = row.findIndex((c, i) => !c && available(s, 3 + i))
    if (i >= 0) return [3 + i, hand(needed >= 3 ? 1 : 0) + '先放杯，腾手切柠檬']
  }
  if (needed && !first && !p?.motor && citrusWait(s)) return
  if (next >= 0 && free >= 0 && s.hands.every((c) => !c || missing(c))) {
    const c = row[next]
    return [
      3 + next,
      hand(free) + '取左排 ' + c.label.n + ' 号 · 成对备果',
      c.label,
    ]
  }
  if (p?.motor && !first && s.hands.some((c) => c && !c.lemon))
    return [null, '等电切入盘 · 先别拆包']
  for (const [id, field, text] of [
    ['柠檬片', 'lemon', first ? '夹七片' : '拆包 ¥1.20'],
    ['加冰', 'ice', '加一份冰'],
    ...(melon ? [['加瓜', 'fruit', '加一份瓜']] : []),
  ]) {
    const h = s.hands.findIndex((c) => c && !c[field])
    if (h >= 0) {
      const l = s.hands[h].label
      return [id, hand(h) + '给 ' + l.n + ' 号' + text, l]
    }
  }
  const i = row.findIndex((c, i) => !c && available(s, 3 + i))
  const h = s.hands.findIndex(Boolean)
  if (i >= 0 && h >= 0) {
    const l = s.hands[h].label
    return [3 + i, hand(h) + '把 ' + l.n + ' 号放回左排待捣', l]
  }
}

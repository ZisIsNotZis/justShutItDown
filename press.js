import { fillRate, jugCapacity, startJug } from './jug.js'
import { pressEvent, worked } from './machine-log.js'
import { scaleError } from './jug-meter.js'
import { sweepTicket } from './sweep-ticket.js'
import { menu, volume, recipe, teaTarget } from './drinks.js'
import { buyEquipment } from './day.js'
import { residueUntil } from './freshness.js'
import { melonHits } from './lemon.js'
import { pads, crush, crushLemon } from './prep.js'

export const pumpPrice = 68
const doseRate = 240
export function pumpHint(s) {
  const p = s.press
  if (!p || !s.jug) return '先装五杯锤和分茶壶'
  if (!p.pump) return '联动泵 ¥' + pumpPrice + ' · 捣完自动从壶里补茶'
  if (p.linked)
    return (
      (p.dose?.ticket ? '读签补到 ' + p.dose.target + ' ml' : '联动中') +
      ' · 再按停止，已补齐 ' +
      p.filled +
      ' 杯'
    )
  if (p.rowFault) return p.rowFault + ' · 核对余茶和杯签，Shift 重新派工'
  if (p.rowAuto) {
    const mode = p.rowFill ? '整排接茶' : '整排自启'
    const hint = s.jug.rowTickets
      ? '接茶中 · 点大口阀停'
      : rowBlock(s, [], !!p.rowFill)
    return mode + ' · Shift 左关 / 右切接茶 · ' + (hint || '五杯就绪')
  }
  if (s.jug.running) return '先关大口阀'
  if (s.jug.dock?.until <= s.time) return '壶里茶过期了'
  if (s.jug.scales)
    return (
      (s.jug.dock?.tea ? '按签分茶' : '壶座缺茶') +
      ' · Shift 左整排自启 / 右加自动接茶'
    )
  if (!s.jug.dock?.tea) return '壶座缺茶 · 接满一壶够五杯'

  return (
    '捣瓜后补到 ' +
    menu.melon.tea +
    ' ml · 壶中余 ' +
    Math.round(s.jug.dock.tea) +
    ' ml'
  )
}
export const pressPrice = 88
export const rimPrice = 36
export const triggerPrice = 26
export const washTimerPrice = 18
export const washLead = 16
const washSeconds = 3
// The washer and the head share the same carriage. Only schedule a wash
// from the instant the carriage is free, never from a deadline in the past.
function startWash(s, at, automatic) {
  const p = s.press
  pressEvent(s, 'washes')
  if (automatic) pressEvent(s, 'timed')
  p.stage = 'wash'
  p.next = at + washSeconds
}
function dueWash(s, freeAt) {
  const p = s.press
  if (!p.timedWash || p.stage !== 'idle' || p.dirtyUntil == null) return
  const at = Math.max(freeAt, p.dirtyUntil - washLead)
  if (at <= s.time) startWash(s, at, true)
}
export const washSteps = ['冲净果渣', '锤头消毒', '排水回升']
export function washPhase(s) {
  if (s.press?.stage !== 'wash') return
  const left = s.press.next - s.time
  return washSteps[left > 1.9 ? 0 : left > 0.55 ? 1 : 2]
}
export function pressWashHint(s) {
  const p = s.press
  if (!p) return '先装五杯锤'
  if (p.stage === 'wash')
    return washPhase(s) + ' · 剩 ' + Math.ceil(p.next - s.time) + ' 秒'
  if (p.timedWash == null)
    return (
      '定时洗锤 ¥' + washTimerPrice + ' · 残留剩 ' + washLead + ' 秒，回位自洗'
    )
  if (!p.timedWash) return '自洗关 · 空手点击开启'
  if (p.dirtyUntil == null) return '自洗开 · 锤头干净，空手点击关闭'
  const left = Math.ceil(p.dirtyUntil - s.time - washLead)
  return (
    '自洗开 · ' +
    (left > 0 ? left + ' 秒后到点，回位才洗' : '回位立即洗') +
    ' · 也可提前点洗锤头'
  )
}
// Allow for a full eight-stroke cycle plus aiming the switch.
export function singleWashDue(s) {
  return s.press?.dirtyUntil != null && s.press.dirtyUntil <= s.time + 5
}
export function triggerHint(s) {
  const p = s.press
  if (p?.trigger == null)
    return '单杯感应 ¥' + triggerPrice + ' · 只认左排第一格的散单签'
  return (p.trigger ? '感应开' : '感应关') + ' · 空手切换，散单放齐果料才落锤'
}
export const home = -2.36
const start = 3,
  end = 7,
  travel = 0.24,
  stroke = 0.32,
  lift = 0.16
export function newPress() {
  return {
    stage: 'idle',
    index: start - 1,
    next: null,
    dirtyUntil: null,
    count: 0,
  }
}
export function pressHint(s) {
  const p = s.press
  if (!p) return '五杯锤 ¥' + pressPrice + ' · 装在左排，保留手捣'
  if (p.stage === 'wash') return '锤头清洗中 · ' + pressWashHint(s)
  if (p.stage === 'home') return '锤头回位中'
  if (p.stage !== 'idle')
    return '左排第 ' + (p.index - start + 1) + ' 位 · 再按停机'
  if (p.dirtyUntil != null && p.dirtyUntil <= s.time)
    return '锤头残留到期 · 点洗锤头'
  if (p.dirtyUntil != null && p.dirtyUntil <= s.time + washLead)
    return (
      '锤头残留还剩 ' + Math.ceil(p.dirtyUntil - s.time) + ' 秒 · 可先洗锤头'
    )
  if (p.rim) return '左排捣瓜、冰柠檬 · 柠檬先贴签，捣完另接茶'
  return '左排捣鲜瓜 · Shift 点击装偏心锤头 ¥' + rimPrice
}
export function locked(s, i) {
  return (
    ['strike', 'lift', 'dose'].includes(s.press?.stage) && s.press.index === i
  )
}
function goHome(p, at) {
  delete p.rowKeys
  delete p.single
  delete p.edge
  delete p.side
  p.stage = 'home'
  p.next = at + (p.index - start + 1) * travel
}
function seek(p, at) {
  delete p.edge
  delete p.side
  if (p.index === end || p.single) return goHome(p, at)
  p.index++
  p.stage = 'travel'
  p.next = at + travel
}
// The scales can see five tickets and fruit loads. Reserve neither cups nor
// ingredients. Check the ticket again when the carriage reaches each pad.
function rowBlock(s, keys = [], filling = false) {
  const p = s.press
  const j = s.jug
  if (!j?.scales) return '开启两排读签秤'
  if (p.stage !== 'idle') return '等锤头回位'
  if (j.running && !(filling && j.rowTickets)) return '等大口阀关好'
  if (!j.dock) return '等净壶归位'
  if (!j.dock.tea && !filling) return '壶座缺茶'
  let waiting
  let finish = s.time
  let total = 0
  let expires = Math.min(j.dock.until ?? Infinity, p.dirtyUntil ?? Infinity)
  for (let i = start; i <= end; i++) {
    const c = s.slots[i]
    const pad = '左' + (i - start + 1)
    const key = sweepTicket(s, c)
    if (!key || keys.includes(key)) return pad + '核对杯签'
    const r = recipe(c.label)
    if (
      !r.fruit ||
      r.lemon ||
      r.layered ||
      r.blended ||
      r.black ||
      c.black ||
      c.lemon ||
      c.blended ||
      c.tea ||
      c.ice ||
      c.pearls ||
      c.milk ||
      c.sugar ||
      c.dose ||
      s.shaker?.jobs[i]
    )
      return pad + '只放西瓜杯底'
    if (!c.fruit) waiting ??= pad + '等分瓜'
    if (volume(c) + (c.fruit ? 0 : 100) + r.tea > 500) return pad + '装不下'
    keys.push(key)
    total += r.tea
    finish += travel + Math.max(0, 4 - melonHits(c)) * stroke + r.tea / doseRate
    expires = Math.min(expires, c.until ?? Infinity)
  }
  const need = total - j.dock.tea
  if (need > 1e-8) {
    if (!filling) return '壶里还差 ' + Math.ceil(need) + ' ml'
    if (total !== jugCapacity) return '自动接茶只接满壶，改用手动'
    if (s.open) return '先关小茶阀'
    if (s.tea + 1e-8 < need)
      return '主桶还差 ' + Math.ceil(need - s.tea) + ' ml'
    finish += need / fillRate
    expires = Math.min(expires, s.teaDate ?? Infinity)
  }
  if (expires <= finish) return '余期不够一排，检查瓜、茶和锤头'
  if (!filling || need <= 1e-8) return waiting
}

// Filling is allowed while fruit is being portioned. Any loss of a
// reservation stops this inlet only, never a manually opened valve.
export function rowInlet(s, checkOnly = false) {
  const j = s.jug
  if (!j || (!j.rowTickets && (!s.press?.rowFill || checkOnly))) return
  const keys = []
  const valid =
    s.phase === 'service' &&
    s.auto &&
    s.press?.rowFill &&
    s.press.rowAuto &&
    j.dock &&
    j.dock.tea < jugCapacity - 1e-8 &&
    !rowBlock(s, keys, true)
  if (j.rowTickets) {
    if (j.running && valid && keys.every((key, i) => j.rowTickets[i] === key))
      return
    if (j.running) {
      j.running = false
      if (s.press?.rowFill) {
        s.press.rowFault = '自动接茶中断'
        delete s.press.rowAuto
      }
      if (s.press) delete s.press.rowFill
    }
    delete j.rowTickets
  } else if (valid && !checkOnly) {
    startJug(s)
    if (j.running) {
      j.rowTickets = keys
      s.ledger.rowDraws = (s.ledger.rowDraws ?? 0) + 1
    }
  }
}

function startRow(s) {
  const p = s.press
  if (!p?.rowAuto || p.stage !== 'idle' || s.phase !== 'service') return
  const keys = []
  if (rowBlock(s, keys)) return
  control(s, '联动泵')
  if (!p.linked) return
  p.rowKeys = keys
  s.ledger.autoRows = (s.ledger.autoRows ?? 0) + 1
}

export function control(s, id, h = 0) {
  const p = s.press
  const linked = id === '联动泵'
  if (id === '整排自启') {
    if (!p?.pump || !s.jug?.scales) return '先装联动泵、定量壶嘴并开启读签秤'
    if (p.stage !== 'idle') return '先点联动泵停机，等锤头回位'
    delete p.rowFault
    if (h === 1) {
      if (!s.auto) return '先装定量阀才能自动接满壶'
      p.rowAuto = true
      p.rowFill = !p.rowFill
    } else {
      p.rowAuto = !p.rowAuto
      delete p.rowFill
    }
    rowInlet(s, true)
    return p.rowAuto ? pumpHint(s) : '整排自启已关 · 点击联动泵手动启动'
  }
  if (id === '定时洗锤') {
    if (!p) return '先装五杯锤'
    if (p.stage !== 'idle') return pressHint(s)
    if (p.timedWash == null) {
      if (s.money < washTimerPrice) return pressWashHint(s)
      buyEquipment(s, id, washTimerPrice * 100)
    }
    p.timedWash = !p.timedWash
    dueWash(s, s.time)
    return pressWashHint(s)
  }
  if (id === '单杯感应') {
    if (!p) return '先装五杯锤'
    if (p.stage !== 'idle') return '等锤头回位再切换'
    if (p.trigger == null) {
      if (s.money < triggerPrice) return triggerHint(s)
      buyEquipment(s, id, triggerPrice * 100)
    }
    p.trigger = !p.trigger
    return triggerHint(s)
  }
  if (id === '偏心锤头') {
    if (!p) return '先安装五杯锤'
    if (p.rim) return '偏心锤头已就位'
    if (p.stage !== 'idle') return '回位后再安装'
    if (p.dirtyUntil != null) return '先洗锤头再换装'
    if (s.money < rimPrice) return '偏心锤头要 ¥' + rimPrice
    buyEquipment(s, id, rimPrice * 100)
    p.rim = true
    return '已换偏心锤头 · 贴签、夹柠檬、加冰，再放左排'
  }
  if (linked && (!p || !s.jug)) return pumpHint(s)
  if (!p) {
    if (id === '洗锤头') return '还没装五杯锤'
    if (s.money < pressPrice) return '五杯锤需要 ¥' + pressPrice
    buyEquipment(s, '五杯锤', pressPrice * 100)
    s.press = newPress()
    return '左排五杯锤已装好 · 再按启动'
  }
  if (linked && !p.pump) {
    if (p.stage !== 'idle') return '回位后再安装'
    if (s.money < pumpPrice) return '联动泵需要 ¥' + pumpPrice
    buyEquipment(s, '联动泵', 100 * pumpPrice)
    p.pump = true
    return '泵已接到壶座 · 点联动泵启动'
  }
  if (p.stage === 'wash' || p.stage === 'home') return pressHint(s)
  if (id === '洗锤头') {
    if (p.stage !== 'idle') return '回位后再洗'
    if (!p.dirtyUntil) return '锤头干净'
    startWash(s, s.time, false)
    return '清洗中 · 可以去接茶'
  }
  if (p.stage !== 'idle') {
    delete p.rowAuto
    delete p.rowFill
    if (p.stage === 'dose') {
      goHome(p, s.time)
      return '停泵回位 · 杯里已有的茶保留'
    }
    p.stop = true
    return '抬头后回位'
  }
  if (p.dirtyUntil != null && p.dirtyUntil <= s.time) return pressHint(s)
  if (linked) {
    if (s.jug.running || !s.jug.dock?.tea || s.jug.dock.until <= s.time)
      return pumpHint(s)
    delete p.rowFault
    delete s.jug.interrupted
    p.linked = true
    p.filled = 0
  }
  p.cycle = (p.cycle ?? 0) + 1
  pressEvent(s, 'starts')
  seek(p, s.time)
  return '从左往右扫一趟'
}
export function rimReady(s, c, at = s.time) {
  if (
    !s.press?.rim ||
    !c?.lemon ||
    Number(c.ice) !== 1 ||
    c.tea ||
    c.milk ||
    c.pearls ||
    c.sugar ||
    c.blended ||
    !sweepTicket(s, c, at)
  )
    return false
  const r = recipe(c.label)
  if (!r.lemon || !c.label.ice || (c.fruit && !r.fruit)) return false
  return (
    (c.juice ?? 0) < 2 || (c.zest ?? 0) < 2 || (c.fruit && melonHits(c) < 4)
  )
}
// Trigger on placement only. A wash, reload or returning head must never
// restart a stopped cycle. Revalidate the ticket before every impact.
function singleKey(s, c, at) {
  const key = sweepTicket(s, c, at)
  if (
    !key ||
    c.label.qty !== 1 ||
    c.sugar ||
    c.pearls ||
    c.blended ||
    !s.book.queue.some((o) => o.id === c.label.id && o.qty === 1)
  )
    return
  const r = recipe(c.label)
  if (
    r.blended ||
    r.layered ||
    !(r.fruit || r.lemon) ||
    !!r.lemon !== !!c.lemon ||
    !!r.fruit !== !!c.fruit
  )
    return
  return key
}
export function triggerPress(s) {
  const p = s.press
  if (!p?.trigger || p.stage !== 'idle' || singleWashDue(s)) return
  const c = s.slots[start]
  const key = singleKey(s, c, s.time)
  if (!key || !ready(s, p, c, s.time)) return
  p.cycle = (p.cycle ?? 0) + 1
  pressEvent(s, 'starts')
  seek(p, s.time)
  p.single = key
  return '感应到散单 · 只捣第一格'
}
function ready(s, p, c, at) {
  if (p.single && singleKey(s, c, at) !== p.single) return false
  if (c?.lemon) return rimReady(s, c, at)
  if (p.linked && s.jug.scales) {
    if (!sweepTicket(s, c, at)) return false
    const r = recipe(c.label)
    if (!r.fruit || r.blended || r.layered || r.lemon || c.sugar || c.pearls)
      return false
  }
  return (
    c?.fruit &&
    !c.lid &&
    !c.stale &&
    !c.tainted &&
    c.hits < 4 &&
    !(c.until <= at) &&
    !c.tea &&
    !c.milk &&
    !c.ice
  )
}
// Hold the active pad and jug for the stroke. Compute from the start volumes
// so frame size and reloading halfway through a pour cannot change the yield.
function startDose(s, p, c, at) {
  // Ice displaces tea and defeats the scale. Neither the fixed pump nor
  // the label reader may fill an iced lemon cup on the return stroke.
  if (c.lemon) return seek(p, at)
  const source = s.jug.dock
  const scaled = s.jug.scales
  const ticket = scaled && sweepTicket(s, c, at)
  if (scaled && (!ticket || scaleError(s, p.index, at) || c.lemon || c.blended))
    return seek(p, at)
  const target = scaled ? teaTarget(c) : menu.melon.tea
  const need = target - c.tea
  if (!source.tea || source.until <= at) return goHome(p, at)
  if (
    (!scaled && (!c.fruit || c.hits < 4)) ||
    c.lid ||
    c.stale ||
    c.tainted ||
    c.until <= at ||
    c.milk ||
    c.ice ||
    c.pearls ||
    need <= 0 ||
    volume(c) + need > 500
  )
    return seek(p, at)
  const amount = Math.min(
    need,
    source.tea,
    doseRate *
      (Math.min(
        source.until ?? Infinity,
        c.until ?? Infinity,
        p.dirtyUntil ?? Infinity,
      ) -
        at),
  )
  p.stage = 'dose'
  p.dose = {
    at,
    amount,
    initial: c.tea,
    available: source.tea,
    ...(scaled ? { target, ticket } : {}),
  }
  p.next = at + amount / doseRate
}
function pump(s, p) {
  const d = p.dose,
    c = s.slots[p.index],
    source = s.jug.dock
  const amount =
    s.time >= p.next ? d.amount : Math.min(d.amount, (s.time - d.at) * doseRate)
  if (d.initial + amount > c.tea) worked(s, c, '联动泵')
  c.tea = d.initial + amount
  source.tea = d.available - amount
  if (amount > 0) {
    if (source.until != null)
      c.until = Math.min(c.until ?? Infinity, source.until)
    p.dirtyUntil = residueUntil(p.dirtyUntil, d.at, source)
  }
}
export function advancePress(s, dt = 0) {
  const p = s.press
  if (!p) return
  if (
    p.stage === 'dose' &&
    p.dose.ticket &&
    sweepTicket(s, s.slots[p.index], p.dose.at) !== p.dose.ticket
  ) {
    if (p.rowKeys) {
      p.rowFault = '左' + (p.index - start + 1) + '撤签停泵'
      delete p.rowAuto
      delete p.rowFill
    }
    delete p.dose
    goHome(p, s.time - dt)
  }
  dueWash(s, s.time - dt)
  while (p.next != null && p.next <= s.time) {
    const at = p.next,
      c = s.slots[p.index]
    if (
      p.rowKeys &&
      (p.rowKeys[p.index - start] !== sweepTicket(s, c, at) ||
        (p.stage === 'travel' &&
          (!c.fruit ||
            c.tea ||
            c.lemon ||
            c.ice ||
            c.milk ||
            c.sugar ||
            c.pearls ||
            c.blended ||
            c.dose)))
    ) {
      p.rowFault = '左' + (p.index - start + 1) + '杯签或杯底变化，已停机'
      delete p.rowAuto
      delete p.rowFill
      delete p.dose
      goHome(p, at)
      continue
    }
    if (p.stage === 'home' || p.stage === 'wash') {
      if (p.stage === 'wash') p.dirtyUntil = null
      if (p.linked) p.linked = false
      delete p.dose
      p.index = start - 1
      p.stage = 'idle'
      p.next = null
      p.stop = false
      dueWash(s, at)
      continue
    }
    if (p.stage === 'dose') {
      pump(s, p)
      const target = p.dose.target ?? menu.melon.tea
      delete p.dose
      if (c.tea >= target - 1e-8) {
        p.filled++
        s.ledger.pumpFills = (s.ledger.pumpFills ?? 0) + 1
      }
      if (!s.jug.dock.tea || s.jug.dock.until <= at || p.dirtyUntil <= at)
        goHome(p, at)
      else seek(p, at)
    } else if (p.stage === 'strike') {
      if (
        !p.stop &&
        ready(s, p, c, at) &&
        (p.dirtyUntil == null || p.dirtyUntil > at)
      ) {
        if (c.lemon && ((c.juice ?? 0) < 2 || p.edge))
          crushLemon(s, c, p.edge ? 'zest' : 'juice', 'press', at)
        else crush(s, c, 'press', at)
        pressEvent(s, 'hits')
        worked(s, c, '五杯锤')
        if (p.single) worked(s, c, '单杯感应')
        if (p.edge) worked(s, c, '偏心锤头')
        p.count++
        p.dirtyUntil = residueUntil(p.dirtyUntil, at, c)
      }
      p.stage = 'lift'
      p.next = at + lift
    } else if (p.stop || (p.dirtyUntil != null && p.dirtyUntil <= at))
      goHome(p, at)
    else if (ready(s, p, c, at)) {
      p.edge = !!(c.lemon && c.juice >= 2 && (c.zest ?? 0) < 2)
      if (p.edge) p.side = c.zest ? 1 : -1
      else delete p.side
      p.stage = 'strike'
      p.next = at + stroke - lift
    } else if (p.linked && c && !c.tool) startDose(s, p, c, at)
    else seek(p, at)
  }
  if (p.stage === 'dose') pump(s, p)
  startRow(s)
}
export function pose(s) {
  const p = s.press
  const x = p.index < start ? home : pads[p.index][0]
  const left = Math.max(0, p.next - s.time)
  if (p.stage === 'travel') return [x - (0.32 * left) / travel, 0]
  if (p.stage === 'home') return [home + (0.32 * left) / travel, 0]
  const depth =
    p.stage === 'strike'
      ? 1 - left / (stroke - lift)
      : p.stage === 'lift'
        ? left / lift
        : p.stage === 'wash'
          ? Math.max(0, Math.min(0.94, (washSeconds - left) * 3, left * 2))
          : 0
  return [x, depth * depth]
}

// Conservative backup-brew credit for the fruit row already under the pump.
// Stop at any uncertain receiver. Never promise loose stock in a parked jug.
export function committedPour(s, allOrders) {
  const p = s.press,
    source = s.jug?.dock
  if (
    !p?.linked ||
    p.stop ||
    !source?.tea ||
    source.tainted ||
    source.stale ||
    !['travel', 'strike', 'lift', 'dose'].includes(p.stage)
  )
    return 0
  let at = s.time,
    contact = p.dirtyUntil ?? Infinity,
    total = 0
  for (let i = p.index; i <= end; i++) {
    const c = s.slots[i]
    if (
      !sweepTicket(s, c) ||
      (!allOrders && c.label.id !== s.book.queue[0]?.id)
    )
      break
    const r = recipe(c.label)
    if (
      !c.fruit ||
      r.tea !== menu.melon.tea ||
      r.blended ||
      r.layered ||
      c.milk ||
      c.ice ||
      c.pearls ||
      c.sugar ||
      c.lemon
    )
      break
    const need = r.tea - c.tea
    if (need <= r.tolerance || volume(c) + need > 500 || (c.tea && c.hits < 4))
      break
    if (c.hits < 4) contact = residueUntil(contact, at, c)
    at += travel + 4 * stroke + need / doseRate
    if (source.until <= at || contact <= at || !sweepTicket(s, c, at)) break
    total += need
    if (total >= source.tea) return source.tea
  }
  return total
}

export function pressIntent(s, id) {
  if (id !== '五杯锤' && id !== '联动泵' && id !== '整排自启') return
  const p = s.press
  if (!p || (id === '联动泵' && !p.pump)) return s.day + '/install'
  const state =
    p.stage === 'idle'
      ? 'start'
      : p.stop || ['wash', 'home'].includes(p.stage)
        ? 'busy'
        : 'stop'
  return [
    s.day,
    p.cycle ?? 0,
    state,
    ...(p.rowAuto ? [p.rowFill ? 'fill' : 'auto'] : []),
  ].join('/')
}

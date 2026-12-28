import { loseTea } from './tea-loss.js'
import { mainSocket, jugWashDuration } from './wash-station.js'
import { runoff, jugTrayCapacity } from './runoff.js'
import { resetNozzle } from './jug-meter.js'
import { buyEquipment } from './day.js'
import { cupExpired, teaExpired, emptyTeaMl } from './freshness.js'
export const jugCapacity = 1500,
  jugPrice = 28,
  fillRate = 250
export function jugDepth(ml) {
  return (0.26 * ml) / jugCapacity
}
// The automatic inlet is independent of the pickup tube. After the
// final dose the carriage travels home dry, but the jug stays latched.
export function returningPump(s) {
  return s.auto && s.press?.linked && s.press.stage === 'home' && !s.press.dose
}
// An underfilled jug may also be intentional. Remember only a dry stop,
// never a manual closure, a partial pump dose, or a jug placed by hand.
export function jugSignal(s) {
  const j = s.jug
  if (
    !j?.dock ||
    !s.auto ||
    j.running ||
    !j.interrupted ||
    !j.dock.tea ||
    j.dock.tea >= jugCapacity - 1e-7 ||
    (s.press?.linked && !returningPump(s))
  )
    return
  if (cupExpired(s, j.dock)) return 'expired'
  if (!s.tea || teaExpired(s)) return 'dry'
  if (!s.open) return 'resume'
}
export function jugWait(s) {
  if (!s.auto) return '盯住大口阀，满壶关阀'
  if (!s.reserve?.flow && s.tea + s.jug.dock.tea < jugCapacity - 1e-7)
    return '主桶见底会停，等主桶有茶再开'
  return '等满壶自停'
}
function closeInstruction(s) {
  const h = s.hands.indexOf(null)
  return h < 0 ? '先腾手关大口阀' : (h ? '右键' : '左键') + '关大口阀'
}

// One second of headroom at the manual valve, including while looking
// away to pull out a basket. Metered jugs close themselves.
export function jugWatch(s) {
  const ml = s.jug.dock.tea
  if (ml >= jugCapacity - 1e-7) return jugHint(s)
  const gauge = '大口阀 ' + Math.floor(ml) + '/1500 ml'
  if (s.auto || ml < jugCapacity - fillRate) return gauge
  const ready = s.hands.includes(null) && ml < jugCapacity - fillRate * 0.125
  return gauge + (ready ? ' · 准备' : ' · ') + closeInstruction(s)
}

export function jugHint(s) {
  const j = s.jug
  if (!j) return '大口阀和分茶壶 ¥' + jugPrice + ' · 一壶五杯瓜茶'
  if (j.wash) return '洗壶中 · ' + Math.ceil(j.wash) + ' 秒'
  if (j.sink) return '清洗站取净壶 · 放回下层底座'
  if (!j.dock) return '壶已取走 · 点底座放回，点清洗站弃茶洗壶'
  if (j.running && j.dock.tea >= jugCapacity - 1e-7)
    return (
      (s.clean.jugSpill >= jugTrayCapacity ? '茶流到地上了！' : '壶已满！') +
      closeInstruction(s)
    )
  if (cupExpired(s, j.dock)) return '过期 · 取走送洗'
  const signal = jugSignal(s)
  if (signal === 'resume' || signal === 'dry') {
    const left = Math.ceil(jugCapacity - j.dock.tea - 1e-7)
    return (
      '断流停阀 · 壶里还差 ' +
      left +
      ' ml · ' +
      (signal === 'dry' ? '等主桶有茶再开' : '点大口阀续接') +
      (j.dock.until == null
        ? ''
        : ' · 余期 ' + Math.ceil(j.dock.until - s.time) + ' 秒')
    )
  }
  return (
    Math.round(j.dock.tea) +
    ' / 1500 ml · ' +
    (j.scales
      ? '读签秤 · '
      : j.setting
        ? '本份余 ' + Math.ceil(j.dock.doseLeft - 1e-8) + ' ml · '
        : '') +
    (j.dock.until != null
      ? '壶内期限剩 ' + Math.ceil(j.dock.until - s.time) + ' 秒 · '
      : '') +
    (s.press?.linked
      ? returningPump(s)
        ? j.running
          ? '回位补壶中 · ' + jugWait(s)
          : '回位中 · 可开大口阀，取壶等回位'
        : '联动占用'
      : j.running
        ? s.auto
          ? jugWait(s)
          : closeInstruction(s)
        : '上方开阀，下方取壶')
  )
}
export function jugAction(s, id, h) {
  if (s.press?.linked && !(id === '大口阀' && returningPump(s)))
    return '联动泵占用壶座 · 等锤头回位'
  const item = s.hands[h]
  if (item?.tool === '分茶壶') {
    if (id === '清洗站') {
      const busy = mainSocket(s)
      if (busy) return busy === '奶壶' ? '奶壶清洗中' : busy + '正在洗，稍等'
      if (!item.tea && item.until == null) return '壶是干净的 · 放回壶座'
      loseTea(s.ledger, 'jug', item.tea)
      s.jug.wash = jugWashDuration
      s.hands[h] = null
      return '洗壶中 · 弃茶 ' + Math.round(item.tea) + ' ml'
    }
    if (id !== '壶座')
      return '瞄准杯子按住 ' + (h ? 'E' : 'Q') + ' 分茶，点下层壶座放回'
    s.jug.dock = item
    s.hands[h] = null
    return jugHint(s)
  }
  if (item && s.jug?.running && id === '大口阀') return closeInstruction(s)
  if (item) return '先空出手'
  const j = s.jug
  if (j?.running && id === '大口阀') {
    j.running = false
    if (j.rowTickets || s.press?.rowFill) {
      delete j.rowTickets
      delete s.press.rowFill
    }
    return '关阀 · ' + Math.round(j.dock.tea) + ' ml'
  }
  if (s.clean.hands[h]) return '先洗手'
  if (id === '取净壶') {
    if (!j?.sink) return j?.wash ? '洗壶中' : '清洗站没有壶'
    s.hands[h] = j.sink
    j.sink = null
    return '净壶 · 点茶桶下层壶座放回'
  }
  if (!j) {
    if (id !== '大口阀') return jugHint(s)
    if (s.money < jugPrice)
      return '分茶壶还差 ¥' + (jugPrice - s.money).toFixed(2)
    buyEquipment(s, '分茶壶和大口阀', 100 * jugPrice)
    s.jug = { dock: { tool: '分茶壶', tea: 0 }, running: false, wash: 0 }
    return '已装好 · 再点大口阀，满壶要关'
  }
  if (!j.dock) return jugHint(s)
  if (id === '壶座') {
    if (j.running) return '先关大口阀'
    s.hands[h] = j.dock
    j.dock = null
    delete j.interrupted
    return cupExpired(s, s.hands[h])
      ? '过期 · 拿去清洗站'
      : '按住 ' + (h ? 'E' : 'Q') + ' 向杯里分茶'
  }
  return startJug(s)
}
export function startJug(s) {
  const j = s.jug
  if (s.reserve?.flow && !s.tea) return '备茶下放中 · 等首股茶入桶'
  if (s.open) return '先关上面的小茶阀'
  if (cupExpired(s, j.dock)) return jugHint(s)
  if (!s.tea || teaExpired(s)) return '先泡一桶新茶'
  if (j.dock.tea >= jugCapacity) return '壶已满 · 点壶取走'
  delete j.interrupted
  j.running = true
  return s.auto ? '大口阀 · ' + jugWait(s) : '大口阀已开 · 满壶要关！'
}
export function advanceJug(s, dt) {
  const j = s.jug
  if (!j) return
  if (j.wash) {
    j.wash = Math.max(0, j.wash - dt)
    if (j.wash < 1e-8) {
      j.wash = 0
      j.sink = { tool: '分茶壶', tea: 0 }
      resetNozzle(j, j.sink)
    }
  }
  if (!j.running) return
  const c = j.dock
  const available = Math.min(
    dt,
    Math.max(
      0,
      Math.min(s.teaDate ?? Infinity, c.until ?? Infinity) - (s.time - dt),
    ),
  )
  const room = jugCapacity - c.tea
  // Snap only floating-point dust at the rim. A phantom spill fails the no-spill wager.
  const wanted = available * fillRate
  const flow = Math.min(
    s.tea,
    Math.abs(wanted - room) < 1e-8 ? room : wanted,
    s.auto ? room : Infinity,
  )
  const take = Math.min(room, flow)
  c.tea += take
  if (take && s.teaDate != null)
    c.until = Math.min(c.until ?? Infinity, s.teaDate)
  s.tea -= flow
  if (s.tea < emptyTeaMl) s.tea = 0
  runoff(s, flow - take, true)
  if (
    !s.tea ||
    teaExpired(s) ||
    cupExpired(s, c) ||
    (s.auto && c.tea >= jugCapacity)
  ) {
    j.running = false
    if (s.auto && !s.tea && c.tea > 0 && c.tea < jugCapacity - 1e-7)
      j.interrupted = true
  }
}
export function jugTask(s) {
  const j = s.jug
  if (!j) return
  if (j.running) return '关大口阀'
  if (j.wash) return '等洗壶'
  if (j.sink) return '清洗站取净壶归位'
  if (!j.dock || j.dock.until != null || j.dock.tea) return '分茶壶送洗'
}

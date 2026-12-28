import { potReport, potCounter } from './pot-window.js'
import { money } from './cash.js'
// A trace travels with the drink, including the blender contents. Labels can
// be replaced. Never use the printed order number as a production counter.
export const counterPrice = 18
const installed = {
  珍珠搅拌器: (s) => s.stirrer,
  珍珠提篮器: (s) => s.pearlLift,
  定量阀: (s) => s.auto,
  糖泵读签头: (s) => s.syrup?.reader,
  定量奶壶: (s) => s.meter,
  双热垫: (s) => s.wings,
  五杯锤: (s) => s.press,
  单杯感应: (s) => s.press?.trigger != null,
  偏心锤头: (s) => s.press?.rim,
  电动压头: (s) => s.sliceMotor,
  联动泵: (s) => s.press?.pump,
  搅拌机: (s) => s.blender,
  接杯架: (s) => s.blender?.stand,
  双头压盖: (s) => s.shaker?.feed,
  封膜组件: (s) => s.shaker?.feed?.film,
  双头摇茶机: (s) => s.shaker,
}
function row(log, name) {
  return (log.rows[name] ??= { touched: 0, sold: 0 })
}
// Keep the opening count separate from the running counter. A receipt
// always describes its own day, even after the purchase scrolls out of history.
function carry(log, day, receipts, purchases) {
  const basis = (log.basis = {})
  for (const name of Object.keys(log.rows)) {
    const purchase = purchases?.find((p) => p.name === name)
    if (purchase) {
      basis[name] = { from: day, prior: 0, cents: purchase.cents }
      continue
    }
    const prev = receipts[0]
    const old = prev?.machineLog?.basis?.[name]
    if (old && prev.day === day - 1 && prev.machineLog.rows[name]) {
      basis[name] = {
        ...old,
        prior: old.prior + prev.machineLog.rows[name].sold,
      }
      continue
    }
    // The meter can be installed later than the device. Recover the
    // actual price, but don't infer unmetered sales or fill missing days.
    const receipt = receipts.find((d) =>
      d.purchases?.some((p) => p.name === name),
    )
    const paid = receipt?.purchases.find((p) => p.name === name)
    if (paid) basis[name] = { from: day, prior: 0, cents: paid.cents }
  }
}
export function restoreCosts(s) {
  for (let i = s.history.length - 1; i >= 0; i--) {
    const d = s.history[i]
    if (d.machineLog && !d.machineLog.basis)
      carry(d.machineLog, d.day, s.history.slice(i + 1), d.purchases)
  }
  const log = s.ledger.machineLog
  if (log && !log.basis) {
    if (
      s.phase === 'closed' &&
      s.history[0]?.day === s.day &&
      s.history[0].machineLog
    )
      log.basis = structuredClone(s.history[0].machineLog.basis)
    else carry(log, s.day, s.history, s.ledger.purchases)
  }
}
// Keep starts separate from impacts. A stop is not another start, and an
// empty rail still costs a trip to the switch. Never infer old cycles.
export function pressEvent(s, field) {
  const log = s.ledger.machineLog
  if (!log) return
  const counts = (log.pressUse ??= { starts: 0, washes: 0, hits: 0 })
  counts[field] = (counts[field] ?? 0) + 1
}
export function startLog(s, purchases) {
  const log = { at: s.time, rows: {}, sold: 0 }
  for (const [name, owns] of Object.entries(installed))
    if (owns(s)) row(log, name)
  carry(log, s.day, s.history ?? [], purchases)
  return log
}
export function logPurchase(s, name, cents) {
  const log = s.ledger.machineLog
  if (log && Object.hasOwn(installed, name)) {
    row(log, name)
    log.basis[name] = { from: s.day, prior: 0, cents }
  }
}
export function deviceCosts(log) {
  const costs = []
  for (const [name, b] of Object.entries(log?.basis ?? {})) {
    const count = log.rows[name]
    if (!count || !b.cents) continue
    const sold = b.prior + count.sold
    costs.push({
      name,
      from: b.from,
      cents: b.cents,
      sold,
      perCup: sold ? b.cents / sold : null,
    })
  }
  return costs
}
// Count one accepted counter gesture even when it schedules both hands.
// Stock enters the chambers immediately. Cup attribution waits for delivery
// of the first reader stroke, which can occur after saving and reloading.
export function counterGesture(s, id, run) {
  const log = s.ledger.machineLog
  if (!log || id === '双杯红茶') return run()
  const milk = s.kitchen.milk,
    sugar = s.syrup.left
  const message = run()
  const portions = Math.max(0, milk - s.kitchen.milk) / 130
  const pumps = Math.max(0, sugar - s.syrup.left)
  if (portions || pumps) {
    const actor =
      s.hands === s.staff?.hands || s.hands === s.prepper?.hands
        ? 'staff'
        : 'players'
    const bar = (log.bar ??= {})
    const counts = (bar[actor] ??= {
      milk: 0,
      pumps: 0,
      scanned: 0,
      actions: 0,
    })
    counts.milk += portions
    counts.pumps += pumps
    if (id !== '糖泵') counts.scanned += pumps
    counts.actions++
  }
  return message
}

function barReport(logs, add, line) {
  let any = false
  for (const [actor, name] of [
    ['players', '玩家'],
    ['staff', '店员'],
  ]) {
    const rows = logs.map((log) => log.bar?.[actor]).filter(Boolean)
    if (!rows.length) continue
    const sum = (k) => rows.reduce((n, r) => n + r[k], 0)
    const milk = sum('milk'),
      pumps = sum('pumps'),
      actions = sum('actions')
    if (!any) add('p', '奶糖档 · 持杯出料', 'dash')
    any = true
    line(
      name + ' · ' + actions + ' 次操作',
      '奶 ' + milk + ' 份 · 糖 ' + pumps + ' 泵',
    )
    line(
      '其中读签 ' + sum('scanned') + ' 泵',
      '比逐份点少 ' + (milk + pumps - actions) + ' 次',
    )
  }
  if (any)
    add(
      'small',
      '只计成功扣料的操作。每份奶、每泵糖各点一次作对照。含待出料和报废，不含装壶、走位和换瓶。',
    )
}

export function worked(s, c, name) {
  const log = s.ledger?.machineLog
  if (!log) return
  if (c.trace?.day !== s.day) c.trace = { day: s.day, devices: [] }
  if (c.trace.devices.includes(name)) return
  c.trace.devices.push(name)
  row(log, name).touched++
}
// One pot per shop. Its boil deadline identifies a batch within this
// shift and already travels with the tray and every airborne scoop.
export function potAction(s, device, n = 1) {
  if (!(n > 0)) return
  const totals = potCounter(s)
  if (!totals) return
  totals[device ? 'motor' : 'manual'] += n
  if (!device) return
  const ends = (row(s.ledger.machineLog, device).ends ??= [])
  const end = s.kitchen.pot.end
  if (Number.isFinite(end) && !ends.includes(end)) ends.push(end)
}
export function tracePearls(s, c, batch) {
  const rows = s.ledger?.machineLog?.rows
  if (!rows) return
  for (const name of ['珍珠搅拌器', '珍珠提篮器'])
    if (rows[name]?.ends?.includes(batch.end)) worked(s, c, name)
}
// A complete dose can span several batches. Never attribute tea from a jug,
// another cup, or a pour before installation to the flow counter.
export function recordManualFlow(s, c, ml) {
  if (!s.ledger.machineLog || !ml || s.auto) return
  if (!c.tea) c.manualFlow = { day: s.day, ml: 0 }
  if (c.manualFlow?.day === s.day) c.manualFlow.ml += ml
}
function recordDose(log, delta) {
  const d = (log.manual ??= { cups: 0, over: 0, under: 0, recent: [] })
  d.cups++
  if (delta > 0) d.over += delta
  else d.under -= delta
  d.recent.push(delta)
  if (d.recent.length > 4) d.recent.shift()
}
export function tapFeedback(s) {
  const recent = s.ledger.machineLog?.manual?.recent
  if (s.auto || !recent || recent.length < 4) return ''
  const avg = Math.round(recent.reduce((n, x) => n + x, 0) / recent.length)
  if (recent.every((x) => x >= 4))
    return '近四杯平均多 ' + avg + ' ml · 可提前收小流量'
  if (recent.every((x) => x <= -4))
    return '近四杯平均少 ' + -avg + ' ml · 对准配方线补足'
  return ''
}
export function soldTrace(s, c, target) {
  const log = s.ledger.machineLog
  if (!log) return
  if (
    target &&
    c.manualFlow?.day === s.day &&
    Math.abs(c.manualFlow.ml - c.tea) < 1e-6
  )
    recordDose(log, c.tea - target)
  // Compare the original texture deadline to the real accepted handoff.
  // A pocket change must not create a new cup or count the sale twice.
  if (
    c.meteredMelt?.day === s.day &&
    c.slushUntil > c.meteredMelt.at &&
    (c.meteredMelt.earned || c.chillStart == null || c.chillStart < s.time)
  ) {
    const cold = (log.cold ??= { sold: 0, past: 0 })
    cold.sold++
    if (s.time >= c.meteredMelt.at) cold.past++
  }
  if (c.trace?.day !== s.day) return
  for (const name of c.trace.devices) log.rows[name].sold++
  log.sold++
}
export function showMachineLog(days, add, line, weekly = days.length > 1) {
  const logs = days.map((d) => d.machineLog).filter(Boolean)
  if (!logs.length) return
  const total = { rows: {} }
  let sold = 0
  for (const log of logs) {
    sold += log.sold
    for (const [name, data] of Object.entries(log.rows)) {
      const r = row(total, name)
      r.days = (r.days ?? 0) + 1
      r.touched += data.touched
      r.sold += data.sold
      if (data.ends?.length) r.batches = (r.batches ?? 0) + data.ends.length
    }
  }
  potReport(logs, add, line, weekly)
  barReport(logs, add, line)
  const cycles = logs.filter((l) => l.pressUse)
  if (cycles.length) {
    const sum = (key) =>
      cycles.reduce((total, l) => total + (l.pressUse[key] ?? 0), 0)
    line(
      '五杯锤 · 落锤 ' + sum('hits') + ' 下',
      '启动 ' + sum('starts') + ' 次 · 冲洗 ' + sum('washes') + ' 次',
    )
    if (sum('timed')) line('其中定时自洗', sum('timed') + ' 次')
    if (cycles.some(({ pressUse: u }) => u.washes - (u.timed ?? 0) >= 3))
      add(
        'small',
        '一班手动洗锤至少三次。单人按 Shift + J，趁等客先洗。想让机器记着，找感应牌下的定时洗锤。',
      )
    add(
      'small',
      (weekly ? '有动作记录 ' + cycles.length + ' 天。' : '') +
        '接入后逐次记。联动和空转都计启动，停机不算。',
    )
  }
  const doses = logs.filter((l) => l.manual).map((l) => l.manual)
  if (!doses.length || Object.keys(total.rows).length)
    line(
      doses.length ? '自动设备 · 参与交付' : '计件器 · 参与交付',
      sold + ' 杯',
      'dash',
    )
  if (doses.length) {
    const sum = (k) => Math.round(doses.reduce((n, d) => n + d[k], 0))
    line(
      '手阀实交 ' + sum('cups') + ' 杯',
      '多接 ' + sum('over') + ' ml · 少接 ' + sum('under') + ' ml',
      'dash',
    )
    add(
      'small',
      '逐杯对照交付配方，多和少分别累计。只计茶底全由手阀接入、未分茶的杯子。',
    )
  }
  const chilled = logs.reduce((n, l) => n + (l.cold?.sold ?? 0), 0)
  if (chilled) {
    const past = logs.reduce((n, l) => n + (l.cold?.past ?? 0), 0)
    line(
      '保冷后交付 ' + chilled + ' 杯冰沙',
      '其中 ' + past + ' 杯已过原融化时刻',
    )
    add(
      'small',
      '按第一次记录到的入袋前时限对照实际交杯。换袋只算一次，不估算省下的退款。',
    )
  }
  if (!Object.keys(total.rows).length) {
    if (doses.length) return
    add(
      'small',
      '暂无自动设备。定量阀、糖泵读签头、奶壶、双热垫、五杯锤、单杯感应、偏心锤头、电动压头、联动泵、搅拌机、接杯架、双头压盖和摇茶机会自动接入。',
    )
    return
  }
  add(
    'small',
    (weekly ? '有记录 ' + logs.length + ' 天 · ' : '') +
      '加工份数 / 其中已交付',
  )
  for (const [name, r] of Object.entries(total.rows))
    line(
      name +
        (weekly ? ' · ' + r.days + '天' : '') +
        (r.batches ? ' · ' + r.batches + ' 锅' : ''),
      r.touched || r.batches ? r.touched + ' / ' + r.sold : '未加工',
    )
  add(
    'small',
    '从安装时起计。同一台反复加工一份只算一次。分茶不复制记录，倒空重接另计。多台接力只交一杯，各行不能相加。',
  )
  if (
    total.rows.五杯锤 &&
    !total.rows.五杯锤.touched &&
    days.some((d) => d.handHits && d.machineLog?.rows.五杯锤)
  )
    add(
      'small',
      '这段有手捣，计件器没记到五杯锤加工。单人跟单时，接到一杯瓜茶可按 N 试用左排。',
    )
  const packs = days.reduce((sum, d) => sum - (d.flows?.柠檬片 ?? 0), 0)
  if (packs && total.rows.电动压头 && !total.rows.电动压头.touched) {
    add(
      'small',
      '本段拆包花了 ' +
        money(packs) +
        '，计件器没记到电切装杯。后门订整筐，冲洗后放上架才能电切。',
    )
  }
  const costs = deviceCosts(days[0].machineLog)
  if (!costs.length) return
  add('p', '设备原价 ÷ 参与交付杯数', 'dash')
  add(
    'small',
    '累计到第 ' + days[0].day + ' 天，按各自接入后的记录。只摊原价，不再扣款。',
  )
  for (const { name, from, cents, sold, perCup } of costs) {
    line(
      name + ' · ' + money(cents),
      sold
        ? (perCup < 1 ? '不足 ¥0.01' : money(Math.round(perCup))) + ' / 杯'
        : '尚无交付',
    )
    add('small', '从第 ' + from + ' 天有记录起，参与交付 ' + sold + ' 杯')
  }
  add(
    'small',
    '同杯可经过多台设备。分摊变低，只说明用得多，回本还要看多赚了多少。',
  )
}

// The owner may install a meter at closing time. Only full, consecutive
// shifts with actual sales count. Comment once as the streak reaches three.
export function idleReply(s) {
  if (!s.ledger.machineLog || s.history.length < 2) return
  const days = [
    { ...s.ledger, day: s.day, cups: s.served },
    ...s.history.slice(0, 3),
  ]

  for (const name of Object.keys(s.ledger.machineLog.rows)) {
    const idle = (d, i) =>
      d.day === s.day - i &&
      d.cups > 0 &&
      d.machineLog?.at === 0 &&
      d.machineLog.rows[name]?.touched === 0 &&
      !d.machineLog.rows[name].ends?.length &&
      !d.purchases?.some((p) => p.name === name && p.at > 0)
    if (days.slice(0, 3).every(idle) && !(days[3] && idle(days[3], 3))) {
      const sold = days.slice(0, 3).reduce((n, d) => n + d.cups, 0)
      return (
        '三天卖了 ' +
        sold +
        ' 杯，' +
        name +
        '一杯没碰。它那块台面，你收它租金了吗？'
      )
    }
  }
}

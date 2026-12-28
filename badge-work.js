// A bounded table, keyed by work area rather than changing dialogue or
// order numbers. Every decision is charged to exactly one destination.
const areas = [
  ['杯垫和接杯', '先看接杯排离上一站多远，再试双手接两杯。'],
  ['红茶壶', '忙时自己接一对红茶，给阿满腾出封杯时间。'],
  ['鲜奶', '试试两杯一起交接，先备够一对杯的奶。'],
  ['糖泵', '同排留两只待压糖的杯，试试双手接杯。'],
  ['珍珠', '试试先舀好珍珠再交杯，留样比较。'],
  ['冰台和补冰', '看接杯明细，分清去后门取冰和前台加冰。'],
  ['旧封口合计', '旧记录未分手工和双头，请重新留样。'],
  ['装袋和出餐', '先摆空袋，给取餐台前留条路。'],
  ['其余工位', '回热图看走得最多的区域。'],
  ['无目标', '含候单、等料和休息。'],
  ['手扣和手摇', '试试把封杯台挪近上一站，留样再比。'],
  ['送双头', '试试绿垫交单杯、左排交成对杯，留样再比。'],
  ['机座接杯', '先看是谁在送杯，试试两杯一起取。'],
]
// Keep slot 6 exclusively for unsplit rows in older saves.
const hand = 10,
  machine = 11,
  pickup = 12
function destinationTask(w) {
  return w.task === '借过一下！' ? w.blockedTask : w.task
}
export function toHeads(w) {
  const task = destinationTask(w)
  return task === '上压盖机' || task === '上摇茶机'
}
export function workArea(w, head = false) {
  const id = w.target
  if (toHeads(w)) return machine
  if (head) {
    const task = destinationTask(w)
    if (task === '接杯' || task === '再接一杯' || task === '等压盖松夹')
      return pickup
  }
  if (Number.isInteger(id) || id === '接杯架') return 0
  switch (id) {
    case '接红茶':
      return 1
    case '鲜奶':
      return 2
    case '糖泵':
    case '读签头':
      return 3
    case '珍珠锅':
    case '珍珠盒':
      return 4
    case '加冰':
    case '制冰机':
    case '四份冰':
    case '保冷冰':
      return 5
    case '封杯':
    case '摇匀':
      return hand
    case '出餐':
    case '打包袋':
    case '撑袋架':
    case '甲位':
    case '乙位':
      return 7
    default:
      return id == null ? 9 : 8
  }
}
export function recordWork(bucket, area, delta, closure = false) {
  const work = (bucket.work ??= { partial: true, rows: {} })
  if (!work.split) {
    work.split = true
    work.partial = true
  }
  const row = (work.rows[area] ??= { metres: 0, seconds: 0, blocked: 0 })
  row.metres += delta
  if (closure) row.actions = (row.actions ?? 0) + 1
}
// Some handoffs skip badge decisions while the worker releases a tool.
// Charge the actual elapsed interval, including fractions on either side
// of a sample split. Distance stays on the decision.
export function advanceWork(s, dt) {
  if (!s.staff || !s.monitor || dt <= 0) return
  const area = s.monitor.workArea
  if (area == null || !s.ledger.motion) return
  for (const bucket of [s.monitor.current, s.ledger.motion]) {
    if (!bucket.work?.rows[area]) recordWork(bucket, area, 0)
    const row = bucket.work.rows[area]
    row.seconds += dt
    if (s.staff.task === '借过一下！') row.blocked += dt
  }
}
export function workRows(current, reference) {
  return areas
    .map(([name, advice], i) => ({
      name,
      advice,
      now: current.work?.rows[i],
      old: reference?.work?.rows[i],
      station: i !== 9,
    }))
    .filter((r) => r.now || r.old)
}
export function workTip(rows, current, reference) {
  if (
    current?.cups &&
    current.cups === reference?.cups &&
    current.work?.split &&
    reference.work?.split &&
    !current.work.partial &&
    !reference.work.partial
  ) {
    const diff = (r) => (r.now?.metres ?? 0) - (r.old?.metres ?? 0)
    const changed = rows
      .filter((r) => r.station && Math.abs(diff(r)) >= 0.1)
      .sort((a, b) => Math.abs(diff(b)) - Math.abs(diff(a)))[0]
    if (changed) {
      const d = diff(changed)
      return (
        '路程变化最大 · ' +
        changed.name +
        (d > 0 ? '多走 ' : '少走 ') +
        Math.abs(d).toFixed(1) +
        ' 米。两段做的同款吗？'
      )
    }
  }
  const active = rows.filter((r) => r.station && r.now)
  const blocked = active
    .filter((r) => r.now.blocked >= 0.5 - 1e-8)
    .sort((a, b) => b.now.blocked - a.now.blocked)[0]
  if (blocked) return blocked.name + '方向受阻最多，回热图看有没有人挡路。'
  const far = active
    .filter((r) => r.now.metres > 0.05)
    .sort((a, b) => b.now.metres - a.now.metres)[0]
  return far && '走向' + far.name + '最远。' + far.advice
}
export function workReading(row, bucket) {
  if (!bucket?.work || (!row && (bucket.work.partial || !bucket.work.split)))
    return '—'
  return row
    ? [row.metres, row.seconds, row.blocked]
        .map((v) => v.toFixed(1))
        .join('  /  ')
    : '0  /  0  /  0'
}
export function sealingCounts(work) {
  if (!work) return '—'
  const { rows } = work
  const prefix = !work.split || work.partial ? '部分 ' : ''
  if (prefix && !rows[hand] && !rows[machine]) return '—'
  return (
    prefix + (rows[hand]?.actions ?? 0) + ' / ' + (rows[machine]?.actions ?? 0)
  )
}
export function showSealing(work, add, line, shown) {
  if (!work) return
  const { rows } = work
  if (!rows[hand] && !rows[machine] && !rows[pickup]) return
  line('工牌 · 手扣 / 送压次数', sealingCounts(work))
  for (const i of [hand, machine, pickup]) {
    const row = rows[i]
    if (row && !shown?.has(row))
      line(
        areas[i][0],
        row.metres.toFixed(1) + ' 米 · ' + row.seconds.toFixed(1) + ' 秒',
      )
  }
  add(
    'small',
    '只计阿满。送压按启动计，送双头也含单独送摇。机座接杯含等松夹，后台机时另计。',
  )
}
export function showWork(bucket, add, line) {
  if (!bucket?.work) return
  const rows = workRows(bucket)
  const tip = workTip(rows)
  if (!tip) return
  const top = rows
    .filter((r) => r.station)
    .sort((a, b) => b.now.metres - a.now.metres)
  const jam = top
    .filter((r) => r.now.blocked)
    .sort((a, b) => b.now.blocked - a.now.blocked)[0]
  add(
    'small',
    '阿满工牌 · ' +
      (bucket.work.partial ? '续录部分' : '记录期间') +
      ' · 米 / 用时秒 / 其中受阻秒',
  )
  for (const r of new Set([top[0], jam]))
    if (r) line(r.name, workReading(r.now, bucket))
  add('small', tip)
  showSealing(bucket.work, add, line, new Set([top[0]?.now, jam?.now]))
}

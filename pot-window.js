export function potCounter(s) {
  const log = s.ledger?.machineLog
  if (log)
    return (log.pot ??= {
      from: s.time,
      heat: 0,
      parallel: 0,
      lift: 0,
      manual: 0,
      motor: 0,
    })
}
// Time in the pot is not time lost. Count the part of each actual pour
// which landed in a cup while a batch was boiling or resting.
export function potWindow(s, dt, rest, expiry) {
  const totals = potCounter(s)
  if (!totals || dt <= 0) return 0
  const p = s.kitchen.pot
  if (!['boiling', 'rest', 'drain'].includes(p.stage)) return 0
  const done = p.end + rest
  const hot = Math.min(dt, Math.max(0, done - s.time))
  totals.heat += hot
  // An unstirred batch will clot, never reaching the drain stage.
  if (p.stage === 'drain' || (!s.pearlLift && (s.stirrer || p.stirs >= 3))) {
    totals.lift += Math.max(
      0,
      Math.min(s.time + dt, expiry(p)) - Math.max(done, s.time),
    )
  }
  return hot
}

// Sample the whole shop at each payment crossing, including work on
// other orders. Never invent a split across a gap in counter coverage.
export function potMark(s, run, index, paid) {
  const pot = s.ledger.machineLog?.pot
  if (!pot) return
  const marks = (run.potMarks ??= [])
  marks[index] = { ...pot, paid }
}

const seconds = (t) => t.toFixed(1) + ' 秒'
export function potSegment(run, i, line) {
  const mark = run.potMarks?.[i]
  if (!mark) return
  const prev = i
    ? run.potMarks[i - 1]
    : { from: 0, heat: 0, parallel: 0, lift: 0 }
  if (!prev || prev.from !== mark.from) return
  const heat = mark.heat - prev.heat,
    lift = mark.lift - prev.lift
  if (!(heat || lift)) return
  line('截至实收 ' + mark.paid + ' 杯 · 全店煮焖', seconds(heat))
  line(
    '同时接茶 / 等提篮',
    seconds(mark.parallel - prev.parallel) + ' / ' + seconds(lift),
  )
}

export function potReport(logs, add, line, weekly) {
  const samples = logs.map((l) => l.pot).filter(Boolean)
  const sum = (k) => samples.reduce((n, p) => n + p[k], 0)
  if (!sum('heat') && !sum('lift') && !sum('manual') && !sum('motor')) return
  line('珍珠锅 · 煮焖', seconds(sum('heat')), 'dash')
  line(
    '搅拌、提篮、拌糖',
    '手动 ' + sum('manual') + ' 次 · 自动 ' + sum('motor') + ' 次',
  )
  line('其中茶阀同时入杯', seconds(sum('parallel')))
  line('焖好后等提篮', seconds(sum('lift')))
  if (!weekly && sum('heat') >= 18 && !sum('parallel'))
    add('small', '下锅搅开，趁焖珠接茶、加奶糖。手动提篮记得留只空手。')
  add(
    'small',
    (weekly ? '有记录 ' + samples.length + ' 天。' : '') +
      '接入后全店合计，手动含店员。茶阀只算流进杯里的部分，等提篮期间也能干别的。',
  )
}

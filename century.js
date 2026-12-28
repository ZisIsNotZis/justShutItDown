import { potMark, potSegment } from './pot-window.js'
import { schoolParty } from './school-party.js'
import { waitDeadline } from './wait-deadline.js'
function crew(s, o) {
  return (
    (o.catering ? '送餐组去冰 · ' : '') +
    ([s.ledger.pairedTime && '联机', s.staff && '阿满', s.prepper && '小禾']
      .filter(Boolean)
      .join('＋') || '单人')
  )
}
export function markPayment(s, o, paid, count) {
  if (schoolParty(o) && o.qty === 100) {
    const key = o.event === '校庆' ? 'festivalRun' : 'strikeRun'
    const run = (s.ledger[key] ??= {
      event: o.event,
      id: o.id,
      limit: waitDeadline(o),
      splits: [],
    })
    if (run.id !== o.id) return
    const n = Math.floor(paid / 25)
    if (n > Math.floor((paid - count) / 25)) {
      run.splits[n - 1] = s.time
      potMark(s, run, n - 1, paid)
    }
    if (paid === 100) run.crew = crew(s, o)
    return
  }
  if (!o.admin || o.qty !== 100) return
  const run = (s.ledger.century ??= {
    id: o.id,
    splits: [],
    ...(o.catering && { catering: true }),
  })
  if (run.id !== o.id) return
  const next = (run.splits.length + 1) * 25
  if (paid - count < next && paid >= next) {
    potMark(s, run, run.splits.length, paid)
    run.splits.push(Math.round(s.time * 10) / 10)
    run.crew = crew(s, o)
    if (paid === 100) run.timely = s.time <= waitDeadline(o)
  }
}
function delta(time, ref) {
  const diff = Math.round((time - ref) * 10)
  return !diff ? '持平' : (diff < 0 ? '快' : '慢') + Math.abs(diff) / 10 + '秒'
}
export function chase(s, o) {
  if (schoolParty(o) && o.qty === 100 && o.left) {
    const left = waitDeadline(o) - s.time
    const run = s.ledger?.[o.event === '校庆' ? 'festivalRun' : 'strikeRun']
    const best = s.calls?.schoolTimes?.[o.event]?.[crew(s, o)]
    const n = run && run.id === o.id ? run.splits.length : 0
    const pace =
      best && n < 4
        ? '\n同班底第' +
          best.day +
          '天 · ' +
          (n + 1) * 25 +
          '杯 ' +
          best.splits[n].toFixed(1) +
          '秒' +
          (n && run.splits[n - 1] != null
            ? ' · 上段累计' + delta(run.splits[n - 1], best.splits[n - 1])
            : '')
        : ''
    return (
      '\n' +
      o.event +
      ' · ' +
      (left < 0
        ? '已久等 ' + Math.ceil(-left) + ' 秒，抓紧送余杯'
        : '离久等还剩 ' +
          Math.floor(left) +
          ' 秒 · 每杯约 ' +
          (left / o.left).toFixed(1) +
          ' 秒') +
      pace
    )
  }
  if (!o.admin || o.qty !== 100) return ''
  const splits = s.ledger.century?.splits ?? []
  const best = s.calls?.centuries?.[crew(s, o)]
  const n = splits.length
  const comparison =
    n && best ? ' · 上段累计' + delta(splits[n - 1], best.splits[n - 1]) : ''
  return (
    (o.catering ? '\n送餐组去冰' : '\n年会') +
    '追时 · 07:00 起算 · ' +
    (n + 1) * 25 +
    '杯' +
    (best ? '纪录 ' + best.splits[n] + '秒' : '首次计时') +
    comparison
  )
}
function recordReason(d, late) {
  return [
    late,
    d.errors && '退杯',
    d.missed && '取消',
    d.spilled && '洒漏',
    d.reputation?.卫生 && '卫生扣分',
    d.net <= 0 && '净现金未转正',
  ]
    .filter(Boolean)
    .join('、')
}

// School and teardown have different ingredients and work rhythms. Keep
// just the four crossings for each team, never a linked chain of reports.
export function scoreSchool(log, d) {
  if (d.legacy || d.opened == null) return
  for (const run of [d.festivalRun, d.strikeRun]) {
    if (!run?.crew || !schoolParty(run) || !Number.isFinite(run.limit)) continue
    const { splits, event, crew } = run
    if (
      !Number.isSafeInteger(d.day) ||
      !Number.isFinite(d.net) ||
      splits?.length !== 4 ||
      ![0, 1, 2, 3].every(
        (i) => Number.isFinite(splits[i]) && splits[i] >= (splits[i - 1] ?? 0),
      )
    )
      continue
    const receipt = d.groups?.[run.id]
    if (receipt?.paid !== 100 || receipt.last?.at !== splits[3]) continue
    const records = (log.schoolTimes ??= {})
    const board = (records[event] ??= {})
    const prev = board[crew]
    if (prev) run.previous = prev
    run.reason = recordReason(d, splits[3] > run.limit && '客人久等')
    if (run.reason || (prev && prev.splits[3] <= splits[3])) continue
    board[crew] = { day: d.day, splits: [...splits] }
    run.record = true
    if (prev) {
      const saved = delta(splits[3], prev.splits[3])
      const last = delta(splits[3] - splits[2], prev.splits[3] - prev.splits[2])
      run.reply =
        '梁叔「' +
        event +
        '还是这帮人，跟第' +
        prev.day +
        '天比，' +
        (saved === '持平' ? '掐到十分之一秒都分不出来。' : saved + '。') +
        '最后一段' +
        last +
        (last.startsWith('慢')
          ? '。前面攒的工夫，差点又给搭进去。'
          : event === '校庆'
            ? '。双份珠那摊，你来盯，我放心。'
            : '。全糖一百杯，我光数空瓶都得数两遍。') +
        '」'
    }
  }
}

export function scoreCentury(log, d) {
  const run = d.century
  if (!run || run.splits.length !== 4) return
  const { crew, splits } = run
  const board = (log.centuries ??= {})
  const prev = board[crew]
  if (prev) run.previous = prev
  run.reason = recordReason(d, run.catering && !run.timely && '装车久等')
  const festival = d.festivalRun
  if (
    !run.catering &&
    !log.doubleWin &&
    !run.reason &&
    run.timely &&
    !d.witness &&
    d.groups?.[festival?.id]?.paid === 100 &&
    festival?.splits[3] != null &&
    festival.splits[3] <= festival.limit
  ) {
    d.doubleQuote =
      '年会一百杯，校庆' +
      d.groups[festival.id].bags +
      '袋也齐了。两拨人都没等急。以后你说开店容易，我信。换我上，我不干。'
    log.doubleWin = { day: d.day, quote: d.doubleQuote }
  }
  if (run.reason || (prev && prev.splits[3] <= splits[3])) return
  board[crew] = { day: d.day, splits: [...splits] }
  run.record = true
  if (prev && !d.won && !d.street && !d.plaque)
    d.quote =
      '梁叔「同样是' +
      crew +
      '，百杯比第' +
      prev.day +
      '天' +
      delta(splits[3], prev.splits[3]) +
      '。你这店我得重新排队了。」'
}
export function printCentury(run, line) {
  if (!run?.splits.length) return
  const prev = run.previous
  line(
    (run.catering ? '百杯追时 · ' : '年会追时 · ') + run.crew,
    run.reason
      ? '未入榜 · ' + run.reason
      : run.record
        ? '新纪录'
        : prev
          ? '对照第 ' + prev.day + ' 天'
          : '未完单',
    'dash',
  )
  line(
    '07:00 起算 · 模拟秒',
    prev ? '分段对比第 ' + prev.day + ' 天' : '累计 / 本段',
  )
  run.splits.forEach((t, i) => {
    const part = t - (run.splits[i - 1] ?? 0)
    const diff = prev
      ? ' · ' + delta(part, prev.splits[i] - (prev.splits[i - 1] ?? 0))
      : ''
    line((i + 1) * 25 + ' 杯 · ' + t + ' 秒', part.toFixed(1) + ' 秒' + diff)
    potSegment(run, i, line)
  })
}

// Each crossing records payment, including bags that straddle a milestone.
export function printFestival(run, line) {
  if (!run) return
  const end = run.splits[3]
  line(
    (run.event ?? '校庆') + ' · 久等线 ' + run.limit.toFixed(1) + ' 秒',
    end == null
      ? '未交齐'
      : end === run.limit
        ? '正好压线'
        : end < run.limit
          ? '提前 ' + (run.limit - end).toFixed(1) + ' 秒'
          : '迟了 ' + (end - run.limit).toFixed(1) + ' 秒',
    'dash',
  )
  run.splits.forEach((t, i) => {
    if (t == null) return
    const prev = i === 0 ? 0 : run.splits[i - 1]
    line(
      (i + 1) * 25 + ' 杯 · ' + t.toFixed(1) + ' 秒',
      prev == null
        ? '前段无记录'
        : (i ? '本段 ' : '含开早 ') + (t - prev).toFixed(1) + ' 秒',
    )
    if (run.previous && prev != null) {
      const ref = run.previous.splits
      line(
        '本段对照第 ' + run.previous.day + ' 天',
        delta(t - prev, ref[i] - (ref[i - 1] ?? 0)),
      )
    }
    potSegment(run, i, line)
  })
  if (run.reason || run.record || run.previous)
    line(
      run.crew + ' · 七点起算',
      run.reason
        ? '未入榜 · ' + run.reason
        : run.record
          ? '新纪录'
          : '未超过第 ' + run.previous.day + ' 天',
      'dash',
    )
  if (run.reply) line('梁叔回话', run.reply)
}

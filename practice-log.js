// Record the first handoff, even if the player only pauses several orders later.
// Reviews are a bounded feed. Compare object identities to ignore old entries,
// including old returns whose resolution was updated during this attempt.
export function practiceLog(shop, baseline) {
  const old = new Set(shop.book.reviews)
  let first
  function sample() {
    if (shop.day !== baseline.day || first || shop.served <= baseline.served)
      return
    const opening =
      baseline.phase === 'prep' && shop.ledger.opened != null
        ? shop.ledger.opened - baseline.time
        : null
    first = {
      total: shop.time - baseline.time,
      opening,
      count: shop.served - baseline.served,
    }
  }
  function read() {
    sample()
    if (shop.day !== baseline.day) return null
    const diff = (key) => (shop.ledger[key] ?? 0) - (baseline.ledger[key] ?? 0)
    const count = (kind) =>
      (shop.ledger.reputation?.[kind] ?? 0) -
      (baseline.ledger.reputation?.[kind] ?? 0)
    const recent = shop.book.reviews.filter((v) => !old.has(v))
    return {
      first,
      spilled: Math.ceil(diff('spilled')),
      missed: diff('missed'),
      returns: count('退杯'),
      late: count('久等'),
      review: recent.find((v) => v.kind !== '好评') ?? recent[0],
    }
  }
  return { sample, read }
}

function handoff(first) {
  const { total, opening, count } = first
  return (
    '首次交付 ' +
    count +
    ' 杯用时 ' +
    total.toFixed(1) +
    ' 秒' +
    (opening == null
      ? ''
      : '（开门前 ' +
        opening.toFixed(1) +
        ' 秒，开门后 ' +
        (total - opening).toFixed(1) +
        ' 秒）')
  )
}
function outcomes(log) {
  return [
    log.spilled && '洒了 ' + log.spilled + ' ml',
    log.returns && '退杯 ' + log.returns + ' 次',
    log.missed && '取消 ' + log.missed + ' 杯',
    log.late && '久等 ' + log.late + ' 次',
  ]
    .filter(Boolean)
    .join(' · ')
}
export function describePractice(log, previous) {
  if (!log) return ''
  const lines = []
  if (log.first) lines.push(handoff(log.first))
  if (outcomes(log)) lines.push('本次 · ' + outcomes(log))
  if (log.review) lines.push(log.review.guest + '「' + log.review.reason + '」')
  if (previous?.first || (previous && outcomes(previous)))
    lines.push(
      ['上次', previous.first && handoff(previous.first), outcomes(previous)]
        .filter(Boolean)
        .join(' · '),
    )
  return lines.join('\n')
}

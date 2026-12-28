// The host keeps a single sequence per shift. No inference from stock:
// late saves, the reserve tank and failed handoffs must not fill gaps.
export function markOpening(s, key, at = s.time) {
  const m = s.ledger?.morningSteps
  if (!m || s.ledger.legacy || m.sale != null) return
  m[key] ??= at
  if (key === 'sale' && s.ledger.hostLesson) {
    const topic = lessonTopic(m, s.calls?.firstSlip)
    if (topic) {
      s.ledger.lessonTopic = topic
      if (s.history[0]?.lessonTopic === topic) s.ledger.repeatLesson = true
    }
  }
}

const labels = {
  heat: '开机',
  steep: '投茶',
  redStart: '红壶投包',
  redLift: '红壶提篮',
  pearlStart: '下干珠',
  pearlReady: '首批拌好',
  fruit: '首份瓜',
  lift: '提篮',
  open: '开门',
  sale: '首笔交付',
}

function lessonTopic(steps, first) {
  const { steep, fruit, heat, lift, open, sale, redLift, pearlReady } = steps
  if (
    first?.opened != null &&
    open < first.opened - 1 &&
    sale - open > first.at - first.opened + 1
  )
    return '放客'
  if (redLift <= open && pearlReady <= open) return '红茶珍珠'
  if (pearlReady <= open) return '珍珠'
  if (redLift <= open) return '红壶'
  if (fruit > steep && fruit < lift) return '并行'
  if (fruit < heat) return '通电'
  if (open < steep && lift <= sale) return '晚泡'
  if (lift <= open) return '备茶'
}

export function openingNotes(s) {
  const l = s.ledger
  if (!l.morningSteps || l.legacy) return
  const first = s.calls?.firstSlip
  return {
    steps: { ...l.morningSteps },
    lesson: l.hostLesson,
    quiet: l.repeatLesson,
    ...(first &&
      first.day < s.day && {
        first,
        count: l.byFirstSlip || 0,
        best: s.calls.morningBest?.count ?? first.count,
      }),
  }
}

function seconds(n) {
  return n.toFixed(1) + ' 秒'
}

export function showMorning(notes, now, add, line, closed = false) {
  if (!notes) return
  const { steps, first, count, best, lesson } = notes
  const events = Object.entries(steps)
    .filter(([key, at]) => labels[key] && Number.isFinite(at))
    .sort((a, b) => a[1] - b[1])
  if (!events.length && !first) return
  if (first && !closed) {
    const left = first.at - now
    line(
      '早班小票 · ' + count + ' 杯',
      left < -1e-8 ? '计数截止' : '还剩 ' + seconds(Math.max(0, left)),
      'dash',
    )
    add(
      'small',
      '第 ' +
        first.day +
        ' 天首笔用时 ' +
        seconds(first.at) +
        ' · 同时刻纪录 ' +
        best +
        ' 杯。打烊再看能否留名。',
    )
  }
  if (!events.length) return
  line(lesson ? '梁叔的跟班笔记' : '开早顺序', '从 07:00 算起', 'dash')
  add(
    'small',
    events
      .map(([key, at]) => labels[key] + ' ' + at.toFixed(1) + 's')
      .join(' → '),
  )
  if (steps.sale == null) return
  if (first && steps.sale !== first.at) {
    const delta = steps.sale - first.at
    if (Math.abs(delta) >= 0.05)
      line(
        '首笔比留票那天',
        (delta < 0 ? '早 ' : '晚 ') + seconds(Math.abs(delta)),
      )
  }
  const topic = lesson && !notes.quiet && lessonTopic(steps, first)
  if (first?.opened != null && steps.open != null) {
    const before = steps.open - first.opened
    const after = steps.sale - steps.open - (first.at - first.opened)
    const diff = (n) =>
      Math.abs(n) < 0.05
        ? '持平'
        : (n < 0 ? '少 ' : '多 ') + seconds(Math.abs(n))
    add('small', '开门前' + diff(before) + ' · 开门到首笔' + diff(after))
    if (topic === '放客') {
      add(
        'aside',
        '梁叔「门倒是开早了。开门到递杯，多了 ' +
          seconds(after) +
          '。明早我站门口，你说几点放人？」',
      )
      return
    }
  }
  if (!topic) return
  let text
  if (topic === '红茶珍珠')
    text = '我还想帮你拌两下。门都没开，珍珠拌好了，红壶也提了篮。我去擦桌子吧。'
  else if (topic === '珍珠')
    text = '门还没开，珍珠就拌好了。下回我负责搅，你可别嫌我慢。'
  else if (topic === '红壶')
    text = '红壶提了篮才开门。我头一回来，光记得你开门那一下了。'
  else if (topic === '并行')
    text = '我还在盯着茶桶，你那边瓜都切出来了。我明早站砧板这边。'
  else if (topic === '通电')
    text = '先切瓜再通电，水打算等你切完才开始热？明早我先进门开机。'
  else if (topic === '晚泡')
    text = '门开了才投茶。下回我来排第一，看咱俩谁先急。'
  else if (topic === '备茶')
    text = '门一开就有茶。你当初连麦，光跟我说过门开了以后那半截。'
  if (text) add('aside', '梁叔「' + text + '」')
}

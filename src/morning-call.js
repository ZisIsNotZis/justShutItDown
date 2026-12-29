// Each bar uses the same origin and scale. The interval after opening
// includes waiting for a visitor or a booked pickup, not just labour.
export function morningBars(s) {
  const day = s.history[0]
  const steps = day?.morningSteps
  if (!steps || day.legacy) return []
  const bars = []
  const add = (label, open, sale) => {
    if (
      Number.isFinite(open) &&
      open >= 0 &&
      Number.isFinite(sale) &&
      sale >= open
    )
      bars.push({ label, open, sale })
  }
  add('今天', steps.open, steps.sale)
  const old = s.calls?.firstSlip
  if (bars.length && old?.day < day.day)
    add('第' + old.day + '天', old.opened, old.at)
  return bars
}

export function morningReply(s) {
  const day = s.history[0]
  const m = day.morningSteps
  const question = day.hostLesson
    ? '梁叔，今天学到哪一步了？'
    : '七点到店，头一件事干啥？'
  if (!m || day.legacy || (day.cups && (m.open == null || m.sale == null)))
    return [question, '这天没留开早记录，咱就别靠猜了。', '下次从通电开始记']
  const [today, first] = morningBars(s)
  if (!today) {
    const work =
      m.pearlReady != null
        ? '珍珠都拌好了。'
        : m.redLift != null
          ? '红茶都滤好了。'
          : ''
    return [
      question,
      work +
        (m.open == null
          ? '你这门没开，街坊得隔着玻璃买啊？'
          : '门开了，第一张收款小票还没等来。'),
      '今天没有首笔交付记录',
    ]
  }
  const { open, sale } = today
  const receipt = day.firstHandoff
  const stamp =
    '首笔' +
    (receipt ? ' ' + receipt.count + ' 杯' : '') +
    ' · ' +
    sale.toFixed(1) +
    ' 秒'
  const context =
    receipt?.pickupAt != null
      ? '从七点算，约好第 ' +
        receipt.pickupAt.toFixed(1) +
        ' 秒来取。别把等人也算成手慢。'
      : receipt?.start > open + 5
        ? '这单开门后 ' + (receipt.start - open).toFixed(1) + ' 秒才来。'
        : ''
  let observation
  if (m.pearlReady <= open && m.redLift <= open) {
    observation =
      '开门前红茶提了篮，珍珠也拌好了。' +
      (m.redLift <= m.pearlStart
        ? '下回试试红壶浸着时就开锅，先看水够不够。'
        : day.hostLesson
          ? '你看着锅，我去给你提篮。'
          : '这回没让客人陪你焖珍珠。')
  } else if (m.pearlReady > open && m.pearlStart >= open) {
    observation = '开门后才下干珠。明早先看预订，有人要珠就早点开锅。'
  } else if (m.redLift <= open && m.lift <= open) {
    observation = '门一开，两种茶底都提过篮了。我光记这俩钟就得腾只手。'
  } else if (m.fruit > m.steep && m.fruit < m.lift) {
    observation =
      '茶泡着，瓜也切出来了。' +
      (day.hostLesson
        ? '你教我这招，我连麦那帮人也得学。'
        : '行，没蹲茶桶边上数秒。')
  } else if (m.fruit < m.heat) {
    observation = '切了瓜才通电。下回进门先按烧水机，水能自己热。'
  } else if (m.redLift <= open || m.lift <= open || m.pearlReady <= open) {
    observation = '开门前就备出了料。当初问你头一件事干啥，可算能答上了。'
  } else observation = '几点开门是一回事，几点能端出茶又是另一回事。'
  const delta = first ? sale - first.sale : 0
  return [
    question,
    observation + context,
    stamp +
      (Math.abs(delta) < 0.05
        ? ''
        : ' · 比留票那天' +
          (delta < 0 ? '早 ' : '晚 ') +
          Math.abs(delta).toFixed(1) +
          ' 秒'),
  ]
}

export function drawMorningBars(el, rows) {
  el.replaceChildren()
  el.hidden = !rows.length
  if (!rows.length) return
  const max = Math.max(1, ...rows.map((r) => r.sale))
  for (const { label, open, sale } of rows) {
    const row = document.createElement('div')
    const caption = document.createElement('div')
    caption.textContent =
      label +
      '　开门前 ' +
      open.toFixed(1) +
      ' 秒 · 门开到交杯 ' +
      (sale - open).toFixed(1) +
      ' 秒'
    const bar = document.createElement('div')
    bar.className = 'opening-bar'
    for (const duration of [open, sale - open]) {
      const band = document.createElement('i')
      band.style.width = (100 * duration) / max + '%'
      bar.append(band)
    }
    row.append(caption, bar)
    el.append(row)
  }
}

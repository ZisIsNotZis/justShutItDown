// The removable tip is shared by the manual pump and ticket reader.
// A separate wash socket leaves the large well free for rods and jugs.
export function tipMissing(s) {
  return ['held', 'washing', 'ready'].includes(s.clean?.tip)
}
export function tipHint(s) {
  switch (s.clean.tip) {
    case 'dirty':
      return '糖嘴有残糖 · 空手拆下送洗'
    case 'held':
      if (s.staff?.hands[0]?.tool === '糖嘴')
        return s.staff.hands[0].washed ? '净嘴在阿满手上' : '阿满正在送洗糖嘴'
      return '糖嘴已拆 · 洗净再装'
    case 'washing':
      return (
        '糖嘴' +
        tipStage(s) +
        ' · ' +
        Math.ceil(s.clean.tipUntil - s.time) +
        ' 秒'
      )
    case 'ready':
      return '净糖嘴在清洗站下层，取回装泵'
    default:
      return '糖嘴已装好'
  }
}
export function tipAction(s, id, h) {
  const a = s.clean,
    c = s.hands[h]
  if (c?.tool === '糖嘴') {
    if (id === '洗糖嘴' || id === '清洗站') {
      s.hands[h] = null
      if (c.washed) {
        a.tip = 'ready'
        return '净糖嘴归架'
      }
      a.tip = 'washing'
      a.tipUntil = s.time + 2
      return '糖嘴冲洗中 · 可留在净架过夜'
    }
    if (id !== '糖泵' || !c.washed)
      return c.washed ? '点糖泵装回净糖嘴' : '送到清洗站下层洗糖嘴'
    if (a.hands[h]) return '先放回净架，洗手再装'
    s.hands[h] = null
    delete a.tip
    return '糖嘴扣好了 · 可以压糖'
  }
  if (c) return '空手取糖嘴'
  if (a.hands[h]) return '先洗手再碰糖嘴'
  if (id === '糖泵' && a.tip === 'dirty') {
    if (s.outlets?.sugar > s.time) return '等奶糖出料，收手后再拆'
    if (s.staff) delete s.staff.tipJob
    s.hands[h] = { tool: '糖嘴' }
    a.tip = 'held'
    return '拆下糖嘴 · 点清洗站下层送洗'
  }
  if (id === '洗糖嘴' && a.tip === 'ready') {
    if (s.staff && s.hands !== s.staff.hands) delete s.staff.tipJob
    s.hands[h] = { tool: '糖嘴', washed: true }
    a.tip = 'held'
    return '拿好净糖嘴 · 点后场糖泵安装'
  }
  return tipHint(s)
}
export function advanceTip(s) {
  if (s.clean.tip === 'washing' && s.time + 1e-8 >= s.clean.tipUntil) {
    s.clean.tip = 'ready'
    s.ledger.tipWashes = (s.ledger.tipWashes ?? 0) + 1
    delete s.clean.tipUntil
  }
}

// Separate rinse socket. The clock is compressed for play.
export function tipStage(s) {
  if (s.clean.tip !== 'washing')
    return s.clean.tip === 'ready' ? '取净嘴' : '洗糖嘴'
  const left = s.clean.tipUntil - s.time
  return left >= 1 - 1e-8 ? '冲洗中' : left > 0.35 ? '消毒中' : '排水中'
}
export function idlePump(s) {
  return (
    s.phase === 'service' &&
    !s.book.accepting &&
    !s.book.queue.length &&
    !(s.outlets?.sugar > s.time)
  )
}
export function tipDutyHint(s) {
  const w = s.staff
  if (!w?.active) return ''
  if (w.tipJob || w.hands[0]?.tool === '糖嘴')
    return 'Shift 右键撤派 · 已拆的会送洗'
  if (s.clean.tip === 'dirty' && idlePump(s)) return 'Shift 左键派阿满拆洗'
  if (['washing', 'ready'].includes(s.clean.tip))
    return 'Shift 左键派阿满洗好装回'
  return ''
}
export function tipDuty(s, id, h) {
  const w = s.staff
  if (!w) return '先请阿满'
  if (s.hands[h]) return '空手派工'
  if (h === 1) {
    delete w.tipJob
    if (w.hands[0]?.tool === '糖嘴' && w.hands[0].washed)
      w.hands[0].returnTip = true
    return w.hands[0]?.tool === '糖嘴'
      ? '阿满：手里这支送回净架。'
      : '糖嘴交还给你'
  }
  if (!w.active) return '先让阿满复工'
  if (id === '派洗糖嘴') {
    if (s.clean.tip !== 'dirty') return '糖嘴状态已变，先看洗架'
    if (!idlePump(s)) return '先停单，交齐最后一杯，等糖泵停稳'
    w.tipJob = '拆洗'
    return '阿满：我去拆嘴送洗。没拆之前你要开门，我就收手。'
  }
  if (!['ready', 'washing'].includes(s.clean.tip)) return '等糖嘴送进洗架再派'
  w.tipJob = '回装'
  return '阿满：排完水我装回去。'
}
export function checkTipDuty(s, w) {
  if (!w.tipJob) return
  if (!w.active) delete w.tipJob
  else if (w.tipJob === '拆洗') {
    if (!idlePump(s) || s.clean.tip !== 'dirty') delete w.tipJob
  } else if (
    !['ready', 'washing'].includes(s.clean.tip) &&
    w.hands[0]?.tool !== '糖嘴'
  )
    delete w.tipJob
}

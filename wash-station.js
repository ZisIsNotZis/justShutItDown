// The side cup for the scoop and the hand tap remain accessible while
// the main socket is in use. A washed tea jug stays until picked up.
export function mainSocket(s) {
  if (s.jug?.sink) return '净壶'
  if (s.jug?.wash) return '分茶壶'
  if (s.meter?.ready > s.time) return '奶壶'
  if (s.clean.cycle && !s.clean.localRod) return '捣棒'
  return null
}
export const scoopDuration = 1.6
export function scoopStage(a) {
  return a.scoopWash ? cycleStage(a.scoopWash, scoopDuration) : ''
}
export const rodDuration = 2.4
export const jugWashDuration = 2.4
export const meterWashDuration = 2
function cycleStage(left, duration) {
  return left > duration / 2
    ? '冲洗中'
    : left > duration / 6
      ? '消毒中'
      : '排水中'
}
export function socketStage(s, socket = mainSocket(s)) {
  if (socket === '净壶') return '点壶取走'
  if (socket === '分茶壶') return cycleStage(s.jug.wash, jugWashDuration)
  if (socket === '奶壶')
    return cycleStage(s.meter.ready - s.time, meterWashDuration)
  if (socket === '捣棒') return rodStage(s.clean)
  return '冲棒 / 洗勺'
}
// A finished jug still occupies the main socket. Prefer a clean hand,
// leaving the side basin and scoop available throughout the cycle.
export function clearSocket(s) {
  if (!s.jug?.sink) return
  const h = s.hands.findIndex((c, i) => !c && !s.clean.hands[i])
  if (h >= 0)
    return ['取净壶', (h ? '右键' : '左键') + '取净壶，腾出清洗站主槽']
  const free = s.hands.indexOf(null)
  if (free >= 0) return ['清洗站', (free ? '右键' : '左键') + '先洗手再取净壶']
  const rod = s.hands.findIndex((c) => c?.tool === '捣棒')
  if (rod >= 0) return ['捣棒', (rod ? '右键' : '左键') + '先挂棒，腾手取净壶']
}
export function rodDue(a) {
  return Math.max(a.rodUntil - 15, (a.rodStrike ?? -Infinity) + 3)
}
export function heldRodWarning(s) {
  if (!s.clean.rod || s.clean.rodUntil > s.time + 15) return ''
  const left = Math.ceil(s.clean.rodUntil - s.time)
  const action = s.autoRod
    ? '归架可自洗'
    : s.rodWasher
      ? '台下洗棒'
      : '右侧送洗'
  return (
    (left > 0 ? '棒上残留还剩 ' + left + ' 秒' : '捣棒残留到期') +
    ' · ' +
    action
  )
}
export function rodStage(a) {
  return cycleStage(a.cycle, rodDuration)
}
export function washHint(s, id) {
  if (id === '开启自洗棒') return '开启自洗 · 剩 15 秒内，归架停锤 3 秒后洗棒'
  if (id === '关闭自洗棒') return '关闭自洗 · 改用上方按钮手动洗棒'
  if (id === '清洗站' || id === '取净壶') {
    const socket = mainSocket(s)
    if (id === '清洗站' && s.clean.scoopWash)
      return '侧槽瓜勺' + scoopStage(s.clean) + ' · ' +
        (socket ? '主槽' + socket + ' · ' + socketStage(s, socket) : '主槽空闲') +
        ' · 仍能洗手'
    if (socket === '净壶')
      return id === '取净壶'
        ? (clearSocket(s)?.[1] ?? '先腾一只手取净壶')
        : '主槽还有净壶 · 点壶身取走 · 仍能洗手、洗瓜勺'
    return socket
      ? socket + '清洗中 · ' + socketStage(s, socket) + ' · 仍能洗手、洗瓜勺'
      : '空手洗手 · 持棒或瓜勺送洗'
  }
  if (id === '装洗棒座') return '加装原位洗棒座 · 右侧可同时洗壶'
  if (id === '原位洗棒') {
    if (s.clean.localRod) return rodStage(s.clean) + ' · 可以腾手擦台'
    if (s.clean.cycle) return '棒在右侧清洗站'
    if (!s.clean.rod) return '捣棒已经干净了'
    if (s.partner?.hands.some((c) => c?.tool === '捣棒'))
      return '搭档拿着棒，请搭档按洗棒'
    if (s.autoRod && s.clean.rodUntil <= s.time + 15)
      return '自洗已开 · 归架停锤 3 秒后启动，也能现在按洗棒'
    return '空手或持棒按洗棒'
  }
  if (id === '暴锤' || id === '捶皮' || id === '捣棒') {
    if (s.clean.cycle)
      return '洗棒中 · ' + rodStage(s.clean) + ' · 可以腾手擦台'
    if (s.autoRod && s.clean.rod && s.clean.rodUntil <= s.time + 15) {
      if (s.partner?.hands.some((c) => c?.tool === '捣棒'))
        return '搭档拿着棒 · 归架后可自洗'
      if (s.hands.some((c) => c?.tool === '捣棒')) return heldRodWarning(s)
      const delay = Math.max(0, Math.ceil(rodDue(s.clean) - s.time))
      return (
        (s.clean.rodUntil <= s.time ? '捣棒残留到期' : '捣棒临期') +
        (delay ? ' · 停手 ' + delay + ' 秒后自洗' : ' · 即将自洗')
      )
    }
    if (s.clean.rod && s.time >= s.clean.rodUntil)
      return s.rodWasher
        ? '捣棒残留到期 · 按台下洗棒'
        : '捣棒残留到期 · 拿棒去右侧清洗站'
    if (s.clean.rod && s.clean.rodUntil <= s.time + 15)
      return (
        '棒上残留还剩 ' +
        Math.ceil(s.clean.rodUntil - s.time) +
        ' 秒 · 可提前洗棒'
      )
  }
}

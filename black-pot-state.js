export const redX = -2.055, redZ = 3.065
export const redWarning = 3
export const redGrace = 7
export const redLife = 240
export function redDeadline(s) {
  return s.blackPot.ready + redGrace
}
export function redLiftLeft(s) {
  return Math.ceil(redDeadline(s) - s.time - 1e-9)
}
export function blackStage(s) {
  const b = s.blackPot
  if (!b) return '空壶'
  if (b.wash) return s.time < b.wash ? '洗壶中' : '空壶'
  if (b.until) return !b.ml ? '剩茶渣' : s.time >= b.until ? '过期' : '可接茶'
  if (s.time < b.ready) return '浸泡中'
  return redLiftLeft(s) > 0 ? '提篮' : '泡苦'
}

// Budget whole doses. Manual tail recovery depends on a free cup and its deadline.
export const redPotMl = 1000
export const redPackCents = 200
export const redPackCase = 4
export function planRedCups(demand, ml, count) {
  let left = demand.redLeft ?? 0
  let pots = demand.redPots ?? 0
  for (let i = 0; i < count; i++) {
    if (left < ml) {
      pots++
      left = redPotMl
    }
    left -= ml
  }
  demand.black = (demand.black ?? 0) + count * ml
  demand.redPots = pots
  demand.redLeft = left
}
export function redPotsFor(demand) {
  return demand.redPots ?? Math.ceil((demand.black || 0) / redPotMl)
}

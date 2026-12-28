import { caseArc } from './aisle.js'
import { crates } from './supply.js'

export const transferTime = 0.6
export function receiverPose(s) {
  const w = s.prepper
  if (w?.hands[0]?.tool !== '瓜箱') return
  if (w.lift)
    return caseArc(true, 1 - (s.time - w.lift.at) / transferTime, w.lift.level)
  const back = w.task === '退瓜箱'
  const elapsed =
    w.progress && (back || w.task === '瓜箱入筐')
      ? (w.progress - 1) * 0.1 + s.time - w.next + 0.1
      : 0
  return caseArc(back, elapsed / transferTime, crates(s.supply))
}

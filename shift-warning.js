import { tapWarning, jugWarning } from './valve-risk.js'
import { liftRemaining } from './brew.js'
import { stirWarning } from './pot-alert.js'

// Shared equipment keeps running if a partner stays on shift. Use the
// current world, never a frozen copy of a countdown from the pause screen.
export function shiftWarning(s) {
  if (s.phase === 'closed') return ''
  const risks = [tapWarning(s), jugWarning(s)].filter(Boolean)
  const stir = stirWarning(s)
  if (stir) risks.push(stir)
  for (const [tank, name] of [
    [s, '主桶'],
    [s.reserve, '备桶'],
  ]) {
    if (!tank) continue
    const left = liftRemaining(tank, s.time)
    if (left) risks.push(name + '提篮还剩 ' + left + ' 秒')
  }
  return risks.join(' · ')
}

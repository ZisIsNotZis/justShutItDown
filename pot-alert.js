import { availableCups } from './cup-stock.js'
import { recipe, restTime } from './drinks.js'
import { flagged, teaExpired } from './freshness.js'

// This is a reminder for the visible ticket and the cup under the tap.
// Don't replace the tea gauge while the player is controlling a pour.
export function potRelay(s) {
  const p = s.kitchen.pot
  if (!['rest', 'boiling', 'drain', 'coating'].includes(p.stage)) return ''
  if (
    s.phase !== 'service' ||
    s.pearlLift ||
    s.brew ||
    s.open ||
    s.steepedAt != null
  )
    return ''
  const c = s.slots[1]
  const label = c ? c.label : s.printer.roll[0]
  if (!label || label.void || label.at > s.time) return ''
  const r = recipe(label)
  if (!r?.pearls || (c?.pearls ?? 0) >= r.pearls) return ''
  const target = r.tea
  if (c && (c.lid || flagged(s, c) || c.tea > target + r.tolerance)) return ''
  if (s.prepper?.active && s.prepper.potDuty) return ''
  // Other recipes may need the rear pot, blender or a separate receiving
  // cup. Signal the handoff without steering them to the jasmine tap.
  if (label.drink !== 'boba') {
    if (p.stage === 'drain') return '珍珠焖好了 · 空手回锅提篮'
    if (p.stage === 'coating' && !s.stirrer) return '珍珠沥好了 · 回锅拌糖'
    return ''
  }
  const full = c && c.tea >= target - recipe(label).tolerance
  if (full) {
    if (p.stage === 'drain') return '茶在阀下 · 空手回锅提篮'
    if (p.stage === 'coating' && !s.stirrer) return '茶在阀下 · 回锅拌糖'
  }
  if (!['boiling', 'rest'].includes(p.stage) || p.stirs < 3) return ''
  const left = Math.ceil(p.end + restTime - s.time)
  if (full) return '茶在阀下 · ' + left + ' 秒后提珍珠'
  if (!c && !availableCups(s)) return ''
  if (
    left < 7 ||
    s.hands.some(Boolean) ||
    s.clean.hands.some(Boolean) ||
    teaExpired(s) ||
    s.tea < target - (c?.tea ?? 0)
  )
    return ''
  return (
    '珍珠还要 ' +
    left +
    ' 秒 · ' +
    (c ? '先接茶' : '先贴签接茶') +
    (s.auto ? '' : '，记得关阀')
  )
}

export function stirWarning(s) {
  const p = s.kitchen.pot
  if (s.stirrer || p.stage !== 'boiling' || p.stirs >= 3) return ''
  const left = Math.ceil(p.end - s.time)
  return left > 0 && left <= 6
    ? '珍珠还差' + (3 - p.stirs) + '下 ' + left + '秒'
    : ''
}

// Short rising bubble pops. Schedule only the current burst so finishing
// the third stroke immediately cancels the next one.
export function potAlert() {
  let next = 0,
    batch
  return (s, audio, output) => {
    const p = s.kitchen.pot
    if (!stirWarning(s)) {
      batch = undefined
      return
    }
    if (batch === p.end && s.time < next) return
    batch = p.end
    next = s.time + (p.end - s.time > 3 ? 1.1 : 0.55)
    const at = audio.currentTime
    for (const [delay, hz] of [
      [0, 172],
      [0.065, 264],
      [0.19, 198],
      [0.218, 329],
    ]) {
      const osc = audio.createOscillator(),
        gain = audio.createGain()
      const t = at + delay
      osc.frequency.setValueAtTime(hz, t)
      osc.frequency.exponentialRampToValueAtTime(hz * 2.3, t + 0.08)
      gain.gain.setValueAtTime(0, t)
      gain.gain.linearRampToValueAtTime(0.077, t + 0.006)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.09)
      osc.connect(gain).connect(output)
      osc.start(t)
      osc.stop(t + 0.1)
    }
  }
}

// Watch only active frames. A slow snapshot may skip rest or the short
// coating animation. Never replay a motor cycle that finished before login.
export function pearlEvents() {
  let day, end, previous
  return (s) => {
    const pot = s.kitchen.pot
    const same = day === s.day && end === pot.end
    const from = same ? previous : undefined
    day = s.day
    end = pot.end
    previous = pot.stage
    if (from === pot.stage) return
    if (pot.stage === 'drain' && s.stirrer && !s.pearlLift) return 'lift'
    if (!from) return
    if (
      pot.stage === 'ready' &&
      s.pearlLift &&
      ['boiling', 'rest', 'straining', 'coating'].includes(from)
    )
      return 'ready'
    if (pot.stage === 'coating' && from === 'straining') return 'drained'
  }
}

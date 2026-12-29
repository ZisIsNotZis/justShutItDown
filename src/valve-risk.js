import { teaTarget, volume } from './drinks.js'
import { closeNow } from './brew.js'
import { jugCapacity, fillRate } from './jug.js'

// The meter measures tea passing through the spout, not free space in
// the receiving cup. A perfectly working meter can still flood the tray.
export function shortCup(s) {
  const c = s.slots[1]
  if (!s.open || !c || c.lid) return false
  const room = 500 - volume(c)
  const dose = Math.min(teaTarget(c) - c.tea, s.valveRemaining ?? Infinity)
  return room <= 1e-8 || dose > room + 1e-8
}

export function tapWarning(s) {
  if (!s.open) return ''
  const c = s.slots[1]
  const prefix = '茶阀还开着 · '
  if (!c || c.lid) return prefix + '没杯接茶，快关红阀'
  if (shortCup(s)) return prefix + '杯里装不下，快关红阀'
  if (s.auto) return ''
  if (!c.label || c.label.void) return prefix + '无有效杯签，先关红阀'
  const target = teaTarget(c)
  return (
    prefix +
    (closeNow(s, c.tea, target)
      ? '到量，快关红阀'
      : '看杯签，' + target + ' ml 关红阀')
  )
}

export function jugWarning(s) {
  const j = s.jug
  if (!j?.running || s.auto) return ''
  const room = jugCapacity - j.dock.tea
  return (
    '大口阀还开着 · ' +
    (room <= fillRate * 0.125 ? '快关下层阀' : '盯住下层壶，满壶不停')
  )
}

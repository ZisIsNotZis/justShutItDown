import { buyEquipment } from './day.js'
import { columns, recordCell } from './motion-grid.js'
export const bandPrice = 18
export const loads = ['空手', '左手', '右手', '双手', '搬重物']
export function newWalk(day) {
  return {
    day,
    seconds: 0,
    metres: 0,
    distances: loads.map(() => 0),
    grid: Array(columns * 6).fill(0),
  }
}
export function switchBand(s) {
  const m = s.monitor
  if (!m) return '先装工牌动线屏'
  if (!s.bands) {
    if (s.money < bandPrice) return '当班手环需要 ¥' + bandPrice
    buyEquipment(s, '当班手环', bandPrice * 100)
    s.bands = Array.from({ length: s.partner ? 2 : 1 }, () => ({
      current: newWalk(s.day),
    }))
  }
  m.channel = ((m.channel ?? 0) + 1) % (s.bands.length + 1)
  return m.channel ? '手环 · ' + m.channel + ' 号位' : '工牌 · 阿满'
}
export function selected(s) {
  return s.bands?.[s.monitor?.channel - 1] ?? s.monitor
}
export function splitBand(b, day) {
  if (b.current.metres > 0.001 || b.current.pickups) b.reference = b.current
  b.current = newWalk(day)
  b.review = false
}
function load(s, seat) {
  const hands = seat ? s.partner.hands : s.hands
  if ((s.moving && (s.mover ?? 0) === seat) || hands[0]?.tool === '瓜箱')
    return 4
  return Number(!!hands[0]) + 2 * Number(!!hands[1])
}
// Use consecutive positions only. No saved position is ever used as an
// odometer baseline. Network movement and clock samples arrive separately.
export function stride(s, seat, x, z) {
  const b = s.bands?.[seat]
  if (!b || s.phase === 'closed') return
  const d = Math.hypot(x, z)
  if (!d) return
  const a = b.current
  a.metres += d
  const i = load(s, seat)
  a.distances[i] += d
  const totals = (s.ledger.walks ??= {})
  const total = (totals[seat] ??= { metres: 0, free: 0 })
  total.metres += d
  if (!i) total.free += d
}
export function dwell(s, seat, pos, dt) {
  const a = s.bands?.[seat]?.current
  if (!a || s.phase === 'closed' || !(dt > 0)) return
  // Joint sampling of the shared valve switch and this wearer's position.
  // A nearby player may be busy. These are neither idle time nor ownership.
  if (s.open) {
    const key =
      Math.abs(pos.x) <= 0.6 && pos.z <= 1.95 ? 'valveNear' : 'valveAway'
    a[key] = (a[key] ?? 0) + dt
  }
  recordCell(a.grid, pos, dt)
  a.seconds += dt
}

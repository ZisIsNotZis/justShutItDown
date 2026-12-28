import { stillInBin } from './fruit-receiver.js'
import { chopInterval } from './melon.js'
import { fruitDocked } from './layout.js'

// Peel, then take the edge nearest the receiver. The next slice never
// travels through the pile left on the board.
export const portionX = (i, mini = false) => ((mini ? 0.5 : 2) - i) * 0.079
export const cutX = (n, mini = false) =>
  n >= 3 ? portionX(n - 3, mini) - 0.0395 : 0
export function manualPose(s, repeat = true) {
  const p = s.prep
  const n = p.stroke?.n ?? p.board?.cuts ?? 0
  const t = Math.max(0, Math.min(1, (s.time - p.lastCut) / chopInterval))
  const mini = p.stroke?.mini
  const arc = Math.sin(Math.PI * (repeat ? t : Math.min(0.5, t)))
  const lift = n === 1 ? arc : arc * (1.6 - 0.6 * arc)
  // Move sideways only after the cutting edge clears the fruit. The first
  // split has a taller lift and no lateral travel between the halves.
  const u = Math.max(0, Math.min(1, (t - 0.29) / 0.42))
  const shift = u * u * (3 - 2 * u)
  const side = p.stroke?.hand === 1 ? 1 : -1
  const clear = Math.max(0, (lift - 0.72) / 0.28)
  const turn =
    p.stroke?.hand == null || n === 1 ? 0 : clear * clear * (3 - 2 * clear)
  return {
    x:
      cutX(n, mini) +
      (cutX(Math.min(n + 1, mini ? 4 : 7), mini) - cutX(n, mini)) * shift,
    y: 1.057 + (n <= 1 ? 0.33 : n === 2 ? 0.26 : 0.22) * lift,
    tilt: -0.12 * lift,
    yaw: side * 0.68 * turn,
    roll: -side * 0.32 * turn,
  }
}

export function counterChunk(j) {
  return [
    ((j % 3) - 1) * 0.11,
    1.05 + Math.floor(j / 12) * 0.1,
    Math.floor((j % 12) / 3) * 0.1 - 0.15,
  ]
}
export function trayChunk(j) {
  return [Math.sin(j * 1.26) * 0.073, 0.129, Math.cos(j * 1.26) * 0.073]
}
export const chunkCount = (n) => Math.ceil((12 * n) / 5)

// Inventory commits on contact. Only draw the new pieces in flight while
// that portion still belongs to the receiver, including across a reload.
export function fruitFlight(s) {
  const p = s.prep,
    stroke = p.stroke
  const t = (s.time - p.lastCut) / chopInterval
  if (!stroke || stroke.n < 3 || t < 0 || t >= 1) return null
  const tray = p.lastCatch
  const dates = tray ? p.catchDates : s.fruitDates
  if (!stillInBin(p, dates) || (!tray && !fruitDocked(s))) return null
  const count = dates.length
  return {
    tray,
    depth: tray ? 0 : (s.depths?.加瓜 ?? 0) / 100,
    shift: tray ? 0 : (s.offsets?.加瓜 ?? 0) / 100,
    t,
    index: stroke.n - 3,
    ...(stroke.mini ? { mini: true } : {}),
    first: tray ? count - 1 : chunkCount(count - 1),
    end: tray ? count : chunkCount(count),
  }
}

// The last part of each stroke is for settling in the receiver.
export const contact = 0.8
export function chunkTurn({ tray, t }, j) {
  const u = Math.min(1, t / contact)
  const turn = u * (2 - u)
  // Take the short rotation to the final yaw, even for chunk 23.
  return [
    Math.PI * 2 * turn,
    tray ? 0 : Math.atan2(Math.sin(j), Math.cos(j)) * turn,
    0,
  ]
}
export function chunkPose(
  { tray, t: age, index, mini, first, end, shift = 0, depth = 0 },
  j,
) {
  const t = Math.min(1, age / contact)
  const settle = Math.max(0, age - contact) / (1 - contact)
  const bounce = 0.009 * 4 * settle * (1 - settle)
  const [dx, dy, dz] = tray ? trayChunk(j) : counterChunk(j)
  const arc = 4 * t * (1 - t)
  const y = tray ? 0.966 + dy : dy
  const offset = (j - first + 0.5) / (end - first) - 0.5
  // Exit through the cutter's open right side before turning toward the drawer.
  const across = tray ? t + 0.52 * t * (1 - t) : t
  return [
    -3 + portionX(index, mini) * (1 - across) + (0.6 + shift + dx) * across,
    1.074 * (1 - t) + y * t + bounce + arc * (0.138 + 0.028 * (j - first)),
    offset * 0.214 * (1 - t) + (tray ? (0.43 + dz) * t * t : (dz + depth) * t),
  ]
}

// Observe contacts on the render clock. Never queue a future sound at
// cutting time: the tray may leave or the fruit may be used immediately.
export function observeLandings() {
  let pending
  return (s, flight) => {
    const p = s.prep
    let landed
    if (pending) {
      const { at, tray, until, day } = pending
      const age = s.time - at
      const dates = tray ? p.catchDates : s.fruitDates
      if (
        day !== s.day ||
        age < 0 ||
        age > chopInterval + 0.1 ||
        (!tray && !fruitDocked(s)) ||
        !(at === p.lastCut
          ? stillInBin(p, dates)
          : p.stroke?.previous === at ||
            (dates.includes(until) && p.stroke?.slot == null))
      )
        pending = null
      else if (age >= contact * chopInterval) {
        landed = pending
        pending = null
      }
    }
    if (flight && flight.t < contact && pending?.at !== p.lastCut)
      pending = {
        at: p.lastCut,
        day: s.day,
        tray: flight.tray,
        until: p.stroke.until,
      }
    return landed
  }
}

import { keepInShop } from './stance.js'

// The common clear strip between the counter, rear fridge and ice machine.
// Station approaches and both ends of the staff's walk lie inside it.
const minX = -4.08,
  maxX = 4.08,
  minZ = 0.88,
  maxZ = 2.52
export const clearance = 0.49
export const staffPassDelay = 0.45
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const sides = 16
const radius = clearance / Math.cos(Math.PI / sides) + 0.001
const ring = Array.from({ length: sides }, (_, i) => {
  const angle = (2 * Math.PI * i) / sides
  return { x: radius * Math.cos(angle), z: radius * Math.sin(angle) }
})
// Sweep a segment, not just the next footfall. If a moving player has
// stepped into our space, permit only a retreat that increases separation.
function clear(a, b, people) {
  const dx = b.x - a.x,
    dz = b.z - a.z
  const length2 = dx * dx + dz * dz
  for (const p of people) {
    const x = p.x - a.x,
      z = p.z - a.z
    const dot = x * dx + z * dz
    if (dot < 0) continue
    const t = length2 ? Math.min(1, dot / length2) : 0
    if (Math.hypot(x - dx * t, z - dz * t) < clearance - 1e-8) return false
  }
  return true
}
// Replan at the same 10 Hz as the actor. Only build a visibility graph if
// the direct approach is blocked. Two players and a carried station give at most 98 nodes.
export function waypoint(start, goal, player) {
  if (!player) return goal
  const people = Array.isArray(player) ? player : [player]
  if (people.some((p) => distance(p, goal) < clearance - 1e-8)) return null
  if (clear(start, goal, people)) return goal
  const nodes = [start, goal]
  for (const p of people) {
    // At contact a vertex directly behind us leads to centimetre-long
    // retreats on every replan. Face the middle of a polygon edge instead:
    // either adjacent vertex is reachable along a collision-free tangent.
    const near = distance(start, p) < radius
    const angle = near
      ? Math.atan2(start.z - p.z, start.x - p.x) + Math.PI / sides
      : 0
    const c = Math.cos(angle),
      s = Math.sin(angle)
    for (const offset of ring) {
      const point = {
        x: Math.max(minX, Math.min(maxX, p.x + c * offset.x - s * offset.z)),
        z: Math.max(minZ, Math.min(maxZ, p.z + s * offset.x + c * offset.z)),
      }
      if (people.every((other) => distance(other, point) >= clearance))
        nodes.push(point)
    }
  }
  const cost = nodes.map(() => Infinity),
    first = [],
    visited = []
  cost[0] = 0
  for (;;) {
    let i = -1
    for (let j = 0; j < nodes.length; j++)
      if (!visited[j] && cost[j] < (i < 0 ? Infinity : cost[i])) i = j
    if (i < 0) return null
    if (i === 1) return first[i]
    visited[i] = true
    for (let j = 1; j < nodes.length; j++) {
      if (visited[j]) continue
      const d = cost[i] + distance(nodes[i], nodes[j])
      if (d >= cost[j] || !clear(nodes[i], nodes[j], people)) continue
      cost[j] = d
      first[j] = i === 0 ? nodes[j] : first[i]
    }
  }
}

// The second disc follows the centre of the tray in the peer model.
export const trayReach = 0.438
export const trayLift = 0.09
export const crateReach = 0.59
export function loadKind(actor, station) {
  return actor?.hands?.[0]?.tool === '瓜箱' ? 'crate' : !!station
}
// Axis projections of the 74 x 45 cm case between the two counter fronts.
export function crateLimit(p) {
  return loadLimit(p, 'crate')
}
// A station stays horizontal. Include the sign lip and the two hand grips.
export function loadLimit(p, loaded) {
  const crate = loaded === 'crate'
  const reach = crate ? crateReach : trayReach
  const width = crate ? 0.37 : 0.28
  const depth = crate ? 0.225 : 0.272
  const sin = Math.sin(p.yaw),
    cos = Math.cos(p.yaw)
  const X = width * Math.abs(cos) + depth * Math.abs(sin)
  const Z = width * Math.abs(sin) + depth * Math.abs(cos)
  const clamp = (n, low, high) => Math.max(low, Math.min(high, n))
  const x = clamp(p.x, -4.48 + X + reach * sin, 4.48 - X + reach * sin)
  const z = clamp(p.z, 0.59 + Z + reach * cos, 2.82 - Z + reach * cos)
  return { ...p, x, z }
}
// Keep the box clear without snapping the camera backwards on a fast turn.
// Search in input order: a half-turn can finish clear but touch a side wall midway.
export function pacedYaw(start, delta, distance, loaded = 'crate') {
  const end = start.yaw + delta
  const count = Math.ceil(
    (Math.min(Math.abs(delta), 2 * Math.PI) * 90) / Math.PI,
  )
  const fits = (yaw) => {
    const p = loadLimit({ ...start, yaw }, loaded)
    return Math.hypot(p.x - start.x, p.z - start.z) <= distance + 1e-9
  }
  let safe = start.yaw
  for (let i = 1; i <= count; i++) {
    let next =
      start.yaw +
      (Math.sign(delta) * Math.min(Math.abs(delta), 2 * Math.PI) * i) / count
    if (!fits(next)) {
      for (let j = 0; j < 12; j++) {
        const mid = (safe + next) / 2
        if (fits(mid)) safe = mid
        else next = mid
      }
      return safe
    }
    safe = next
  }
  return end
}

export function footprint(p, loaded) {
  if (loaded === 'crate') {
    const sin = Math.sin(p.yaw),
      cos = Math.cos(p.yaw)
    return [
      p,
      ...[-0.17, 0.17].map((dx) => ({
        x: p.x - crateReach * sin + dx * cos,
        z: p.z - crateReach * cos - dx * sin,
      })),
    ]
  }
  if (!loaded) return [p]
  return [
    p,
    {
      x: p.x - trayReach * Math.sin(p.yaw),
      z: p.z - trayReach * Math.cos(p.yaw),
    },
  ]
}

// Earliest contact along a whole step, including a long network update.
// Starting in contact after a turn must never prevent backing out.
function fraction(p, dx, dz, obstacles) {
  const length2 = dx * dx + dz * dz
  let t = 1
  for (const other of obstacles) {
    const x = other.x - p.x,
      z = other.z - p.z
    // The body disc covers the far end of the arm capsule. Sweep its
    // two parallel sides here and the round cup end below.
    const arm = other.armLane
    if (arm) {
      const normal = x * arm.z - z * arm.x
      const speed = dx * arm.z - dz * arm.x
      if (normal * speed > 0) {
        const hit = Math.max(
          0,
          (normal - Math.sign(normal) * arm.radius) / speed,
        )
        const along = (hit * dx - x) * arm.x + (hit * dz - z) * arm.z
        if (along >= 0 && along <= arm.length) t = Math.min(t, hit)
      }
    }
    const dot = x * dx + z * dz
    if (dot <= 0) continue
    const radius = arm?.radius ?? other.cupClearance ?? clearance
    const det = dot * dot - length2 * (x * x + z * z - radius * radius)
    if (det <= 0) continue
    t = Math.min(t, Math.max(0, (dot - Math.sqrt(det)) / length2))
  }
  return t
}

// Sweep the body and both ends of the case. At two degrees per chord
// the circular arc departs from the chord by less than 0.1 mm.
// Only follow the counter as far as the other occupants permit.
function turnLoad(from, yaw, obstacles, loaded) {
  const delta = yaw - from.yaw
  // One revolution visits every heading. Bound work for large input deltas.
  const angle = Math.sign(delta) * Math.min(Math.abs(delta), 2 * Math.PI)
  const n = Math.ceil((Math.abs(angle) * 90) / Math.PI)
  let p = from
  let previous = footprint(p, loaded)
  for (let i = 1; i <= n; i++) {
    const next = loadLimit({ ...from, yaw: from.yaw + (angle * i) / n }, loaded)
    const discs = footprint(next, loaded)
    for (let j = 0; j < discs.length; j++) {
      const a = previous[j],
        b = discs[j]
      if (fraction(a, b.x - a.x, b.z - a.z, obstacles) < 1) return p
    }
    p = next
    previous = discs
  }
  return { ...p, yaw }
}

// Local movement intent only. The host still sweeps every received segment.
// Keep a straight-on meeting stable for handing over a cup. With at least
// half a body of lateral offset, preserve the tangential part of the step.
export function passStep(from, to, peer, staff, workers = []) {
  const stop = carryStep(from, to, false, peer, staff)
  if (stop === to) return stop
  const dx = to.x - from.x,
    dz = to.z - from.z
  const length = Math.hypot(dx, dz)
  // Only a body at first contact can guide a sidestep. A crate, a
  // reaching arm or a cup may block the path, but never steers the player.
  let body
  const hit = fraction(from, dx, dz, peer ? [...staff, peer] : staff)
  if (hit === 1) return stop
  for (const person of [peer, ...workers]) {
    if (!person || person.hands?.[0]?.tool === '瓜箱') continue
    if (fraction(from, dx, dz, [person]) === hit) {
      body = person
      break
    }
  }
  if (!body || distance(from, body) < clearance - 1e-8) return stop
  const x = from.x - body.x,
    z = from.z - body.z
  if (
    !length ||
    x * dx + z * dz >= 0 ||
    Math.abs(x * dz - z * dx) < (length * clearance) / 2
  )
    return stop
  if (distance(stop, from) > length * hit + 1e-8) return stop
  const d = Math.hypot(x, z)
  const along = (x * dz - z * dx) / d
  // A nanometre outward keeps rounding from turning a tangent into an inward hit.
  const target = {
    x: from.x + (x * 1e-9 - z * along) / d,
    z: from.z + (z * 1e-9 + x * along) / d,
    yaw: to.yaw,
  }
  const clipped = { ...target }
  keepInShop(clipped)
  if (distance(target, clipped) > 1e-8) return stop
  const slide = carryStep(from, target, false, peer, staff)
  return (slide.x - stop.x) * dx + (slide.z - stop.z) * dz > 1e-8 ? slide : stop
}

// A diagonal move may be inside the reach disc only because its forward
// component offsets the sideways motion. A collision can remove that component.
function slideLimit(at, delta, center, cross, radius) {
  const span = Math.sqrt(Math.max(0, radius * radius - cross * cross))
  return delta > 0
    ? Math.max(0, Math.min(delta, center + span - at))
    : Math.min(0, Math.max(delta, center - span - at))
}
export function carryStep(
  from,
  to,
  loaded,
  peer,
  staff,
  peerLoaded = false,
  rails = [],
) {
  const obstacles = Array.isArray(staff) ? staff.slice() : staff ? [staff] : []
  if (peer) obstacles.push(...footprint(peer, peerLoaded))
  if (loaded) {
    if (obstacles.length && Number.isFinite(from.yaw) && from.yaw !== to.yaw) {
      from = turnLoad(from, to.yaw, obstacles, loaded)
      to = { ...to, yaw: from.yaw }
    }
    to = loadLimit(to, loaded)
  }
  if (!obstacles.length) return to
  if (loaded) {
    const offsets = footprint({ x: 0, z: 0, yaw: to.yaw }, loaded).slice(1)
    for (const p of obstacles.slice())
      for (const offset of offsets)
        obstacles.push({
          x: p.x - offset.x,
          z: p.z - offset.z,
          armLane: p.armLane,
          cupClearance: p.cupClearance,
        })
  }
  const dx = to.x - from.x,
    dz = to.z - from.z
  const t = fraction(from, dx, dz, obstacles)
  if (t === 1) return to
  const p = { x: from.x + dx * t, z: from.z + dz * t, yaw: to.yaw }
  // Slide along the clearer axis without adding motion outside the requested box.
  const rx = to.x - p.x,
    rz = to.z - p.z
  let sx = rx * fraction(p, rx, 0, obstacles)
  let sz = rz * fraction(p, 0, rz, obstacles)
  for (const { x, z, radius } of rails) {
    sx = slideLimit(p.x, sx, x, p.z - z, radius)
    sz = slideLimit(p.z, sz, z, p.x - x, radius)
  }
  if (Math.abs(sx) > Math.abs(sz)) p.x += sx
  else p.z += sz
  return p
}

// Two occupied destinations can pin both workers against a counter.
// Take one clear side step away from the requested station.
export function sidestep(w, destination, people) {
  if (!destination || distance(w, destination) >= clearance) return
  return ring
    .map((d) => ({ x: destination.x + d.x, z: destination.z + d.z }))
    .filter(
      (p) =>
        p.x >= minX &&
        p.x <= maxX &&
        p.z >= minZ &&
        p.z <= maxZ &&
        clear(w, p, people),
    )
    .sort((a, b) => distance(a, w) - distance(b, w))[0]
}
// Leave the through lane clear when the approach is blocked. A third body
// needs two clearances between centres to pass. Never move toward a
// player or step around a second person to make this small retreat.
export function yieldStep(w, player) {
  if (!player) return
  const people = Array.isArray(player) ? player : [player]
  const z = w.z < 1.7 ? minZ : maxZ
  if (Math.abs(z - w.z) < 0.001) return
  const target = { x: w.x, z }
  if (
    !people.some(
      (p) =>
        distance(w, p) < 2 * clearance && distance(target, p) > distance(w, p),
    )
  )
    return
  if (clear(w, target, people)) return target
}

// At the left wall the receiver faces along the counter and side-steps
// between the delivery shelf and the fruit basket. Reserve the turn at each end.
export const receivingYaw = -Math.PI / 2
export function workerFootprint(w) {
  if (w?.hands?.[0]?.tool !== '瓜箱') return [w]
  const lane = footprint({ x: w.x, z: w.z, yaw: receivingYaw }, 'crate')
  return w.lift || w.progress ? lane.concat(sweep(w)) : lane
}
export function receivingClear(from, to, player) {
  if (!player) return true
  const people = Array.isArray(player) ? player : [player]
  if (
    people.some((o) => distance(o, to) < 1.8) &&
    sweep(to).some((p) => people.some((o) => distance(p, o) < clearance - 1e-8))
  )
    return false
  const a = footprint({ ...from, yaw: receivingYaw }, 'crate')
  const b = footprint({ ...to, yaw: receivingYaw }, 'crate')
  return a.every(
    (p, i) =>
      people.every((o) => distance(p, o) >= clearance - 1e-8) &&
      clear(p, b[i], people),
  )
}

// t goes from carrying across the aisle to setting down at either end.
export function caseArc(back, t, level = 0) {
  const ease = (u) => {
    u = Math.max(0, Math.min(1, u))
    return u * u * (3 - 2 * u)
  }
  const turn = ease(t / 0.72),
    extend = ease((t - 0.5) / 0.5)
  const high = back ? 0.903 + 0.36 * level : 1.34
  return {
    yaw: receivingYaw * (1 + (back ? turn : -turn)),
    side: (back ? -0.07 : -0.14) * extend,
    reach: crateReach + ((back ? 0.97 : 1.02) - crateReach) * extend,
    y:
      0.99 +
      (high + 0.11 - 0.99) * ease(t / 0.53) -
      0.11 * ease((t - 0.8) / 0.2),
  }
}
function sweep(p) {
  const points = []
  for (let i = 1; i <= 8; i++) {
    const { yaw, side, reach } = caseArc(p.z > 1.7, i / 8)
    for (const dx of [side - 0.17, side + 0.17])
      points.push({
        x: p.x - reach * Math.sin(yaw) + dx * Math.cos(yaw),
        z: p.z - reach * Math.cos(yaw) - dx * Math.sin(yaw),
      })
  }
  return points
}

// Keep the staff route out of a live pour. With 49 cm clearance, discs
// 60 cm apart cover the 24.5 cm torso radius even between samples.
export function pouringLane(p, pad) {
  if (!pad) return [p]
  const dx = pad[0] - p.x,
    dz = pad[1] - p.z
  if (Math.hypot(dx, dz) > 2.1) return [p]
  const count = Math.ceil(Math.hypot(dx, dz) / 0.6)
  const lane = [p]
  for (let k = 1; k <= count; k++)
    lane.push({ x: p.x + (dx * k) / count, z: p.z + (dz * k) / count })
  return lane
}

// An idle employee has no claim to a station. Leave room to approach
// the counter and keep the alternate waiting spot until the lane clears.
export function standby(w, home, player, reserved) {
  const people = player ? (Array.isArray(player) ? player : [player]) : []
  const free = (point, d) =>
    (!reserved || distance(reserved, point) >= d) &&
    people.every((p) => distance(point, p) >= d)
  const margin = clearance + 0.17
  if (free(home, w.standby ? 1.04 : margin)) return home

  const choices = [-1, 1, -2, 2]
    .map((dx) => ({ x: home.x + dx, z: maxZ }))
    .filter((p) => p.x >= minX && p.x <= maxX && free(p, margin))
    .sort((a, b) => distance(w, a) - distance(w, b))
  const previous = choices.find(
    (p) => p.x === w.standby?.x && p.z === w.standby.z,
  )
  if (previous && waypoint(w, previous, people)) return previous
  return (
    choices.find((p) => clear(w, p, people)) ??
    choices.find((p) => waypoint(w, p, people)) ??
    home
  )
}

// A resting player has no body in the aisle. On re-entry, try a single
// short, straight step out of an occupied spot. Never slide through a
// second person, a load, or a working arm to find a vacant destination.
export function returnToAisle(p, obstacles, anchored = false) {
  const bodies = obstacles.filter((o) => !o.armLane && o.cupClearance == null)
  const blocking = bodies.filter((o) => distance(p, o) < clearance - 1e-8)
  if (!blocking.length) return
  if (anchored) return p
  const candidates = []
  for (const o of blocking) {
    const d = distance(p, o)
    const directions =
      d > 0
        ? [
            { x: (radius * (p.x - o.x)) / d, z: (radius * (p.z - o.z)) / d },
            ...ring,
          ]
        : ring
    // At the centre of a carried case every sampled radial step can
    // approach one of its two ends. Try both tangents from the old spot.
    if (blocking.length > 1 && d > 0) {
      const dx = p.x - o.x, dz = p.z - o.z
      const scale = Math.sqrt(radius * radius - d * d) / d
      for (const k of [-scale, scale])
        directions.push({ x: dx - k * dz, z: dz + k * dx })
    }
    for (const dir of directions) {
      const q = { x: o.x + dir.x, z: o.z + dir.z, yaw: p.yaw }
      const length = distance(p, q)
      if (length > 0.55) continue
      // The narrowest counter span is wider than one return step.
      // Check both rear corners so a diagonal cannot cut a cabinet edge.
      const rear = Math.max(p.z, q.z)
      if (
        [p.x, q.x].some((x) => {
          const limit = keepInShop({ x, z: rear })
          return limit.x !== x || limit.z !== rear
        }) ||
        q.z < 0.85
      ) continue
      // A tangent may round a few ulps toward an already overlapping end.
      const sweep = obstacles.filter(other => !blocking.includes(other) ||
        (other.x-p.x)*(q.x-p.x) + (other.z-p.z)*(q.z-p.z) > 1e-12)
      if (fraction(p, q.x - p.x, q.z - p.z, sweep) < 1) continue
      if (
        obstacles.some((other) => {
          const a = other.armLane
          if (!a) return distance(q, other) < (other.cupClearance ?? clearance)
          const dx = q.x - other.x,
            dz = q.z - other.z
          const along = Math.min(a.length, Math.max(0, dx * a.x + dz * a.z))
          return Math.hypot(dx - along * a.x, dz - along * a.z) < a.radius
        })
      )
        continue
      candidates.push({ q, length })
    }
  }
  return candidates.sort((a, b) => a.length - b.length)[0]?.q ?? p
}

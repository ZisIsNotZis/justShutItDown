import { meetingSpace, spread } from './meeting-space.js'
import { reach } from './handoff.js'

// Both views use the carrier's yaw, never the pitch of the camera.
// Keep the cups together while crossing the same stretch of counter.
function ramp(x) {
  const t = Math.max(0, Math.min(1, x))
  return t * t * (3 - 2 * t)
}
export function passingGrip(from, yaw, other, otherYaw) {
  if (!other) return
  const dx = other.x - from.x,
    dz = other.z - from.z
  const mix =
    ramp((Math.cos(yaw - otherYaw) - 0.83) / 0.12) *
    ramp((1.09 - Math.hypot(dx, dz)) / 0.24)
  if (!mix) return
  const cos = Math.cos(yaw),
    sin = Math.sin(yaw)
  const across = cos * dx - sin * dz
  const ahead = -sin * dx - cos * dz
  // Leave 26 cm for the apron and rim. When the gap is too narrow
  // to pull straight back, move both cups to the free side instead.
  const depth = Math.min(
    0.34,
    Math.max(0.23, ahead - 0.26, 0.34 - 0.11 * ramp((ahead - 0.27) / 0.18)),
  )
  const bias =
    Math.sign(across) *
    ramp(Math.abs(across) / 0.08) *
    Math.max(0, 0.44 - Math.abs(across)) *
    ramp(ahead / 0.18) *
    (1 - ramp((ahead - 0.475) / 0.015))
  return { mix, depth, bias }
}
export function tuckCup(point, h, grip) {
  const { mix, depth, bias } = grip
  point.x += mix * ((h ? 0.12 : -0.12) - bias - point.x)
  // The counter may already have brought the cup closer than this.
  point.z += mix * Math.max(0, -depth - point.z)
}

export function restingCup(s, c) {
  return (
    !!c &&
    !c.tool &&
    !c.dose &&
    !c.drop &&
    !c.atBlender &&
    !(
      c.dropFruit?.pad === '手中' &&
      c.dropFruit.day === s.day &&
      s.time - c.dropFruit.at < 0.48
    )
  )
}

export function carryingCups(s, hands) {
  return (
    !s.offer &&
    hands.some(Boolean) &&
    hands.every((c) => !c || restingCup(s, c))
  )
}

// Shared carrying frame for the face-to-face handoff cone. Both seats
// reconstruct the same centre line from horizontal positions, independent
// of pitch. Outside that cone blend back to ordinary counter work.
export function meetingGrip(from, yaw, other, otherYaw) {
  if (!other) return
  const dx = other.x - from.x,
    dz = other.z - from.z
  const d = Math.hypot(dx, dz)
  if (!d || d >= 1.58) return
  const x = dx / d,
    z = dz / d
  const across = x * Math.cos(yaw) - z * Math.sin(yaw)
  const ahead = -x * Math.sin(yaw) - z * Math.cos(yaw)
  const facing = x * Math.sin(otherYaw) + z * Math.cos(otherYaw)
  const mix =
    ramp((Math.min(ahead, facing) - 0.35) / 0.29) * ramp((1.58 - d) / 0.2)
  if (!mix) return
  return { mix, across, ahead, ...meetingSpace(from, other) }
}

// At rest each player leaves half a cup width before the midline. As
// one wrist extends, the receiver brings both hands back by the same
// amount. Spread around the apron instead of pulling through the chest.
export function meetCup(p, h, grip, s, seat, mine, eye = 0) {
  const o = s.offer
  let extend = reach(s, h, mine)
  let retreat =
    o && o.mine !== mine && !(mine ? s.partner : s).hands[o.h]?.tool
      ? reach(s, o.h, !mine)
      : 0
  let turn = 1,
    outside = 0
  const cue = s.cupCatch
  if (cue) {
    const age = s.time - cue.at
    const cross = cue.from === cue.h
    // A cross-body catch needs space between the two aprons.
    if (!cross || grip.half >= 0.37) {
      const finish = 1 - ramp((age - (cross ? 0.22 : 0.08)) / 0.1)
      const approach = (1 - cue.start) * (1 - ramp(age / 0.08))
      if (cue.seat === seat) {
        if (cue.h === h) {
          extend = finish - approach
          outside = approach
          if (cross) turn = 2 * ramp((age - 0.08) / 0.14) - 1
        } else retreat = finish - approach
      } else if (cross) retreat = ramp(age / 0.08) * finish
    }
  }
  const { mix, across, ahead, half } = grip
  const rest = Math.min(0.52, half - 0.12)
  const wrist = rest + (half - rest) * extend - 0.12 * retreat
  const depth = wrist + 2 * outside * (half - rest)
  // Use two lanes on the aisle side when the wall blocks a wrist.
  // Never clamp a single cup into the apron or its neighbour.
  const sign = turn * (h ? 1 : -1)
  const side = grip.fold
    ? grip.fold * (grip.width + 0.115) + sign * 0.115
    : sign * spread(wrist)
  p.x += mix * (across * depth + ahead * side - p.x)
  p.z += mix * (across * side - ahead * depth - p.z)
  p.y += mix * (1.02 + 0.12 * extend - eye - p.y)
}

import { standPoint } from './blender.js'
import { pocketActions, occupant, pockets, pocketIndex } from './bag-pocket.js'
import * as T from 'three'
import { cup } from './cup-stock.js'
import { pads } from './prep.js'
import { stationPoint, worktop } from './layout.js'

// The handle and the grip must share a parent (camera or worker).
export function poseBag(model, m, bag, origin) {
  // Work in the tilted bag frame. Clear the adjoining lids before
  // moving laterally. Follow the actual handle if the player turns.
  const pocket = pockets[m.slot]
  const rise = T.MathUtils.smoothstep(m.t, 0, 0.4)
  const slide = T.MathUtils.smoothstep(m.t, 0.4, 0.72)
  const swing = T.MathUtils.smoothstep(m.t, 0.72, 1)
  // Pass on the near/far side of the handle, then round its upright.
  origin.set(
    T.MathUtils.lerp(pocket.x, m.h ? 0.365 : -0.365, slide),
    0.015 + 0.325 * rise + 0.04 * Math.sin(Math.PI * slide),
    pocket.z +
      Math.sign(pocket.z) * 0.02 * T.MathUtils.smoothstep(m.t, 0, 0.15),
  )
  origin.applyQuaternion(bag.quaternion).add(bag.position)
  model.position.lerp(origin, 1 - swing)
  model.quaternion.slerp(bag.quaternion, 1 - swing)
}

const seconds = 0.19
// A progress of zero is a world-space station. One is the current grip.
// Keep the path reversible when the same cup is immediately taken back.
export function transfers() {
  const active = [null, null]
  const origin = new T.Vector3(),
    upright = new T.Quaternion(),
    grip = new T.Vector3(),
    level = new T.Quaternion(),
    horizontal = new T.Vector3(1, 0, 0),
    vertical = new T.Vector3(0, 1, 0)
  let queued = null
  function start(event) {
    if (!event) return
    if (Array.isArray(event)) {
      for (const { id, h } of event) if (active[h]?.id !== id) active[h] = null
      queued = null
      event.forEach(start)
      return
    }
    const { id, h, taking } = event
    const old = active[h]
    const rack = id === '取杯'
    const opposite = active[1 - h]
    if (rack && taking && !event.loose && opposite?.id === id &&
        !opposite.taking && opposite.rackSide === event.rackSide)
      active[1 - h] = null
    if (
      (typeof id === 'number' || id === '接杯架' || pocketActions.has(id)) &&
      active[1 - h]?.id === id &&
      !active[1 - h].taking
    )
      active[1 - h] = null
    // Serialize only crossed reaches. Ownership still changes immediately.
    const other = active[1 - h]
    if (!other || old?.id !== id) queued = null
    if (
      other &&
      old?.id !== id &&
      pads[id] &&
      pads[other.id] &&
      (pads[id][0] - pads[other.id][0]) *
        (h ? 1 : -1) *
        (pads[id][1] > 2 ? -1 : 1) <
        0
    )
      queued = h
    if (rack && !taking && other?.id === id && !other.taking &&
        other.rackSide === event.rackSide) queued = h
    // A newly paid loose cup returns to the front stack. Retrace the
    // withdrawal up to clearance height, then cross above both columns.
    const reroute = rack && !taking && old?.id === id && old.taking &&
      (old.loose || old.rackSide !== event.rackSide)
    active[h] = {
      ...event,
      ...(reroute && { fromRack: old }),
      ...(rack && old?.fromRack && old.taking !== taking &&
        old.rackSide === event.rackSide && !event.loose && { fromRack: old.fromRack }),
      ...(rack && !taking && { cup: cup() }),
      t: event.delay
        ? -event.delay / seconds
        : !reroute && old?.id === id &&
            old.taking !== taking &&
            (id !== '袋内取放' ||
              (old.slot === event.slot &&
                old.order === event.order &&
                old.number === event.number))
          ? Math.max(0, old.t)
          : taking
            ? 0
            : 1,
    }
  }
  function advance(s, dt, tilted) {
    if (queued != null && (!active[queued] || !active[1 - queued]))
      queued = null
    for (let h = 0; h < 2; h++) {
      const m = active[h]
      if (!m) continue
      const { id, taking } = m
      const hand = s.hands[h]
      const pocket = pocketActions.get(id)
      const held = id === '袋内取放'
      const bag = held && s.hands[1 - h]
      if (held && bag?.tool !== '打包袋') {
        active[h] = null
        continue
      }
      const detached = !taking && (id === '取杯' || id === '倒掉')
      const cup = detached ? m.cup : taking
        ? hand
        : held
          ? bag.cups[pocketIndex(bag, m.slot)]
          : id === '接杯架'
            ? s.blender?.cup
            : pocket
              ? occupant(s, pocket)
              : s.slots[id]
      if (!taking) m.cup = cup
      if (queued !== h)
        m.t += ((taking ? 1 : -1) * dt) / (id === '倒掉' ? 0.34 : held ? 0.32 : seconds)
      // Reversing midway through a loose-to-paid transfer replays the
      // bridge, then finishes the original lift with the residual frame.
      if (taking && m.fromRack && m.t >= 1) {
        m.t += Math.max(0, m.fromRack.t) - 1
        m.loose = m.fromRack.loose
        m.rackSide = m.fromRack.rackSide
        delete m.fromRack
      }
      if (
        !cup ||
        (held && taking && pocketIndex(bag, m.slot) >= 0) ||
        ((held || (!taking && pocket)) &&
          (cup.label?.id !== m.order || cup.label?.n !== m.number)) ||
        (taking && typeof id === 'number' && s.slots[id]) ||
        cup.tool ||
        (!taking && hand) ||
        tilted[h] != null ||
        (taking ? m.t >= 1 : m.t <= 0) ||
        (!taking && ((id === 1 && s.open) || s.shaker?.jobs[id]))
      ) {
        active[h] = null
      }
    }
    return active
  }
  function pose(cam, model, m, s, handles) {
    // Move the forearms with the gaze but keep the cup parallel to gravity.
    // Retain the vertical stroke and wrist rotation of deliberate shakes.
    level.setFromAxisAngle(vertical, cam.rotation.y)
    grip
      .set(
        model.position.x,
        model.position.y +
          0.32 * T.MathUtils.clamp(cam.rotation.x, -0.72, 0.32),
        -0.53,
      )
      .applyQuaternion(level)
      .add(cam.position)
    // Close to the counter, tuck the outside elbow back. This leaves a
    // clear strip in front of the row for the opposite hand to retrieve a cup.
    const side = Math.sign(model.position.x)
    const sin = Math.sin(cam.rotation.y),
      cos = Math.cos(cam.rotation.y)
    const rear =
      T.MathUtils.smoothstep(grip.x, -1.46, -1.16) *
      (1 - T.MathUtils.smoothstep(grip.x, 2.94, 3.24))
    const backLimit = T.MathUtils.lerp(3.44, 2.69, rear)
    const front = cam.position.z < 1.69
    const direction = front ? 1 : -1
    const limit = front ? 0.69 : backLimit
    const space = (cam.position.z - limit) * direction
    const turn = -direction * side * sin
    const tuck =
      T.MathUtils.smoothstep(turn, 0, 0.32) *
      (1 - T.MathUtils.smoothstep(space, 0.63, 0.93))
    const clearance = (grip.z - limit) * direction
    if (clearance < 0.28 * tuck) {
      // A straight push back clips the reticle on oblique approaches.
      // Slide along the counter until the cup clears the centre of view.
      grip.z = limit + direction * 0.28 * tuck
      const lateral =
        (grip.x - cam.position.x) * cos - (grip.z - cam.position.z) * sin
      const shortfall = 0.145 - side * lateral
      // Fade out the lateral correction before a side-on view flips its sign.
      if (shortfall > 0 && cos !== 0)
        grip.x +=
          side *
          Math.min(1, Math.abs(cos) / 0.26) *
          T.MathUtils.clamp(
            shortfall / cos,
            front ? -0.46 : -0.78,
            front ? 0.46 : 0.78,
          )
    }
    grip.x = T.MathUtils.clamp(grip.x, -4.22, 4.22)
    const other = active[side > 0 ? 0 : 1]
    if (other && typeof other.id === 'number') {
      const reach =
        T.MathUtils.smoothstep(other.t, 0, 0.2) *
        (1 - T.MathUtils.smoothstep(other.t, 0.62, 1))
      const rearPad = pads[other.id][1] > 2
      const outside = (rearPad ? -1 : 1) * side * (grip.x - pads[other.id][0])
      const tuck = 1 - T.MathUtils.smoothstep(outside, 0.22, 0.38)
      const yieldSpace =
        !m || active[queued] === m ? 1 : T.MathUtils.smoothstep(m.t, 0.6, 1)
      const retreat = reach * 0.34 * tuck * yieldSpace
      grip.z = rearPad
        ? Math.min(grip.z, T.MathUtils.lerp(grip.z, 2.69, yieldSpace) - retreat)
        : Math.max(grip.z, T.MathUtils.lerp(grip.z, 0.69, yieldSpace) + retreat)
    }
    model.position.copy(grip)
    cam.worldToLocal(model.position)
    upright.copy(cam.quaternion).invert()
    model.quaternion.premultiply(level).premultiply(upright)
    if (!m) return
    if (m.id === '倒掉') {
      // Keep the base outside the counter until the rim aligns with the chute.
      const t = 1 - m.t
      const align = T.MathUtils.smoothstep(t, 0, 0.68)
      const slide = T.MathUtils.smoothstep(t, 0.68, 1)
      origin.set(-3.97 + (m.h ? 0.108 : -0.108), 0.51, 0.86 - 0.53 * slide)
      grip.z = Math.max(0.86, grip.z)
      grip.lerp(origin, align)
      model.position.copy(cam.worldToLocal(grip))
      level.setFromAxisAngle(horizontal, -Math.PI / 2)
      model.quaternion.slerp(upright.multiply(level), align)
      return
    }
    if (m.id === '袋内取放') {
      poseBag(model, m, handles[1 - m.h], origin)
      return
    }
    const pocket = pocketActions.get(m.id)
    if (pocket) {
      const rise = T.MathUtils.smoothstep(m.t, 0, 0.44)
      const swing = T.MathUtils.smoothstep(m.t, 0.35, 1)
      // Lift vertically past the neighbouring lids before crossing the bag.
      const lower = T.MathUtils.smoothstep(m.t, 0.72, 1)
      origin.set(pocket.x, 0, pocket.z).lerp(grip, swing)
      origin.y = T.MathUtils.lerp(0.975 + 0.36 * rise, grip.y, lower)
      model.position.copy(cam.worldToLocal(origin))
      model.quaternion.slerp(upright, 1 - swing)
      return
    }
    if (m.id === '接杯架') {
      // The rim must slide clear of the outlet before the wrist rises.
      const slide = T.MathUtils.smoothstep(m.t, 0, 0.54)
      const lift = T.MathUtils.smoothstep(m.t, 0.4, 1)
      origin.copy(standPoint)
      origin.z -= 0.24 * slide
      origin.lerp(grip, lift)
      model.position.copy(cam.worldToLocal(origin))
      level.setFromAxisAngle(vertical, Math.PI)
      model.quaternion.slerp(upright.multiply(level), 1 - lift)
      return
    }
    const rack = m.id === '取杯'
    const [x, z] = rack ? stationPoint(s, '取杯') : pads[m.id]
    const t = T.MathUtils.smoothstep(m.t, 0, 1)
    if (rack) {
      // Lift clear of the dispenser before drawing the cup over the front row.
      const side = z > 2 ? -1 : 1
      const from = m.fromRack
      const cross = from ? T.MathUtils.smoothstep(m.t, 0.24, 0.55) : 0
      const phase = from && m.t > 0.24
        ? T.MathUtils.lerp(0.24, Math.max(0, from.t), (Math.max(m.t, 0.55) - 0.55) / 0.45)
        : m.t
      const travel = T.MathUtils.smoothstep(phase, 0.24, 1)
      const column = T.MathUtils.lerp(m.rackSide ?? 0, from?.rackSide ?? 0, cross)
      const row = T.MathUtils.lerp(m.loose ? -0.095 : 0.14, from?.loose ? -0.095 : 0.14, cross)
      origin.set(x + side * column * 0.09, 1.235, z + side * row).lerp(grip, travel)
      const reach = (origin.z - z) * side
      const raise = T.MathUtils.smoothstep(phase, 0, 0.24)
      const lower = Math.max(
        T.MathUtils.smoothstep(reach, 0.59, 0.92),
        T.MathUtils.smoothstep(phase, 0.82, 1),
      )
      origin.y = T.MathUtils.lerp(1.235 + 0.16 * raise, grip.y, lower)
      model.position.copy(cam.worldToLocal(origin))
      model.quaternion.slerp(upright, 1 - lower)
      return
    }
    if (worktop(m.id) && z > 2) {
      // Keep the rim below the pearl shelf until the cup clears its lip.
      const slide = T.MathUtils.smoothstep(m.t, 0, 0.49)
      const reach = T.MathUtils.smoothstep(m.t, 0.48, 1)
      origin.set(x, 0.953 + 0.036 * slide, z - 0.39 * slide).lerp(grip, reach)
      if (grip.z > 2.805)
        origin.y = T.MathUtils.lerp(
          0.953 + 0.036 * slide,
          grip.y,
          T.MathUtils.smoothstep(reach, 0.63, 1),
        )
      model.position.copy(cam.worldToLocal(origin))
      level.setFromAxisAngle(vertical, Math.PI)
      model.quaternion.slerp(upright.multiply(level), 1 - reach)
      return
    }
    if (worktop(m.id)) {
      // Clear the five working cups in front before reaching sideways.
      const travel = T.MathUtils.smoothstep(m.t, 0.29, 1)
      const height = T.MathUtils.smoothstep(m.t, 0, 0.33)
      const lower = T.MathUtils.smoothstep(m.t, 0.81, 1)
      origin.set(x, 0.953 + 0.44 * height, z).lerp(grip, travel)
      origin.y = T.MathUtils.lerp(0.953 + 0.44 * height, grip.y, lower)
      model.position.copy(cam.worldToLocal(origin))
      model.quaternion.slerp(upright, 1 - travel)
      return
    }
    // Slide out of the row before swinging sideways. The same curve plays
    // backwards for placements, including a click reversing a pickup.
    const slide = T.MathUtils.smoothstep(m.t, 0, 0.62)
    const swing = T.MathUtils.smoothstep(m.t, 0.46, 1)
    const forward = 0.68
    const clear = T.MathUtils.lerp(z, forward, slide)
    const lift = m.id === 1 ? T.MathUtils.smoothstep(clear, 0.38, 0.65) : slide
    origin.set(
      T.MathUtils.lerp(x, grip.x, swing),
      T.MathUtils.lerp(0.953, grip.y, t) + 0.095 * lift * (1 - t),
      T.MathUtils.lerp(clear, grip.z, swing),
    )
    model.position.copy(cam.worldToLocal(origin))
    model.quaternion.slerp(upright, 1 - t)
  }
  // With staggered reaches from a side angle the outside cup may catch
  // the inside one. Steer the cup already out of the row toward the aisle.
  const parallel = [new T.Vector3(), new T.Vector3()]
  // Two upright cups need 21 cm between axes. Leave a little extra
  // so the wrists can turn around each other instead of locking at contact.
  const clearanceRadius = 0.21001
  const wristSpacing = 0.231
  let previousAngle, previousRadius
  function separate(cam, models, tilted = []) {
    const old = previousAngle
    previousAngle = undefined
    if (
      !active.some(Boolean) ||
      !active.every((m) => !m || typeof m.id === 'number') ||
      !models.every((g) => g.visible) ||
      tilted.some((i) => i != null)
    )
      return
    for (const [h, g] of models.entries())
      cam.localToWorld(parallel[h].copy(g.position))
    const [a, b] = parallel
    const direction = active.every((m) => !m || pads[m.id]?.[1] > 2) ? -1 : 1
    const dx = a.x - b.x,
      dz = a.z - b.z
    const distance = Math.hypot(dx, dz)
    const radius = Math.max(distance, wristSpacing)
    let angle = Math.atan2(dz, dx)
    if (old !== undefined) {
      // In relative coordinates the segment between the last and next
      // frame must miss the clearance circle. Its limiting case is tangent:
      // the angular budget is the sum of the two right triangles' angles.
      const limit =
        Math.acos(clearanceRadius / previousRadius) +
        Math.acos(clearanceRadius / radius)
      const delta = angle - old
      angle =
        old +
        T.MathUtils.clamp(
          Math.atan2(Math.sin(delta), Math.cos(delta)),
          -limit,
          limit,
        )
    }
    previousRadius = radius
    previousAngle = angle
    const pushX = radius * Math.cos(angle) - dx,
      pushZ = radius * Math.sin(angle) - dz
    // Shift both wrists together if separation would push a cup into
    // the row. Keep the hand still sliding out between neighbours on track.
    const edge = direction > 0 ? 0.68 : 2.69
    const roomA = Math.max(0, (a.z - edge) * direction)
    const roomB = Math.max(0, (b.z - edge) * direction)
    const weight =
      0.5 +
      0.5 *
        (T.MathUtils.smoothstep(roomA, 0, 0.08) -
          T.MathUtils.smoothstep(roomB, 0, 0.08))
    const shift =
      direction *
      Math.max(
        0,
        -roomA - (pushZ * direction) / 2,
        -roomB + (pushZ * direction) / 2,
      )
    for (let h = 0; h < 2; h++) {
      parallel[h].x += (weight - h) * pushX
      parallel[h].z += (0.5 - h) * pushZ + shift
      models[h].position.copy(cam.worldToLocal(parallel[h]))
    }
  }
  return {
    start,
    advance,
    pose,
    separate,
    clear: () => {
      queued = null
      active.fill(null)
      previousAngle = undefined
    },
  }
}

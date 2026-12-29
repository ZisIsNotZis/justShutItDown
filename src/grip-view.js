import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const skin = 0xe7a36f
const axis = new T.Vector3(0, 1, 0)
function gripMesh(radius, square = false) {
  const parts = []
  // Curl each finger around the far side, leaving the ticket facing the player.
  function bone(a, b, r) {
    const d = b.clone().sub(a)
    const segment = new T.CapsuleGeometry(r, d.length(), 3, 8)
    segment.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(axis, d.normalize()),
    )
    const mid = a.clone().lerp(b, 0.5)
    segment.translate(mid.x, mid.y, mid.z)
    parts.push(segment)
  }
  const palm = new T.SphereGeometry(1, 12, 8)
  palm.scale(0.035, 0.069, 0.066).translate(radius + 0.029, 0, 0.015)
  parts.push(palm)
  function knuckle(angle, y, offset = 0.013) {
    const reach =
      offset +
      (square
        ? radius /
          Math.max(Math.abs(Math.cos(angle)), Math.abs(Math.sin(angle)))
        : radius)
    return new T.Vector3(Math.cos(angle) * reach, y, Math.sin(angle) * reach)
  }
  for (let j = 0; j < 4; j++) {
    const y = 0.046 - j * 0.03
    const arc = [1.36, 1.49, 1.38, 1.12][j] * (radius < 0.06 ? 1.56 : 1)
    let prev = knuckle(-0.19, y, 0.026)
    for (let k = 1; k <= 3; k++) {
      const node = knuckle(-0.19 - (arc * k) / 3, y - (0.008 * k) / 3)
      bone(prev, node, 0.014 - j * 0.0006)
      prev = node
    }
  }
  const thumb = knuckle(0.52, 0.016, 0.023)
  bone(knuckle(0.19, -0.018, 0.032), thumb, 0.023)
  bone(thumb, knuckle(radius < 0.06 ? 1.67 : 0.91, 0.026), 0.019)
  const mesh = new T.Mesh(
    mergeGeometries(parts),
    new T.MeshStandardMaterial({ color: skin, flatShading: true }),
  )
  return mesh
}

// Palm rests on the pad, thumb on its inner edge. Mirror around the
// wrist for the other hand, then rotate the whole assembly with the cloth.
function flatPalm() {
  const parts = []
  const palm = new T.SphereGeometry(1, 14, 8)
  palm.scale(0.055, 0.022, 0.051).translate(0.014, 0.039, 0.029)
  parts.push(palm)
  function finger(x, z, length, radius, yaw) {
    const bone = new T.CapsuleGeometry(radius, length, 3, 8)
    bone.rotateX(Math.PI / 2).rotateY(yaw).translate(x, 0.031, z)
    parts.push(bone)
  }
  for (let j = 0; j < 4; j++) {
    const length = [0.059, 0.064, 0.058, 0.043][j]
    finger(-0.027 + j * 0.027, -length / 2 - 0.005, length, 0.012, 0.15 - j * 0.1)
  }
  finger(-0.05, 0.016, 0.057, 0.016, 0.94)
  return new T.Mesh(mergeGeometries(parts),
    new T.MeshStandardMaterial({ color: skin, flatShading: true }))
}

// All pieces are children of the camera and never register as raycast targets.
// During a pour or strike the item already has a camera-local transform.
export function handView(cam, side) {
  const hand = new T.Group()
  cam.add(hand)
  const wide = gripMesh(0.098),
    narrow = gripMesh(0.034)
  const carton = gripMesh(0.062, true)
  const bottleGrip = gripMesh(0.075)
  const flat = flatPalm()
  hand.add(wide, narrow, carton, bottleGrip, flat)
  hand.scale.x = side
  const spoonGrip = gripMesh(0.018)
  hand.add(spoonGrip)
  const inverse = new T.Quaternion()
  const arm = new T.Group()
  cam.add(arm)
  const joint = new T.Vector3(),
    direction = new T.Vector3()
  const elbow = new T.Vector3(side * 0.46, -0.48, -0.14)
  function section(bottom, top, from, to, color) {
    const mesh = new T.Mesh(
      new T.CylinderGeometry(top, bottom, to - from, 12),
      new T.MeshStandardMaterial({ color, flatShading: true }),
    )
    mesh.position.y = (from + to) / 2
    arm.add(mesh)
    return mesh
  }
  section(0.038, 0.049, 0, 0.27, skin)
  section(0.058, 0.079, 0.23, 1, 0x106755)
  section(0.061, 0.063, 0.225, 0.28, 0xffe5ac)
  const band = section(0.051, 0.054, 0.09, 0.18, 0x18333c)
  const indicator = section(0.054, 0.055, 0.12, 0.15, 0x10978e)
  return (item, model, dirty, reader = 0) => {
    band.visible = indicator.visible = reader > 0
    indicator.material.emissive.setHex(reader === 2 ? 0xffb500 : 0x00514f)
    const rod = item?.tool === '捣棒'
    const teaJug = item?.tool === '分茶壶'
    const jug = teaJug || item?.tool === '定量奶壶'
    hand.visible = arm.visible = !!model
    if (!model) return
    const book = item?.tool === '配方册'
    const strip = item?.tool === '标签'
    const teaBox =
      item?.tool === '干珠盒' ||
      item?.tool === '茶盒' ||
      item?.tool === '柠檬筐'
    const packet =
      item?.tool === '茶包' ||
      item?.tool === '红茶包' ||
      item?.tool === '湿茶包'
    const bucket = item?.tool === '冰桶'
    const doser = item?.tool === '冰斗'
    const bag = item?.tool === '打包袋'
    const lever = item?.tool === '按红阀'
    narrow.visible = lever || bag || rod || jug || book || strip || packet
    const chopping = item?.tool === '切瓜'
    const stirring = item?.tool === '拌珠'
    const tray = item?.tool === '端珠盒' || item?.tool === '搬台'
    spoonGrip.visible =
      bucket ||
      doser ||
      tray ||
      stirring ||
      chopping ||
      item?.tool === '珍珠勺' ||
      item?.tool === '瓜勺'
    carton.visible = item?.tool === '奶盒' || teaBox
    bottleGrip.visible = item?.tool === '糖瓶'
    flat.visible = item?.tool === '抹布'
    wide.visible =
      !flat.visible &&
      !bottleGrip.visible &&
      !carton.visible &&
      !narrow.visible &&
      !spoonGrip.visible
    const palm = bottleGrip.visible
      ? bottleGrip
      : spoonGrip.visible
        ? spoonGrip
        : narrow.visible
          ? narrow
          : carton.visible
            ? carton
            : wide
    const active = flat.visible ? flat : palm
    active.material.color.setHex(dirty ? 0xb27548 : skin)
    if (flat.visible) {
      hand.position.copy(model.position)
      hand.quaternion.copy(model.quaternion)
    } else if (lever) {
      model.localToWorld(hand.position.set(side * 0.078, 0, 0.018))
      cam.worldToLocal(hand.position)
      cam.getWorldQuaternion(inverse).invert()
      model.getWorldQuaternion(hand.quaternion).premultiply(inverse)
      hand.rotateZ(side * Math.PI / 2)
    } else if (bucket || doser) {
      hand.position
        .set(0, bucket ? 0.222 : -0.104, bucket ? 0 : 0.041)
        .applyQuaternion(model.quaternion)
        .add(model.position)
      hand.quaternion.copy(model.quaternion)
      if (bucket) hand.rotateZ((-side * Math.PI) / 2)
    } else if (bag) {
      hand.position
        .set(side * 0.092, 0.453, 0)
        .applyQuaternion(model.quaternion)
        .add(model.position)
      hand.quaternion.copy(model.quaternion)
      hand.rotateZ((-side * Math.PI) / 2)
    } else if (teaBox || packet) {
      hand.quaternion.copy(model.quaternion)
      const edge = teaBox ? 0.084 : Math.max(0, 0.073 * model.scale.x - 0.034)
      hand.position
        .set(side * edge, -0.017, 0)
        .applyQuaternion(hand.quaternion)
        .add(model.position)
    } else if (carton.visible || bottleGrip.visible) {
      hand.position.copy(model.position)
      hand.quaternion.copy(model.quaternion)
    } else if (item?.tool === '袋摞') {
      hand.quaternion.copy(model.quaternion)
      hand.position.set(side * .11, .03 * model.scale.y, .03)
        .applyQuaternion(hand.quaternion).add(model.position)
    } else if (strip) {
      hand.position.copy(model.position)
      hand.quaternion.copy(model.quaternion)
      hand.position.x += side * 0.086
      hand.position.y -= 0.012
      hand.position.z -= 0.026
    } else if (book) {
      model.localToWorld(hand.position.set(side * 0.067, -0.213, 0))
      cam.worldToLocal(hand.position)
      hand.quaternion.copy(model.quaternion)
    } else if (tray) {
      model.getWorldPosition(hand.position)
      cam.worldToLocal(hand.position)
      hand.quaternion.identity()
      if (item.tool === '搬台') hand.rotation.x = Math.PI / 2 - cam.rotation.x
    } else if (stirring) {
      model.localToWorld(hand.position.set(0, 0.085, 0))
      cam.worldToLocal(hand.position)
      cam.getWorldQuaternion(inverse).invert()
      model.getWorldQuaternion(hand.quaternion).premultiply(inverse)
      hand.rotateY(Math.PI)
    } else if (spoonGrip.visible) {
      model.localToWorld(
        hand.position.set(0, chopping ? 0.029 : 0.061, chopping ? 0.19 : 0.23),
      )
      cam.worldToLocal(hand.position)
      cam.getWorldQuaternion(inverse).invert()
      model.getWorldQuaternion(hand.quaternion).premultiply(inverse)
      hand.rotateX(Math.PI / 2 - (chopping ? 0 : 0.28))
    } else {
      hand.quaternion.copy(model.quaternion)
      hand.position
        .set(
          jug ? side * (teaJug ? 0.139 * model.scale.x : 0.146) : item.tool === '瓜盆' ? side * 0.04 : 0,
          jug
            ? (teaJug ? 0.15 * model.scale.y : 0)
            : item.tool === '卷膜'
              ? 0
              : item.tool === '瓜盆'
                ? 0.052
                : rod
                  ? 0.292
                  : item.tool
                    ? 0.098
                    : 0.055,
          0,
        )
        .applyQuaternion(model.quaternion)
        .add(model.position)
    }
    if (flat.visible) joint.set(side * 0.022, 0.044, 0.068)
    else joint
      .set(
        side *
          (spoonGrip.visible
            ? 0.05
            : narrow.visible
              ? 0.067
              : bottleGrip.visible
                ? 0.104
                : carton.visible
                  ? 0.096
                  : 0.131),
        -0.023,
        0.047,
      )
    joint.applyQuaternion(hand.quaternion).add(hand.position)
    direction.copy(elbow).sub(joint)
    arm.position.copy(joint)
    arm.scale.y = direction.length()
    arm.quaternion.setFromUnitVectors(axis, direction.normalize())
  }
}

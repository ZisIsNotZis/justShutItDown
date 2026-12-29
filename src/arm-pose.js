import { Quaternion, Vector3 } from 'three'

const forward = new Vector3(0, 0, -1)
const down = new Vector3(0, -1, 0)
const upper = 0.261
const lower = 0.29

// One solver per arm. The tool sets the wrist, including during handoffs.
// Rotate the bend plane with the reach so a hand swinging below the shoulder
// sends the elbow behind the apron instead of folding it through the torso.
export function armPose(side, sleeve, forearm) {
  const shoulder = new Vector3(side * 0.236, 1.407, 0)
  const elbow = new Vector3()
  const axis = new Vector3()
  const rotation = new Quaternion()
  function segment(mesh, a, b, local, dim, length) {
    axis.subVectors(b, a)
    mesh.position.lerpVectors(a, b, 0.5)
    mesh.scale[dim] = axis.length() / length
    mesh.quaternion.setFromUnitVectors(local, axis.normalize())
  }
  return (wrist) => {
    axis.subVectors(wrist, shoulder)
    const d = axis.length()
    if (d > 1e-8) axis.divideScalar(d)
    else axis.copy(forward)
    rotation.setFromUnitVectors(forward, axis)
    // Keep a small bend through full extension. Beyond reach, distribute
    // stretch across both links. Never displace a cup from its actual pad.
    const span = Math.max(0.08, Math.min(d, upper + lower - 0.004))
    const along = (span * span + upper * upper - lower * lower) / (2 * span)
    const bend = Math.sqrt(upper * upper - along * along)
    elbow
      .set(side * 0.48, -0.88, 0)
      .normalize()
      .applyQuaternion(rotation)
      .multiplyScalar(bend)
      .addScaledVector(axis, (along * d) / span)
      .add(shoulder)
    segment(sleeve, shoulder, elbow, down, 'y', upper)
    segment(forearm, elbow, wrist, forward, 'z', lower)
    return elbow
  }
}

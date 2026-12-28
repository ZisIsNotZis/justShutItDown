import * as T from 'three'

export const scoopTime = 0.24
export const pieceDelay = 0.012
export function spoonRotation(q, side, age) {
  const turn =
    T.MathUtils.smoothstep(age, 0.16, 0.28) *
    (1 - T.MathUtils.smoothstep(age, 0.29, 0.4))
  q.setFromEuler(euler.set(0, side * 0.86, side * turn * 1.64, 'YXZ'))
}
const euler = new T.Euler()
export function spoonOffset(v, side) {
  return v.set(side * 0.092, 0.38, 0)
}
export function pieceOffset(v, j) {
  return v.set(
    ((j % 2) - 0.5) * 0.062,
    0.043,
    (Math.floor(j / 2) - 0.5) * 0.068,
  )
}

// Cache the exact position at which each piece leaves the rotating bowl.
// Both hands use the same receiving cup coordinates, mirrored at the handle.
const starts = [-1, 1].map((side) =>
  Array.from({ length: 4 }, (_, j) => {
    const q = new T.Quaternion()
    spoonRotation(q, side, scoopTime + j * pieceDelay)
    return pieceOffset(new T.Vector3(), j)
      .applyQuaternion(q)
      .add(spoonOffset(new T.Vector3(), side))
  }),
)
export function slideFromSpoon(v, side, j, age) {
  v.lerp(starts[side === 1 ? 1 : 0][j], 1 - T.MathUtils.smoothstep(age, 0, 0.1))
}

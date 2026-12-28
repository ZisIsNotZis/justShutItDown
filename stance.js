import { bottleName } from './syrup.js'
// The camera is the worker's body. Use the same room bounds when walking
// and opening a backup, including the delivery desk and rear ice machine.
export function keepInShop(p) {
  p.x = Math.min(4.1, Math.max(-4.1, p.x))
  p.z = Math.min(3.3, Math.max(0.85, p.z))
  if (p.x > -1.06 && p.x < 3.31 && p.z > 2.59) {
    const d = p.z - 2.59
    if (p.x + 1.06 < d) p.x = -1.06
    else if (3.31 - p.x < d) p.x = 3.31
    else p.z = 2.59
  }
  if (p.x >= -3.1 && p.x < -2.06 && p.z > 2.55) p.z = 2.55
  if (p.x < -3.1 && p.z > 2.67) {
    if (p.x + 3.1 > 2.67 - p.z) p.x = -3.1
    else p.z = 2.67
  }
  if (p.x >= -2.06 && p.x <= -1.06) p.z = Math.min(p.z, 2.64)
  return p
}
export function stance(s) {
  const saved = s.hands.some((c) => c?.dose) ? s.dosePose : s.stance
  if (!saved) return
  const { x, z, yaw, pitch } = saved
  if (
    ![x, z, yaw, pitch].every(Number.isFinite) ||
    Math.abs(x) >= 4.5 ||
    z <= 0 ||
    z >= 3.6 ||
    Math.abs(pitch) >= 1.6
  )
    return
  return keepInShop({ x, z, yaw, pitch })
}
export function rememberStance(s, cam) {
  const { x, z } = cam.position
  const pos = { x, z, yaw: cam.rotation.y, pitch: cam.rotation.x }
  // Keep the original in-flight dosing format readable by older builds.
  if (s.hands.some((c) => c?.dose)) {
    s.dosePose = pos
    delete s.stance
  } else {
    delete s.dosePose
    s.stance = pos
  }
}
export function handsAtPause(s, seat) {
  if (s.moving && (seat == null || seat === s.mover)) return '双手搬着' + s.moving
  if (s.hands[0]?.tool === '瓜箱') return '双手抱着瓜箱'
  return s.hands
    .map((c, h) => {
      if (!c) return ''
      const side = h ? '右手' : '左手'
      if (c.tool === '打包袋') return side + '袋里有 ' + c.cups.length + ' 杯'
      if (c.tool === '糖瓶') return side + bottleName(c)
      if (c.tool) return side + '拿着' + c.tool
      if (c.label)
        return side + '拿着 #' + c.label.id + ' 的 ' + c.label.n + ' 号杯'
      return (
        side +
        (c.tea || c.milk || c.fruit || c.pearls || c.sugar || c.ice
          ? '拿着未贴签的饮料'
          : '拿着空杯')
      )
    })
    .filter(Boolean)
    .join('，')
}

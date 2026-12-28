import { rackSize } from './syrup.js'
export const rackX = -0.47
export const rackZ = 2.76
export const rackY = 0.49
export function bottleX(index) {
  return rackX + (index - (rackSize - 1) / 2) * 0.126
}
// Keep the point of contact through the inventory change and withdrawal.
export function bottleSlot(s, task) {
  const { full, empty } = s.syrup
  if (task === '取白糖瓶') return full + empty - 1
  if (task === '白瓶换糖' && s.syrup.delivery)
    return rackSize + s.syrup.delivery.left - 1
  if (task === '取整糖瓶') return full - 1
  if (task === '退整糖瓶') return full
  if (task === '归还空糖瓶') return full + empty
}
function ease(x) {
  const t = Math.max(0, Math.min(1, x))
  return t * t * (3 - 2 * t)
}
export function bottleMotion(s, w) {
  const pump = w.task === '换糖瓶'
  const slot = w.release?.slot ?? bottleSlot(s, w.task)
  if (!pump && slot == null) return
  if (w.walking || (!w.release && !w.progress)) return
  const duration = pump ? 0.2 : 0.4
  const t = w.release
    ? (w.next - s.time) / duration
    : ((w.progress - 1) * 0.1 + (s.time - w.next + 0.1)) / duration
  const reach = ease(t)
  if (!reach) return
  if (pump) return { reach, drop: 0, x: w.x, y: 1.118, z: 2.96 }
  // Clear the shelf lip and the sign above it before lifting.
  const down = ease(t / 0.72)
  const dock = slot >= rackSize
  return {
    reach,
    drop: 0.42 * down,
    x: dock ? 0.21 + bottleX(slot - rackSize) - rackX : bottleX(slot),
    y: 1.159 + ((dock ? 0.46 : rackY) - 1.159) * down,
    z: rackZ - 0.21 * (1 - ease((t - 0.64) / 0.36)),
  }
}

export function shelfMotion(s, w) {
  const feed = w.target === '撑袋架'
  if (!feed && w.target !== '收袋' && w.target !== '整摞袋')
    return bottleMotion(s, w)
  if (w.walking || (!w.release?.sleeve && !w.progress)) return
  const t = w.release?.sleeve
    ? (w.next - s.time) / 0.4
    : (w.progress * 0.1 + s.time - w.next) / 0.4
  if (w.target === '收袋')
    return {
      reach: ease(t),
      drop: 0,
      x: -1.52,
      y: 1.159 + 0.7 * ease(t / 0.8),
      z: 2.72 + 0.21 * ease((t - 0.78) / 0.22),
    }
  const down = ease(t / 0.78)
  return {
    reach: ease(t),
    drop: (feed ? 0.59 : 0.42) * down,
    x: feed ? 3.46 : 2.39,
    y: 1.159 + ((feed ? 0.24 : 0.54) - 1.159) * down,
    z: 0.89 - 0.16 * ease((t - 0.78) / 0.22),
  }
}

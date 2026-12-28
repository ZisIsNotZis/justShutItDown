import { allHands } from './hands.js'

// Gameplay capacities in ml. The floor mop never enters the utensil sink.
export const trayCapacity = 450
export const mopCapacity = 1200
export const jugTrayCapacity = 300
// Both trays drain into the same strip of floor. Keep the jug share for
// the pool's centre as it spreads and shrinks, not as extra spilled tea.
function pool(a, ml, jug) {
  a.floorTea = (a.floorTea ?? 0) + ml
  if (jug) a.jugFloor = (a.jugFloor ?? 0) + ml
}
function catchTea(s, ml, jug) {
  const obj = jug ? s.clean : s,
    key = jug ? 'jugSpill' : 'spill'
  const limit = jug ? jugTrayCapacity : trayCapacity
  const total = (obj[key] ?? 0) + ml
  obj[key] = Math.min(limit, total)
  const excess = total - obj[key]
  if (excess > 1e-8) pool(s.clean, excess, jug)
  return excess
}
export function restoreRunoff(s) {
  if (s.spill > trayCapacity) catchTea(s, 0, false)
  if (s.clean.jugSpill > jugTrayCapacity) catchTea(s, 0, true)
}
export function runoff(s, ml, jug = false) {
  if (!(ml > 0)) return
  const excess = catchTea(s, ml, jug)
  if (excess > 1e-8) s.ledger.floorTea = (s.ledger.floorTea ?? 0) + excess
  s.ledger.spilled += ml
}
export function puddleX(a) {
  return (
    -0.27 +
    0.337 * (a.floorTea ? Math.min(1, (a.jugFloor || 0) / a.floorTea) : 0)
  )
}
export function mopAction(s, id, h) {
  const item = s.hands[h]
  if (item?.tool === '拖把') {
    if (id === '拖把') {
      s.clean.mopEpoch = (s.clean.mopEpoch ?? 0) + 1
      s.hands[h] = null
      return '拖把已洗净归桶，去洗手'
    }
    if (id !== '地面积茶') return '拖把只拖地，用完送回蓝桶'
    const a = s.clean
    if (!a.floorTea) return '地面干净了'
    if (item.ml >= mopCapacity) return '拖把吸满了，放回蓝桶换洗'
    const take = Math.min(a.floorTea, 200, mopCapacity - item.ml)
    item.ml += take
    if (a.jugFloor) a.jugFloor *= 1 - take / a.floorTea
    a.floorTea -= take
    if (a.floorTea < 1e-7) {
      a.floorTea = 0
      delete a.jugFloor
    }
    return !a.floorTea
      ? '拖干了，送回蓝桶'
      : item.ml >= mopCapacity
        ? '拖把吸满了，放回蓝桶换洗'
        : '继续拖'
  }
  if (id === '地面积茶') return '清洗站下方蓝桶拿拖把'
  if (item) return '先腾出这只手'
  if (s.prepper?.hands[0]?.tool === '拖把') return '小禾在拖地，蓝桶旁留条路'
  if (allHands(s).some((c) => c?.tool === '拖把')) return '搭档正在拖地'
  s.clean.mopEpoch = (s.clean.mopEpoch ?? 0) + 1
  s.hands[h] = { tool: '拖把', ml: 0 }
  s.clean.hands[h] = true
  return '按住拖掉阀前积茶，拖完放回蓝桶'
}
export function mopGuide(s, h) {
  return s.clean.floorTea && s.hands[h].ml < mopCapacity
    ? ['地面积茶', '按住拖掉茶阀前的积茶']
    : ['拖把', '拖把送回蓝桶换洗']
}

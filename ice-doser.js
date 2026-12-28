import { baseTicket } from './sweep-ticket.js'
import { handRelease } from './ice-fall.js'
import { drawIce, dateBucket, bucketWater } from './ice-batches.js'
import { allHands } from './hands.js'
import { cupExpired } from './freshness.js'
import { pour, iceNeeded } from './drinks.js'
import { cubeLife } from './cup-ice.js'
import { buyEquipment } from './day.js'
// A deliberate pass follows the printed ticket. The ordinary scoop still
// pours on an unlabelled cup or a no-ice request.
export function iceTicket(s, c) {
  const key = baseTicket(s, c)
  if (key && Number(c.ice || 0) <= iceNeeded(c.label)) return key
}
export function enoughIce(cup) {
  return Number(cup?.ice || 0) >= Math.max(1, iceNeeded(cup?.label))
}
export const doserPrice = 18
export const cells = 4
export const clipPrice = 8
export const cellCount = (item) => (item?.extra ? cells + 1 : cells)
// Use the normal scoop whenever the source or empty cells already
// limit the transfer. Shift is needed only to avoid actual surplus.
export function planCells(s, scoop, need, bucket) {
  const source = bucket ? null : s.ice.bin && !s.ice.wash ? '加冰' : '制冰机'
  const stock = bucket
    ? bucket.count
    : source === '加冰'
      ? s.ice.bin
      : s.ice.reserve
  const room = cellCount(scoop) - scoop.count
  const left = Math.min(room, need - scoop.count)
  return {
    source,
    left,
    stock,
    single: left > 0 && left < Math.min(room, stock),
  }
}
// A hole stays in the same physical cell until the next refill.
export function dateDoser(item, now) {
  if (item?.tool === '冰斗' && item.count && !item.iceAt)
    item.iceAt = Array(item.count).fill(now)
}
function loadCells(item, starts, now) {
  dateDoser(item, now)
  const cells = (item.iceAt ??= [])
  for (let i = 0, j = 0; j < starts.length; i++) {
    if (cells[i] != null) continue
    cells[i] = starts[j++]
    item.count++
  }
}
function oldestCell(item) {
  let index = -1
  item.iceAt?.forEach((at, i) => {
    if (at != null && (index < 0 || at < item.iceAt[index])) index = i
  })
  return index
}
export function doserMelt(item, now) {
  const i = oldestCell(item)
  if (i < 0) return ''
  const age = now - item.iceAt[i]
  if (age >= cubeLife) return '有格化成水了 · Shift 点挂架排水'
  if (age >= cubeLife * 0.75) return '有格只剩冰碴 · 尽快用'
  return age >= cubeLife * 0.5 ? '斗里有冰化了一半' : ''
}
export function spentDoser(item, now) {
  const i = oldestCell(item)
  return i >= 0 && now - item.iceAt[i] >= cubeLife
}
function clipHint(s) {
  return (
    'Shift+点挂架' +
    (s.doserClip === '装好'
      ? '拆下第五格'
      : s.doserClip
        ? '装第五格'
        : '加装第五格 ¥' + clipPrice)
  )
}
export function hasDoser(s) {
  return allHands(s).some((c) => c?.tool === '冰斗')
}
export function doserHint(s) {
  if (s.ice.wash) return '冰盒冲洗中，等洗完再取'
  if (!s.doser) return '买四格冰斗 ¥' + doserPrice + ' · 一格一份'
  if (hasDoser(s))
    return s.hands.some((c) => c?.tool === '冰斗')
      ? s.hands.some((c) => c?.tool === '冰斗' && !c.count)
        ? '点此挂回 · ' + clipHint(s)
        : '点此挂回 · 余冰报废'
      : '搭档正在用冰斗'
  return '取冰斗 · 前台或制冰机装冰'
}
export const singleCellActions = ['加冰', '制冰机', '桶内装冰', '手中加冰']
export function useDoser(s, id, h, single = false) {
  const item = s.hands[h]
  const capacity = cellCount(item)
  const limit = single ? 1 : capacity
  const full = item?.extra ? '五格已满' : '四格已满'
  if (id === '冰斗排水') {
    if (item?.tool !== '冰斗') return '用持斗手点挂架'
    let drained = 0
    item.iceAt?.forEach((at, i) => {
      if (at == null || s.time - at < cubeLife) return
      item.iceAt[i] = null
      drained++
    })
    if (!drained) return '没有融尽的格子'
    item.count -= drained
    if (!item.count) delete item.iceAt
    s.ledger.wasteIce = (s.ledger.wasteIce || 0) + drained
    return '排掉 ' + drained + ' 格融水 · 剩 ' + item.count + ' 格冰'
  }
  if (id === '冰斗扩格') {
    if (item?.tool !== '冰斗') return '用持斗手点挂架'
    if (item.count) return '先用完斗里的冰，再拆装第五格'
    if (!s.doserClip) {
      if (s.money < clipPrice)
        return '第五格还差 ¥' + (clipPrice - s.money).toFixed(2)
      buyEquipment(s, '冰斗第五格', 100 * clipPrice)
    }
    if (item.extra) {
      delete item.extra
      s.doserClip = '挂架'
      return '第五格留在挂架 · 现在一斗四杯'
    }
    s.doserClip = '装好'
    item.extra = true
    return '扣好第五格 · 现在一斗五杯'
  }
  if (id === '冰斗') {
    if (item?.tool === '冰斗') {
      s.ledger.wasteIce = (s.ledger.wasteIce || 0) + item.count
      s.hands[h] = null
      return '冰斗挂回 · 弃冰 ' + item.count + ' 份'
    }
    if (item) return '空手取冰斗'
    if (s.ice.wash) return '冰盒冲洗中，等洗完再取'
    if (!s.doser) {
      if (s.money < doserPrice)
        return '四格冰斗还差 ¥' + (doserPrice - s.money).toFixed(2)
      buyEquipment(s, '四格冰斗', 100 * doserPrice)
      s.doser = true
    }
    if (hasDoser(s) || s.ice.wash) return doserHint(s)
    s.hands[h] = { tool: '冰斗', count: 0 }
    if (s.doserClip === '装好') s.hands[h].extra = true
    return '空斗 · 点加冰台或制冰机装冰'
  }
  if (spentDoser(item, s.time)) return doserMelt(item, s.time)
  if (id === '桶内装冰') {
    const bucket = s.hands[1 - h]
    if (item?.tool !== '冰斗' || bucket?.tool !== '冰桶')
      return '另一手要提冰桶'
    if (s.clean.hands[1 - h]) return '先洗手'
    const n = Math.min(limit, capacity - item.count, bucket.count)
    if (!n) return full
    dateBucket(bucket, s.time)
    if (bucketWater(bucket, s.time)) return '桶里有融水 · 去加冰台滤掉'
    loadCells(item, bucket.iceAt.splice(0, n), s.time)
    bucket.count -= n
    if (!bucket.count) s.hands[1 - h] = null
    s.ice.doserUsed = true
    return (
      '装好 ' +
      item.count +
      ' 格 · ' +
      (bucket.count ? '桶里剩 ' + bucket.count + ' 份' : '空桶已挂回')
    )
  }
  if (id === '加冰' || id === '制冰机') {
    const src = id === '加冰' ? 'bin' : 'reserve'
    const n = Math.min(limit, capacity - item.count, s.ice[src])
    if (!n)
      return item.count === capacity
        ? full
        : src === 'bin'
          ? '冰盒空了 · 去制冰机装'
          : '制冰中'
    loadCells(item, drawIce(s, src, n), s.time)
    s.ice.doserUsed = true
    if (src === 'bin') s.ice.used = true
    return '装好 ' + item.count + ' 格 · 按住扫杯，避开去冰单'
  }
  const handheld = id === '手中加冰'
  if (handheld && s.clean.hands[1 - h]) return '先洗手'
  if (!handheld && typeof id !== 'number') return '拿冰斗点杯垫，或点冰斗牌归还'
  if (!item.count) return '空斗 · 去加冰台或制冰机'
  const cup = handheld ? s.hands[1 - h] : s.slots[id]
  if (handheld && (!cup || cup.tool)) return '另一手要拿杯'
  if (!cup) return '先摆杯'
  if (cup.tainted || cup.stale || cupExpired(s, cup)) return '这杯得回收'
  // Tip enough loaded cells to finish a triple portion. Each cell still
  // checks capacity before leaving the scoop.
  const goal = Math.max(1, iceNeeded(cup.label))
  let remaining = limit
  do {
    dateDoser(item, s.time)
    const i = oldestCell(item)
    const before = cup.ice
    const result = pour(s, cup, '加冰', item.iceAt[i])
    if (cup.ice === before) return result
    if (handheld) {
      item.tippedAt = s.time
      cup.iceFalls.at(-1).delay += handRelease
    }
    item.iceAt[i] = null
    if (!--item.count) delete item.iceAt
  } while (--remaining && item.count && Number(cup.ice) < goal)
  if (Number(cup.ice) < goal)
    return (
      (item.count ? '已加一格' : '冰斗空了') +
      ' · 还差 ' +
      (goal - Number(cup.ice)) +
      ' 份冰'
    )
  return item.count
    ? '哗啦 · 余 ' + item.count + ' 格'
    : '冰斗空了 · 补冰或挂回'
}

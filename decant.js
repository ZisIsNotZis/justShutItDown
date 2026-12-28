import { worktop } from './layout.js'
import { scaleError } from './jug-meter.js'
import { locked } from './press.js'
import { warmth, floatBase, volume, teaTarget } from './drinks.js'
import { cupExpired } from './freshness.js'

export function pouringMilk(c) {
  return !!c?.milk && !c.tool && !c.tea && volume(c) === c.milk
}

export function stoppedPour(s, from, to) {
  return (
    (!from?.tea && (!pouringMilk(from) || to?.milk >= 130)) ||
    from.doseLeft === 0 ||
    (from.tool === '分茶壶' &&
      s.jug?.scales &&
      to &&
      to.tea >= teaTarget(to) - 1e-8)
  )
}
export const flowRate = 160
export function pourPad(id) {
  if (typeof id !== 'string' || !/^(?:分茶|细倒)(0|[1-9]\d?)$/.test(id))
    return null
  return Number(id.slice(2))
}
export function handPour(id) {
  return id === '分茶手中' || id === '细倒手中'
}
export function blocked(s, h, i) {
  if (worktop(i) === '后台') return '上层珍珠架挡着，先取出杯子'
  if (s.shaker?.jobs[i]) return '等设备松开'
  if (i !== '手中' && locked(s, i)) return '等锤头离开杯位'
  const from = s.hands[h],
    to = i === '手中' ? s.hands[1 - h] : s.slots[i]
  if (warmth(from, s.time) || warmth(to, s.time)) return '热饮不能分茶'
  if (from?.dose || to?.dose) return '等奶糖出料后再分茶'
  if (from?.tool === '分茶壶' && !from.tea)
    return (
      '壶空了 · 放回壶座补茶' +
      (from.doseLeft
        ? ' · 本份还差 ' + Math.ceil(from.doseLeft - 1e-8) + ' ml'
        : '')
    )
  if (
    !from ||
    (from.tool && from.tool !== '分茶壶') ||
    (!from.tea && !pouringMilk(from))
  )
    return '手里没有茶底或纯奶'
  if (from.doseLeft === 0)
    return (
      '到量停流 · ' +
      (to && !to.tool ? '当前杯茶底 ' + Math.round(to.tea) + ' ml · ' : '') +
      '持壶手点下一杯复位'
    )
  if (i === '手中' && (!to || to.tool || s.clean.hands[1 - h]))
    return s.clean.hands[1 - h] ? '接杯手要洗净' : '另一只手拿敞口杯'
  if (!to || to.tool) return '先在圆垫上放接茶杯'
  if (from.lid || to.lid) return '封杯后不能分茶'
  if (s.clean.hands[h] || from.tainted || to.tainted) return '手或杯口不干净'
  if (from.stale || to.stale || cupExpired(s, from) || cupExpired(s, to))
    return '杯内原料已到期'
  if (pouringMilk(from)) {
    if (from.blended || from.shakes || to.blended || to.shakes)
      return '摇过或打过的杯子不能分奶'
    if (to.milk >= 130) return '接杯已有一份奶 · 换杯再倒'
    if (volume(to) > 499 + 1e-8) return '接杯装不下 1 ml'
    return ''
  }
  if (volume(from) !== from.tea) return '只能从纯茶杯分茶'
  if (from.tool === '分茶壶' && s.jug?.scales) return scaleError(s, i)
  if (volume(to) >= 500 - 1e-8) return '接茶杯已满'
  return ''
}
// Each command accounts for at most one frame of contact. No ongoing pour
// survives release, a lost connection, or a removed receiving cup.
export function decant(s, h, i, seconds, fine = false, batched = false) {
  const error = blocked(s, h, i)
  if (error) return error
  const from = s.hands[h],
    to = i === '手中' ? s.hands[1 - h] : s.slots[i]
  const elapsed = Math.min(0.1, seconds, s.time - (from.pouredAt ?? -1))
  if (!(elapsed > 0)) return ''
  const gentle = floatBase(to)
  const weigh = from.tool === '分茶壶' && s.jug?.scales
  const amount = Math.min(
    weigh ? teaTarget(to) - to.tea : Infinity,
    from.tea,
    from.doseLeft ?? Infinity,
    500 - volume(to),
    elapsed *
      (fine ? 60 : gentle ? 100 : from.tool === '分茶壶' ? 240 : flowRate),
  )
  // Several short contacts (e.g. Shift during a pour) can arrive within
  // one host tick. Share at most 100 ms of recent time across all targets.
  from.pouredAt = batched
    ? Math.min(s.time, Math.max(from.pouredAt ?? -1, s.time - 0.1) + elapsed)
    : s.time
  if (pouringMilk(from)) {
    // Pumps, tickets and the milk ledger use whole ml. Carry sub-ml
    // contact time across frames, never credit a fraction as a full dose.
    const flow = elapsed * (fine ? 60 : flowRate) + (from.milkCarry || 0)
    const ml = Math.min(
      Math.floor(flow + 1e-8),
      from.milk,
      130 - (to.milk || 0),
      Math.floor(500 - volume(to) + 1e-8),
    )
    from.milkCarry = Math.max(0, flow - Math.floor(flow + 1e-8))
    if (ml > 0) {
      // A stopped pour can leave one measured dose across two loose cups.
      // Never infer a common source from equal shelf lives or volumes.
      if (!to.milk && from.milk % 130 === 0) {
        s.milkSplitSeq = (s.milkSplitSeq ?? 0) + 1
        from.milkSplit = s.milkSplitSeq
        to.milkSplit = -s.milkSplitSeq
      } else if (!from.milkSplit || from.milkSplit !== -to.milkSplit) {
        delete from.milkSplit
        delete to.milkSplit
      }
      from.milk -= ml
      if (!from.milk) delete from.milkCarry
      to.milk = (to.milk || 0) + ml
      if (to.milk === 130 || !from.milk) {
        delete from.milkSplit
        delete to.milkSplit
      }
      if (from.until != null)
        to.until = Math.min(to.until ?? Infinity, from.until)
    }
    return (
      '分奶 · 手里剩 ' +
      from.milk +
      ' ml · 接杯 ' +
      (to.milk || 0) +
      (to.milk === 130 ? ' ml · 一份到量' : ' / 130 ml')
    )
  }
  if (amount > 0) {
    delete from.manualFlow
    delete to.manualFlow
  }
  if (amount > 0) {
    if (from.mixedTea || (to.tea && !!from.black !== !!to.black))
      to.mixedTea = true
    if (from.black) to.black = true
  }
  from.tea -= amount
  if (from.doseLeft != null) {
    from.doseLeft -= amount
    if (from.doseLeft < 1e-8) {
      from.doseLeft = 0
      s.jug.clicks = (s.jug.clicks || 0) + 1
    }
  }
  if (from.tea < 1e-8) {
    from.tea = 0
    delete from.black
    delete from.mixedTea
    delete from.trace
  }
  if (gentle) to.topTea = (to.topTea || 0) + amount
  to.tea += amount
  if (weigh && teaTarget(to) - to.tea < 1e-8) {
    to.tea = teaTarget(to)
    s.jug.clicks = (s.jug.clicks || 0) + 1
  }
  if (from.until != null) to.until = Math.min(to.until ?? Infinity, from.until)
  return (
    (fine
      ? gentle
        ? '沿冰细倒 · 手里剩 '
        : '细倒 · 手里剩 '
      : gentle
        ? '沿冰缓倒 · 手里剩 '
        : '分茶 · 手里剩 ') +
    Math.round(from.tea) +
    ' ml · 杯中 ' +
    Math.round(to.tea) +
    ' ml'
  )
}

// Test the reach to the rim, not just the distance to the other worker.
// The torso is approximated by a vertical cylinder in the narrow aisle.
export function pourObstruction(from, pad, peer, staff, prepper) {
  if (!pad) return ''
  const dx = pad[0] - from.x,
    dz = pad[1] - from.z
  const length2 = dx * dx + dz * dz
  if (!length2) return ''
  for (const p of [peer, staff, prepper]) {
    if (!p) continue
    const x = p.x - from.x,
      z = p.z - from.z
    const t = (x * dx + z * dz) / length2
    if (t > 0 && t < 1 && Math.hypot(x - t * dx, z - t * dz) < 0.245)
      return (
        (p === peer ? '搭档' : p === prepper ? '小禾' : '阿满') +
        '挡着杯口 · 让开再倒'
      )
  }
  return ''
}

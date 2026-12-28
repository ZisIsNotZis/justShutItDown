import { sweepTicket } from './sweep-ticket.js'
import { meterFrame } from './meter-motion.js'
import { bottleName } from './syrup.js'
import { meetingSpace } from './meeting-space.js'
import { bucketWater, bucketHint } from './ice-batches.js'
import { spentDoser, doserMelt, cellCount } from './ice-doser.js'
import { flagged } from './freshness.js'
import { cartonVolume, exposureLeft } from './milk-stock.js'
import { cartonBags, teaAmount } from './tea-stock.js'

const packaging = new Set(['袋摞', '整包杯', '卷膜', '五连杯', '杯盖'])

const pitcher = c => c?.tool === '定量奶壶' || c?.tool === '分茶壶'

function pitcherBlock(s, c) {
  if (!pitcher(c)) return
  if (c.stale || c.tainted || c.until <= s.time) return '壶里原料已失效，先送洗'
  if (c.tool === '定量奶壶' && meterFrame(s, c)?.id != null)
    return '等奶壶回到手里再递'
  if (c.tool === '分茶壶' && c.pouredAt != null && s.time - c.pouredAt < 0.12)
    return '先收住茶流再递壶'
}

// One offer covers the exact run of outstanding printed numbers, including
// nonconsecutive tickets from a mixed order. A swapped head needs new consent.
function paperRun(s, c) {
  if (c?.tool !== '标签' || c.tainted || !c.count || c.strip?.length !== c.count)
    return
  const keys = []
  for (const label of c.strip) {
    if (label.scuffed || label.id !== c.strip[0].id) return
    const key = sweepTicket(s, { label })
    if (!key || keys.includes(key)) return
    keys.push(key)
  }
  return keys.join('|')
}

function obstacle(a, b, item) {
  const dx = b.x - a.x,
    dz = b.z - a.z,
    d = Math.hypot(dx, dz)
  if (d > 1.38 || d < 0.48) return '走近搭档，隔一步递接'
  // The grip reaches 52 cm forward and the paper bag extends another
  // 24 cm. Leave the receiver room in front of their torso.
  if (pitcher(item) && d < 0.96) return '壶把顶住了，退半步再递'
  if (item?.tool === '打包袋' && d < 0.94) return '袋子顶住了，退半步再递'
  if (item?.tool === '冰桶' && d < 0.92) return '冰桶顶住了，退半步再递'
  if (item?.tool === '冰斗' && d < 0.86) return '冰斗顶住了，退半步再递'
  if (item?.tool === '瓜盆' && d < 0.95) return '瓜盆顶住了，退半步再递'
  if (packaging.has(item?.tool) && d < 0.9) return '包材顶住了，退半步再递'
  if (item && meetingSpace(a, b).blocked) {
    const noun = pitcher(item) ? '壶' : packaging.has(item.tool) ? '住包材'
      : item.tool === '糖瓶' ? '瓶' : item.tool === '标签' ? '签' : item.tool || '杯'
    return '柜角挡' + noun + '，到过道里再递'
  }
  const front = (p) => -(Math.sin(p.yaw) * dx + Math.cos(p.yaw) * dz)
  if (front(a) < d * 0.65 || front(b) > -d * 0.65) return '两人面对面再递接'
}
function busy(s, hands) {
  return s.moving || hands.some((c) => c?.drop || c?.dose || c?.atBlender)
}
function iceBlock(s, c) {
  if (c?.tool === '冰桶' && bucketWater(c, s.time))
    return '冰桶里有融水，先去加冰台滤掉'
  if (c?.tool === '冰斗' && spentDoser(c, s.time))
    return '冰斗有格化了，先 Shift 点挂架排水'
}
function canPass(s, c) {
  if (c?.tool === '标签') return !!paperRun(s, c)
  if (pitcher(c)) return !pitcherBlock(s, c)
  if (packaging.has(c?.tool)) return c.count > 0 && !c.tainted
  if (c?.tool === '糖瓶') return !c.expired && !c.tainted
  if (c?.tool === '冰斗' || c?.tool === '冰桶') return !iceBlock(s, c)
  if (c?.tool === '瓜盆')
    return c.count === c.dates.length && c.dates.every((date) => date > s.time)
  if (c?.tool === '瓜勺' || c?.tool === '捣棒') return true
  if (c?.tool === '打包袋')
    return !c.problem && c.cups.every((cup) => cup.label && cup.lid && !flagged(s, cup))

  return (
    c &&
    !(c.until <= s.time) &&
    !(c.tool === '奶盒' && (c.through < s.day || !exposureLeft(c))) &&
    (!c.tool || ['茶盒', '干珠盒', '茶包', '奶盒'].includes(c.tool)) &&
    !c.stale &&
    !c.tainted &&
    !c.label?.void
  )
}
function name(c, now) {
  if (c.tool === '标签')
    return '#' + c.strip[0].id + ' 杯签 ' + c.strip.map(l => l.n).join('、') +
      ' · ' + c.count + ' 张'
  if (c.tool === '五连杯')
    return '空杯 ' + c.count + ' 只 · 预付 ' + (c.stocked || 0) + ' 只'
  if (c.tool === '杯盖') return '杯盖 ' + c.count + ' 只'
  if (pitcher(c)) {
    if (c.until == null) return c.tool + ' · 净壶'
    const milk = c.tool === '定量奶壶'
    if (!(milk ? c.count : c.tea)) return c.tool + ' · 空壶待洗'
    const amount = milk ? c.count + ' 份' : Math.round(c.tea) + ' ml'
    const dose = c.doseLeft == null ? '' : c.doseLeft
      ? ' · 本份余 ' + Math.ceil(c.doseLeft - 1e-8) + ' ml' : ' · 壶嘴待复位'
    return c.tool + ' ' + amount + dose + ' · 余 ' + Math.ceil(c.until - now) + ' 秒'
  }
  if (c.tool === '袋摞')
    return (c.paid ? '蓝带预付袋 ' : '绿带散袋 ') + c.count + ' 只'
  if (c.tool === '整包杯') return '预付空杯 ' + c.count + ' 只'
  if (c.tool === '卷膜') return '封口膜 ' + c.count + ' 杯份'
  if (c.tool === '糖瓶') return bottleName(c)
  if (c.tool === '冰桶') return bucketHint(c, now)
  if (c.tool === '冰斗')
    return ['冰斗 ' + c.count + '/' + cellCount(c) + ' 格', doserMelt(c, now)]
      .filter(Boolean)
      .join(' · ')
  if (c.tool === '打包袋')
    return !c.cups.length
      ? '空打包袋'
      : '#' +
          c.cups[0].label.id +
          ' ' +
          c.cups.length +
          ' 杯 · ' +
          (c.sealed ? '已封袋' : '未封袋') +
          ' · 吸管 ' +
          (c.straws || 0) +
          ' 支'

  if (c.tool === '瓜盆')
    return (c.catchTray ? '接瓜盒' : '瓜盆') + ' · ' + c.count + ' 份'
  if (c.tool === '瓜勺') return '瓜勺 · 待洗'
  if (c.tool === '奶盒')
    return (
      '奶盒 ' +
      cartonVolume(c) +
      ' ml · 至第' +
      c.through +
      '天 · 离柜余' +
      Math.ceil(exposureLeft(c)) +
      '秒'
    )
  if (c.tool === '干珠盒') return '干珠盒 ' + c.count + ' 袋'
  if (c.tool === '茶盒') return '茉莉茶盒 ' + teaAmount(cartonBags(c))
  if (c.tool === '茶包') return '茶包 ' + (c.litres ?? 3) + ' 升份'
  if (c.tool) return c.tool
  return (
    (c.label ? '#' + c.label.id + '-' + c.label.n + ' ' : '') +
    (c.lid ? '封口杯' : '开口杯')
  )
}
function cramped([a, b], from, h) {
  return from === h && Math.hypot(a.x - b.x, a.z - b.z) < 0.74
}
export function handoffHint(s) {
  const o = s.offer
  if (!o) {
    if (obstacle(...s.positions)) return ''
    const available = [...s.hands, ...s.partner.hands].filter((c) =>
      canPass(s, c),
    )
    if (!available.length) return ''
    if (meetingSpace(...s.positions).blocked)
      return '柜角挡住了，到过道里再递\n'
    if (available.every((item) => obstacle(...s.positions, item)))
      return '递接先退半步，给搭档留点位置\n'
    return '面对面递接 · Y 左手 / U 右手\n'
  }
  const free = [1 - o.h, o.h].filter((h) => !s.hands[h] && !s.clean.hands[h])
  const choices = free
    .filter((h) => !o.cup || !cramped(s.positions, o.h, h))
    .map((h) => (h ? 'U 右接' : 'Y 左接'))
  const hint =
    free.length && !choices.length
      ? '退半步再接'
      : choices.length
        ? '空手 ' + choices.join(' / ')
        : s.hands.every(Boolean)
          ? '先腾一只手'
          : '空手先洗净'
  return (
    (o.mine
      ? '递出 ' + o.name + ' · 再按 ' + (o.h ? 'U' : 'Y') + ' 收回'
      : '搭档递来 ' + o.name + ' · ' + hint) +
    ' · ' +
    Math.max(0, Math.ceil(o.until - s.time)) +
    ' 秒\n'
  )
}
// Only the host keeps the object reference. An offer is a revocable gesture,
// never an extra inventory slot or a promise restored from disk.
export function handoffs(s, active) {
  let pending,
    caught,
    seq = 0
  const hands = (i) => (i ? s.partner.hands : s.hands)
  const dirty = (i) => (i ? s.partner.dirty : s.clean.hands)
  function valid() {
    if (!pending) return
    const { seat, h, item, until } = pending
    if (
      !active() ||
      until <= s.time ||
      s.phase === 'closed' ||
      obstacle(...s.positions, item) ||
      busy(s, hands(seat)) ||
      dirty(seat)[h] ||
      hands(seat)[h] !== item ||
      (packaging.has(item.tool) &&
        (item.count !== pending.count || item.stocked !== pending.stocked)) ||
      (item.tool === '标签' && paperRun(s, item) !== pending.run) ||
      (pitcher(item) && (item.tea !== pending.tea || item.count !== pending.count ||
        item.doseLeft !== pending.doseLeft || item.until !== pending.deadline)) ||
      !canPass(s, item)
    )
      pending = null
    return pending
  }
  return {
    check: valid,
    catchView() {
      if (!caught) return null
      const { seat, h, item, day, cue } = caught
      if (
        !active() ||
        day !== s.day ||
        s.phase === 'closed' ||
        hands(seat)[h] !== item ||
        busy(s, hands(seat)) ||
        s.time - cue.at >= 0.32
      ) {
        caught = null
        return null
      }
      return cue
    },
    cancel(seat) {
      if (seat == null || caught?.seat === seat) caught = null
      if (seat == null || pending?.seat === seat) pending = null
    },
    view(seat) {
      const o = valid()
      return o
        ? {
            seq: o.seq,
            cup: !o.item.tool,
            mine: o.seat === seat,
            h: o.h,
            name: name(o.item, s.time),
            at: o.until - 6,
            until: o.until,
          }
        : null
    },
    use(seat, h, ack, received) {
      if (![0, 1].includes(h) || s.phase === 'closed' || !active())
        return '等搭档上工'
      const o = valid()
      if (ack == null && o?.seat === seat && o.h === h) {
        pending = null
        return '收回来了'
      }
      const why = obstacle(
        ...s.positions,
        ack == null ? hands(seat)[h] : o?.item,
      )
      if (why) return why
      if (busy(s, hands(seat))) return '先结束手头的操作'
      if (dirty(seat)[h]) return '这只手先洗干净'
      const c = hands(seat)[h]
      if (ack != null) {
        if (!o || o.seq !== ack || seat === o.seat) return '递接已取消'
        if (c) return '用空手接'
        if (!o.item.tool && cramped(s.positions, o.h, h))
          return '换只手，或退半步再接'
        // The fruit keeps falling in the original cup, but the ladle stays
        // behind even if the same cup is immediately handed back.
        if (o.item.dropFruit?.bin) o.item.dropFruit.passed = true
        if (!o.item.tool)
          caught = {
            seat,
            h,
            item: o.item,
            day: s.day,
            cue: {
              seat,
              h,
              from: o.h,
              at: s.time,
              start: rampReach(s.time - (o.until - 6)),
            },
          }
        hands(seat)[h] = o.item
        hands(o.seat)[o.h] = null
        pending = null
        received?.(
          '搭档' + (h ? '右' : '左') + '手接稳了 · ' + name(o.item, s.time),
        )
        return '接到 ' + name(o.item, s.time)
      }
      if (o && o.seat !== seat) return '搭档正在递东西'
      if (!c) return '等搭档先递过来'
      const block = pitcherBlock(s, c)
      if (block) return block
      const ice = iceBlock(s, c)
      if (ice) return ice
      if (c.tool === '瓜盆' && !canPass(s, c)) return '瓜已到期，先归盆清理'
      if (c.tool === '糖瓶' && c.expired) return '过期红瓶先退回下架'
      if (c.tool === '标签' && !paperRun(s, c))
        return '连签有变或沾污，先到标签机核对'
      if (!canPass(s, c))
        return c?.tool === '打包袋'
          ? '先处理袋里的异常杯'
          : '只能递可用的杯、连签、五连杯、杯盖、分茶壶、定量奶壶、整包杯、袋摞、卷膜、打包袋、茶盒、干珠盒、干茶包、奶盒、糖瓶、冰桶、冰斗、瓜盆、接瓜盒、瓜勺或捣棒'
      // The last pour or strike belongs to the giver, not the next grip.
      if (c.tool === '瓜盆') {
        delete c.tip
        delete c.exchange
      }
      if (c.tool === '标签') delete c.lifted
      if (c.tool === '冰斗') delete c.tippedAt
      if (c.tool === '捣棒') delete c.stroke
      caught = null
      pending = {
        seat, h, item: c, count: c.count, tea: c.tea, stocked: c.stocked, run: paperRun(s, c),
        doseLeft: c.doseLeft, deadline: c.until, seq: ++seq, until: s.time + 6,
      }
      return ''
    },
  }
}

// Both views use the same host clock, even after dropped network frames.
export function reach(s, h, mine) {
  const o = s.offer
  if (!o || o.h !== h || o.mine !== mine) return 0
  return rampReach(s.time - o.at)
}
function rampReach(age) {
  const t = Math.min(1, Math.max(0, age / 0.18))
  return t * t * (3 - 2 * t)
}

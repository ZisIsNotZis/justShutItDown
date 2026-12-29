import { markOpening } from './opening-notes.js'
import {
  blackStage,
  redLiftLeft,
  redPackCents, redLife,
  redPotMl,
  redPackCase,
} from './black-pot-state.js'
export { blackStage }
import { redAlert, redCovered, redBatch } from './staff-red.js'
import { pickupRisk } from './pickup.js'
import { doseEnd } from './counter-dose.js'
import { allHands } from './hands.js'
import { drawWater, refillAdvice, waterHint } from './boiler.js'
import { post } from './day.js'
import { loseTea } from './tea-loss.js'
import { recipe, volume } from './drinks.js'

// House tuning, in game seconds. Keep absolute timestamps across saves.
const washSeconds = 4, brewSeconds = 12
export const blackStations = ['红茶包', '泡红茶', '接红茶', '接红尾茶', '洗红壶']
// Tail tea only goes into a signed cup. Never transfer it to a new pot.
// Allow time for the current stroke, draining, brewing and the final stroke.
function tailRisk(s, c, need) {
  const until = Math.min(s.blackPot.until, c.until ?? Infinity)
  const start = Math.max(s.time, s.outlets?.tea ?? 0)
  const first = doseEnd({ field: 'tea', from: 0, to: s.blackPot.ml, start })
  const end = doseEnd({
    field: 'tea', from: s.blackPot.ml, to: need,
    start: first + washSeconds + brewSeconds,
  })
  const order = s.book.queue.find((o) => o.id === c.label?.id)
  if (order?.due <= end) return '换壶来不及，顾客会先撤单'
  if (until <= end) return '余期不够洗壶续泡，别接尾茶'
  return pickupRisk(s, c, until)
}
function redRisk(s, c) {
  if (!c?.label || c.tea || !recipe(c.label)?.black) return
  const risk = pickupRisk(s, c, s.blackPot.until)
  if (risk) return risk + ' · 这壶留给早取的单，另泡红茶'
}
export function blackHint(s, id) {
  const hint = potHint(s, id)
  if (
    id === '接红茶' &&
    blackStage(s) === '可接茶' &&
    s.hands.every((c) => c?.label && recipe(c.label)?.black)
  )
    return hint + ' · 空格两杯连接，先右后左'
  if (id === '接红茶' && s.staff?.active && s.hands.includes(null))
    return hint + (s.staff.redTap ? ' · 阿满接茶，空手 Shift 右键撤' : ' · 空手 Shift 左键派阿满接红茶')
  if (id !== '泡红茶') return hint
  if (s.prepper?.redOrder) {
    const batch = s.prepper.redOrder
    if (batch.id) return hint + ' · 小禾跟 #' + batch.id + ' 余 ' + batch.left + ' 壶 · Shift 右键撤'
    const plan = redBatch(s)
    if (plan) return hint + ' · Shift 左键跟 #' + plan.id + ' 最多 ' + plan.left + ' 壶 ¥' + (2*plan.left) + ' · 右键撤'
    return hint + ' · 小禾接手，Shift 右键撤回'
  }
  if (s.prepper?.active && ['空壶', '提篮', '浸泡中'].includes(blackStage(s)))
    return (
      hint +
      (blackStage(s) === '空壶'
        ? ' · Shift 左键派小禾泡一壶 ¥2'
        : ' · Shift 左键派小禾提篮')
    )
  return hint
}
function potHint(s, id) {
  const b = s.blackPot,
    stage = blackStage(s)
  if (id === '红茶包') {
    if (s.hands.some((c) => c?.tool === '红茶包'))
      return '持包退回，或点下方壶盖投茶'
    if (s.redStock.count)
      return '红茶包 ' + s.redStock.count + ' 袋 · 每袋一升，投包扣 ¥2'
    if (s.redStock.eta == null) return '空手叫四袋红茶 · 18 秒到架'
    return s.redStock.eta > 0
      ? '红茶包还有 ' + Math.ceil(s.redStock.eta) + ' 秒到货'
      : '空手拆封四袋红茶'
  }
  if (stage === '空壶') return '持上层红茶包投壶 · 热水 1 升 · 12 秒提篮'
  if (stage === '洗壶中')
    return '洗壶排水 · 余 ' + Math.ceil(b.wash - s.time) + ' 秒'
  if (id === '洗红壶') return '空手弃余茶 ' + b.ml + ' ml，清渣洗壶'
  if (stage === '浸泡中')
    return '红茶 · ' + Math.ceil(b.ready - s.time) + ' 秒后提篮'
  if (stage === '提篮') return '空手提篮 · 再泡 ' + redLiftLeft(s) + ' 秒就苦了'
  if (stage !== '可接茶') return stage + ' · 点洗红壶'
  if (id === '接红茶') {
    for (const cup of s.hands) {
      if (!cup?.label || cup.lid || cup.dose || cup.label.void || cup.mixedTea ||
          (cup.tea && !cup.black)) continue
      const r = recipe(cup.label)
      if (!r?.black) continue
      const need = r.tea - cup.tea
      if (need > b.ml)
        return tailRisk(s, cup, need) ||
          '壶余 ' + b.ml + ' ml · 持杯 Shift 点接尾茶，下壶补 ' + (need - b.ml) + ' ml · 沿用较早期限'
      if (cup.tea && need > 0)
        return '还差 ' + need + ' ml · 续接后余 ' + Math.ceil(Math.min(cup.until ?? Infinity, b.until) - s.time) + ' 秒'
      const warning = redRisk(s, cup)
      if (warning) return warning
    }
  }
  return (
    '红茶 ' +
    b.ml +
    ' ml · 余 ' +
    Math.ceil(b.until - s.time) +
    ' 秒 · 持签杯接茶'
  )
}
export function blackAction(s, id, h, realtime = false) {
  const tail = id === '接红尾茶'
  const stage = blackStage(s),
    b = s.blackPot,
    c = s.hands[h]
  if (id === '红茶包') {
    const stock = s.redStock
    if (c?.tool === '红茶包') {
      stock.count++
      s.hands[h] = null
      return '干包已归架'
    }
    if (c) return '空手取红茶包'
    if (stock.count) {
      stock.count--
      s.hands[h] = { tool: '红茶包', count: 1 }
      return '拿红茶包点壶盖 · 一升热水'
    }
    if (s.prepper?.hands[0]?.tool === '红茶包') return '最后一包在小禾手里'
    if (allHands(s).some((item) => item?.tool === '红茶包'))
      return '最后一包还在手上'
    if (stock.eta == null) stock.eta = 18
    else if (!stock.eta) {
      stock.count = redPackCase
      stock.eta = null
      return '四袋已上架，再点取一袋'
    }
    return blackHint(s, id)
  }
  if (stage === '洗壶中') return blackHint(s, id)
  if (s.outlets?.tea > s.time && id !== '接红茶' && !tail) return '等壶嘴出完红茶'
  if (id === '洗红壶') {
    if (c) return '空手按洗壶'
    if (stage === '空壶') return '壶已洗净'
    loseTea(
      s.ledger,
      stage === '泡苦' ? 'bitter' : 'drained',
      b.ml,
      stage === '过期',
    )
    s.ledger.blackWaste = (s.ledger.blackWaste || 0) + b.ml
    s.hands[h] = { tool: '湿茶包', count: 1 }
    if (s.prepper && s.hands !== s.prepper.hands) delete s.prepper.redOrder
    s.blackPot = { wash: s.time + washSeconds }
    return '洗壶四秒 · 湿茶包送倒掉口'
  }
  if (id === '泡红茶') {
    if (stage !== '空壶' && c) return '空手提篮'
    if (stage === '空壶') {
      if (c?.tool !== '红茶包') return '先取上层红茶包'
      const problem = drawWater(s, 1)
      if (problem) return problem
      s.hands[h] = null
      post(s, '红茶滤包', -redPackCents)
      s.ledger.blackBrews = (s.ledger.blackBrews || 0) + 1
      if (s.prepper && s.hands === s.prepper.hands)
        s.prepper.redBrews = (s.prepper.redBrews ?? 0) + 1
      else if (s.prepper) delete s.prepper.redOrder
      markOpening(s, 'redStart')
      s.blackPot = { ml: redPotMl, ready: s.time + brewSeconds }
      return blackHint(s, id)
    }
    if (stage === '提篮') {
      if (s.prepper && s.hands === s.prepper.hands)
        s.prepper.redLifts = (s.prepper.redLifts ?? 0) + 1
      if (s.prepper?.redOrder) {
        const batch = s.prepper.redOrder
        if (s.hands !== s.prepper.hands || !batch.id || --batch.left <= 0)
          delete s.prepper.redOrder
      }
      markOpening(s, 'redLift')
      b.until = b.ready + redLife
      return '提篮滤茶 · 可接一升红茶'
    }
    return blackHint(s, id)
  }
  if (stage !== '可接茶') return blackHint(s, id)
  const r = c?.label && recipe(c.label)
  if (!r?.black || c.tool || c.label.void) return '持红茶签杯点壶嘴'
  if (c.lid || c.stale || c.tainted || c.dose || c.until <= s.time)
    return '检查杯盖、余期和出料'
  if (c.mixedTea || (c.tea && !c.black)) return '已有茉莉茶，换杯'
  const need = r.tea - c.tea
  if (need <= 0) return '红茶已足'
  if (tail && need <= b.ml) return '壶里够一杯，松开 Shift 正常接'
  if (!tail && need > b.ml)
    return '尾茶不够，' + (tailRisk(s, c, need) || 'Shift 点接余量或空手洗壶重泡')
  if (volume(c) + need > 500) return '杯里装不下了'
  const amount = tail ? b.ml : need
  const start = Math.max(s.time, s.outlets?.tea ?? 0)
  const until = Math.min(c.until ?? Infinity, b.until)
  if (tail) {
    const risk = tailRisk(s, c, need)
    if (risk) return risk
  }
  if (realtime && until <= doseEnd({field: 'tea', from: 0, to: amount, start}))
    return '出完前会过期，先检查杯子和红壶'
  b.ml -= amount
  if (realtime) {
    const outlets = (s.outlets ??= {})
    c.dose = {
      field: 'tea',
      from: c.tea,
      to: c.tea + amount,
      start,
    }
    outlets.tea = doseEnd(c.dose)
  } else c.tea += amount
  c.black = true
  c.until = until
  if (tail) {
    s.ledger.redTailMl = (s.ledger.redTailMl || 0) + amount
    return '接尾茶 ' + amount + ' ml · 下壶补 ' + (need - amount) + ' ml · 保留较早期限'
  }
  return '接红茶 ' + need + ' ml · 壶余 ' + b.ml + ' ml'
}
export function blackGuide(s, free, h, r, hand) {
  const b = s.blackPot,
    stage = blackStage(s)
  const key = hand(free)
  if (stage !== '提篮' && pickupRisk(s, s.hands[h], s.time + brewSeconds + redLife))
    return [null, '现在新泡也赶不上保鲜期，先做早取的单']
  if (stage === '可接茶' && b.ml >= r.tea - (s.hands[h]?.tea || 0)) {
    const warning = redRisk(s, s.hands[h])
    if (!warning) return null
    return free < 0
      ? [null, warning]
      : ['洗红壶', key + warning + '，洗壶会倒掉余茶']
  }
  if (stage === '剩茶渣' && s.prepper?.redOrder?.id)
    return [1, '往前台热垫这边站，不用点，给小禾让出红壶']
  if (stage === '提篮' && redCovered(s))
    return [null, '小禾在提篮，红壶前留条路']
  if (stage === '洗壶中' || stage === '浸泡中') return [null, blackHint(s)]
  if (free < 0) return [null, '腾一只手操作红壶']
  if (s.clean.hands[free]) return ['清洗站', key + '先洗手']
  if (stage === '提篮') return ['泡红茶', key + blackHint(s)]
  if (stage === '可接茶') {
    const cup = s.hands[h]
    const risk = tailRisk(s, cup ?? {}, r.tea - (cup?.tea || 0))
    const option = risk ? '' : cup?.label
      ? ' · 或持杯 Shift 点壶嘴留尾茶'
      : ' · 也可先贴红茶签，Shift 点壶嘴留尾茶'
    return ['洗红壶', key + '洗壶弃 ' + b.ml + ' ml' + option]
  }
  if (stage !== '空壶') return ['洗红壶', key + blackHint(s, '洗红壶')]
  if (!s.boiler.on) return ['烧水机', key + '开机，红壶用一升热水']
  if (s.boiler.litres < 1)
    return s.boiler.hold ||
      (s.boiler.limit != null && s.boiler.limit < 1 + (s.ledger.water || 0))
      ? ['补水开关', refillAdvice(s, 1, '恢复补水')]
      : [null, waterHint(s, 1)]
  if (s.prepper?.redOrder && s.prepper.active &&
      s.prepper.task === '借过一下！' &&
      ['红茶包', '泡红茶'].includes(s.prepper.target))
    return [1, '往前台热垫这边站，不用点，给小禾让出红壶']
  if (s.prepper?.redOrder && s.prepper.active && s.redStock.count)
    return [null, redAlert(s, s.prepper) || '小禾在备红茶，壶前留条路']
  if (s.prepper?.hands[0]?.tool === '红茶包') return [null, '红茶包在小禾手里']
  if (s.redStock.eta > 0) return [null, blackHint(s, '红茶包')]
  if (!s.redStock.count && allHands(s).some((c) => c?.tool === '红茶包'))
    return [null, '搭档拿着最后一包红茶']
  return [
    '红茶包',
    key +
      (s.redStock.count ? '取一袋红茶包，点下方壶盖' : blackHint(s, '红茶包')),
  ]
}

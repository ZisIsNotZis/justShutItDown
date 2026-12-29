import { sugarNeed } from './sugar-head.js'
import { baseTicket } from './sweep-ticket.js'
import { recipe, warmth, volume } from './drinks.js'
import { blackAction, blackStage } from './black-tea.js'
import { milkRisk, pickupRisk } from './pickup.js'
import { doseEnd, measure } from './counter-dose.js'

export function pairOutlet(id) {
  if (id === '双杯奶糖' || id === '单杯奶糖') return id
  if (id === '双杯红茶') return '接红茶'
  if (id === '双杯量奶') return '鲜奶'
  if (id === '双杯读糖') return '读签头'
}
function planned(c, field) {
  for (const job of [c?.nextDose, c?.dose])
    if (job?.field === field) return job.to
  return c?.[field] || 0
}
// The host may already have completed a queued dose by the time the input
// arrives. Stamp its target quantity, not the in-flight interpolation.
export function pairDoseStamp(s, id) {
  if (id === '双杯奶糖' || id === '单杯奶糖')
    return JSON.stringify(
      s.hands.map(
        (c) => c && [baseTicket(s, c), planned(c, 'milk'), planned(c, 'sugar')],
      ),
    )
  // A second press may leave the client before the preceding milk reply.
  // Check its own stream; recheck remaining volume on the authoritative cup.
  const field = id === '双杯红茶' ? 'tea' : id === '双杯读糖' ? 'sugar' : 'milk'
  return JSON.stringify(
    s.hands.map((c) => [baseTicket(s, c) ?? null, planned(c, field)]),
  )
}
function one(s, h, id) {
  const c = s.hands[h]
  if (s.clean.hands[h]) return '先洗手'
  if (c.atBlender || c.drop || c.blended || c.burstPearls || warmth(c, s.time))
    return '跳过'
  if (!baseTicket(s, c)) return '查杯签'
  if (id === '接红茶') {
    const r = recipe(c.label)
    if (!r.black) return '茉莉签'
    if (c.dose) return '等收手'
    if (blackStage(s) !== '可接茶') return blackStage(s)
    const start = Math.max(s.time, s.outlets?.tea ?? 0)
    const end = doseEnd({ start, field: 'tea', from: c.tea, to: r.tea })
    const until = Math.min(s.blackPot.until, c.until ?? Infinity)
    if (until <= end || pickupRisk(s, c, until)) return '余期不足'
    const msg = blackAction(s, id, h, true)
    return c.dose ? r.tea - c.tea + ' ml' : msg
  }
  const milk = id === '鲜奶'
  const field = milk ? 'milk' : 'sugar'
  const want = milk ? recipe(c.label).milk || 0 : c.label.sugar || 0
  const current = planned(c, field)
  if (current > want) return '已超量'
  if (!want) return milk ? '不加奶' : '无糖'
  if (current === want) return c[field] === want ? '已够' : '已排'
  if (c.nextDose || (c.dose && (milk || c.dose.field !== 'milk')))
    return '等收手'
  if (milk && current) return '奶量异常'
  if (milk && milkRisk(s, c, s.kitchen.milkUntil)) return '取件前会过期'
  const tail = c.dose
  const start = Math.max(
    s.time,
    s.outlets?.[field] || 0,
    tail ? doseEnd(tail) : 0,
  )
  const end = doseEnd({ start, field, from: current, to: want })
  if (c.until <= end || (milk && s.kitchen.milk && s.kitchen.milkUntil <= end))
    return '余期不足'
  const projected = {
    ...c,
    milk: planned(c, 'milk'),
    sugar: planned(c, 'sugar'),
  }
  if (volume(projected) + (milk ? 130 : 10 * (want - current)) > 500)
    return '装不下'
  const result = measure(s, id, c)
  const added = planned(c, field) - current
  if (!added) return result
  return milk
    ? '130 ml'
    : added + ' 泵' + (added + current < want ? '，瓶空缺糖' : '')
}

// Reserve both shots together or leave both outlets untouched. A partial
// bottle is still usable with the separate controls.
export function milkSugarBlock(s, h, batch) {
  const c = s.hands[h]
  if (!s.syrup.reader) return '先装读签头'
  if (!c || c.tool || (!batch && s.hands[1 - h]) || s.offer)
    return '只拿一只签杯'
  if (s.clean.hands[h]) return '先洗手'
  if (
    c.dose ||
    c.nextDose ||
    c.drop ||
    c.atBlender ||
    c.burstPearls ||
    c.blended ||
    warmth(c, s.time)
  )
    return '等收手，热杯和成品不能连打'
  if (!baseTicket(s, c)) return '查杯签'
  if (c.milk || recipe(c.label).milk !== 130) return '这杯不用再量奶'
  if (volume(c) + 130 > 500) return '鲜奶装不下'
  const need =
    batch && (c.label.sugar ?? 0) === (c.sugar || 0)
      ? 0
      : sugarNeed(s, { ...c, milk: 130 })
  if (typeof need !== 'number') return need
  if (s.syrup.left < need + (batch?.sugar ?? 0)) return '糖不够，换瓶或分开打'
  if (batch?.milk && s.kitchen.milk >= 130 && s.kitchen.milk < 260)
    return '奶不够两杯，先单打'
  if (s.kitchen.milk < 130) return '先开新奶'
  const milkEnd = doseEnd({
    field: 'milk',
    from: 0,
    to: 130,
    start: Math.max(s.time, batch?.milkEnd ?? s.outlets?.milk ?? 0),
  })
  const end = !need
    ? milkEnd
    : doseEnd({
        field: 'sugar',
        from: 0,
        to: need,
        start: Math.max(milkEnd, batch?.sugarEnd ?? s.outlets?.sugar ?? 0),
      })
  const until = Math.min(c.until ?? Infinity, s.kitchen.milkUntil)
  if (!(until > end) || milkRisk(s, c, until)) return '余期不足'
  if (batch) {
    batch.milk += 130
    batch.milkEnd = milkEnd
    batch.sugar += need
    if (need) batch.sugarEnd = end
    batch.pumps[h] = need
  }
}

export function pairedDose(s, id, h) {
  if (id === '双杯奶糖') {
    if (s.offer || s.hands.some((c) => !c || c.tool)) return '双手各拿一只签杯'
    // Reserve the shared nozzles in hand order before spending either stock.
    const batch = { milk: 0, sugar: 0, pumps: [] }
    for (const side of [1, 0]) {
      const reason = milkSugarBlock(s, side, batch)
      if (reason) return (side ? '右杯' : '左杯') + reason + ' · 两杯都没打'
    }
    for (const side of [1, 0]) {
      const cup = s.hands[side]
      measure(s, '鲜奶', cup)
      if (batch.pumps[side]) measure(s, '读签头', cup)
    }
    return (
      '各量奶 130 ml · 补糖左 ' +
      batch.pumps[0] +
      ' 泵，右 ' +
      batch.pumps[1] +
      ' 泵'
    )
  }
  if (id === '单杯奶糖') {
    const block = milkSugarBlock(s, h)
    if (block) return block
    const c = s.hands[h]
    const msg = measure(s, '鲜奶', c)
    if (!c.dose) return msg
    return measure(s, '读签头', c)
  }
  if (id !== '接红茶' && !s.syrup.reader) return '空手点读签头安装，再按空格'
  if (s.offer || s.hands.some((c) => !c || c.tool))
    return '双手各拿一杯，单杯请点按'
  // Facing the rear bar, milk is on the left and syrup on the right.
  // Right first leaves that cup at the sugar nozzle while the left takes milk.
  const right = one(s, 1, id)
  const left = one(s, 0, id)
  return '左 ' + left + ' · 右 ' + right
}

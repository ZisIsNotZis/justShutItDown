import { caseBalance } from './case-budget.js'
import { allHands } from './hands.js'
import { exposureLeft } from './milk-lots.js'
import {
  cartonMl,
  cartonVolume,
  milkPrice,
  smallMilkPrice,
  shelfSize,
} from './milk-stock.js'
import { prepDemand, openMilkPlan } from './prep-screen.js'

// A single delivery for displayed reservations. Do not project walk-ins.
// The receiving locker must actually be empty before placing the order.
export function morningMilk(s, windows, cap = milkPrice) {
  if (s.phase !== 'prep' || !s.prepPage || s.dairy.eta !== null) return
  if (!windows) {
    windows = []
    prepDemand(s, windows)
  }
  if (!windows.length) return
  const { shelf, dock } = s.dairy
  const held = [...allHands(s), ...(s.prepper?.hands ?? [])]
  if (held.some((c) => c?.tool === '奶盒')) return
  let { gap } = openMilkPlan(s, windows)
  for (const c of shelf)
    if (c.through >= s.day && exposureLeft(c) > 0) gap -= cartonVolume(c)
  if (gap <= 0) return
  const clear = shelf.some((c) => c.through < s.day)
  const unload = dock.length ? (clear ? '奶架' : '收奶') : null
  if (unload && !clear && shelf.length >= shelfSize) return
  for (const c of dock)
    if (c.through >= s.day && exposureLeft(c) > 0) gap -= cartonVolume(c)
  if (gap <= 0) return { id: unload, gap: 0 }
  const budget = Math.min(cap * 100, caseBalance(s))
  const small = gap <= cartonMl || budget < milkPrice * 100
  if (budget < smallMilkPrice * 100) return { id: unload ?? '缺款', gap }
  return {
    id: unload ?? (small ? '订小奶' : '订奶'),
    price: small ? smallMilkPrice : milkPrice,
    gap,
  }
}

export function morningMilkHint(s) {
  if (s.phase !== 'prep' || !s.prepper || !s.prepPage) return ''
  const w = s.prepper
  if (w.morningMilk) return 'Shift 右键撤回开早代订 · 上限 ¥' + w.morningMilk
  const plan = morningMilk(s)
  if (!plan?.price) return ''
  return (
    '预订缺 ' +
    plan.gap +
    ' ml · Shift 左键派小禾买一趟' +
    (plan.price === milkPrice ? '大盒' : '小盒') +
    ' ¥' +
    plan.price
  )
}

export function assignMorningMilk(s, h) {
  const w = s.prepper
  if (s.hands[h]) return '空手派工'
  if (!w) return '先请小禾'
  if (h === 1) {
    delete w.morningMilk
    return '开早代订已撤，已付款的照收'
  }
  if (!w.active) return '先让小禾复工'
  if (w.morningMilk) return '已经派过，Shift 右键可撤'
  if (!s.prepPage || s.phase !== 'prep') return '开门前装备料屏，按预订派一趟'
  const plan = morningMilk(s)
  if (!plan) return '预订暂不用再订奶，看看配送和手上奶盒'
  if (!plan.price) return plan.id === '缺款' ? '可用奶款不够' : '先腾收奶柜'
  w.morningMilk = plan.price
  w.milkDuty = true
  return '小禾：开门前补一趟，最多 ¥' + plan.price + '。到货我收。'
}

export function morningMilkStamp(s, id) {
  if (id !== '开早订奶') return
  const plan = morningMilk(s)
  return [s.day, s.phase, s.prepper?.morningMilk, plan?.price, plan?.gap].join(
    '/',
  )
}

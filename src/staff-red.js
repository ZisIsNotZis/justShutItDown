import { ticketGap } from './ticket-gap.js'
import { blackStage } from './black-pot-state.js'

// The player still receives stock. A second press only commits the
// outstanding single ticket, with an explicit four-pot spending ceiling.
export function redBatch(s) {
  const o = s.book.queue[0]
  if (!o || o.due <= s.time + 12) return
  const ml = ticketGap(s, [o], 'blackTea', 0)
  if (ml <= 1000) return
  return { id: o.id, left: Math.min(4, Math.ceil(ml / 1000)) }
}

export function updateRedDuty(s) {
  const w = s.prepper
  if (!w?.redOrder) return
  const stage = blackStage(s)
  if (stage === '泡苦' || stage === '过期') delete w.redOrder
  const batch = w.redOrder
  if (!batch?.id || !['剩茶渣', '空壶', '洗壶中'].includes(stage)) return
  const o = s.book.queue.find((o) => o.id === batch.id)
  if (!o || o.due <= s.time + 12 || !ticketGap(s, [o], 'blackTea', 0))
    delete w.redOrder
}

export function requestRed(s, h) {
  const w = s.prepper
  if (s.hands[h]) return '空手点壶盖派工'
  if (!w) return '先请备料员小禾'
  if (h === 1) {
    delete w.redOrder
    return '红壶交还给你，已经投下的茶还在泡'
  }
  if (!w.active) return '先让小禾复工'
  const stage = blackStage(s)
  if (!['空壶', '浸泡中', '提篮'].includes(stage)) return '先用完余茶、洗好壶'
  if (w.redOrder) {
    const plan = w.redOrder.id ? w.redOrder : redBatch(s)
    if (plan) {
      w.redOrder = plan
      return (
        '小禾：只跟 #' + plan.id + '，最多 ' + plan.left + ' 壶。没茶包你来收。'
      )
    }
  }
  w.redOrder = true
  return (
    redAlert(s, w) ||
    (stage === '空壶'
      ? '小禾：我来泡这一壶，用一包两块钱。'
      : '小禾：这壶我来提篮。')
  )
}

export function redAlert(s, w) {
  if (!w.redOrder || !w.active) return
  if (
    w.task === '借过一下！' &&
    ['红茶包', '泡红茶', '洗红壶'].includes(w.target)
  )
    return '红壶前让一下，我够不着！'
  if (blackStage(s) !== '空壶') return
  if (!s.boiler.on || s.boiler.litres < 1) return '小禾等一升热水，看看烧水机'
  if (!s.redStock.count && w.hands[0]?.tool !== '红茶包')
    return '小禾缺红茶包，看看手里和壶顶架子'
}

// Only clean a fully drained pot. Never discard a tail or order stock.
export function redJob(s, w) {
  const packet = w.hands[0]?.tool === '红茶包'
  const stage = blackStage(s)
  const canStart =
    w.active &&
    w.redOrder &&
    stage === '空壶' &&
    s.boiler.on &&
    s.boiler.litres >= 1 &&
    !w.dirty[0]
  if (packet)
    return canStart ? ['投红茶', '泡红茶', 0] : ['退红茶包', '红茶包', 0]
  if (
    !w.active ||
    !w.redOrder ||
    w.hands.some(Boolean) ||
    w.dirty.some(Boolean)
  )
    return
  if (stage === '剩茶渣' && w.redOrder.id && !(s.outlets?.tea > s.time))
    return ['清红壶', '洗红壶', 0]
  if (stage === '提篮') return ['红壶提篮', '泡红茶', 0]
  if (stage === '浸泡中' && s.blackPot.ready - s.time <= 3)
    return ['等红壶', '泡红茶', 0]
  if (canStart && s.redStock.count) return ['取红茶包', '红茶包', 0]
}

// Give the worker time to finish the stroke. If blocked or late, ask for help.
export function redCovered(s) {
  const w = s.prepper
  return (
    w?.active &&
    w.redOrder &&
    w.target === '泡红茶' &&
    w.task !== '借过一下！' &&
    s.blackPot.ready + 4 > s.time
  )
}

export function requestSpout(s, h) {
  if (s.hands[h]) return '空手点壶嘴派工'
  const w = s.staff
  if (!w) return '先请阿满'
  if (h === 1) {
    delete w.redTap
    return '阿满：手上的接完，下一杯你接红茶。'
  }
  if (!w.active) return '先让阿满复工'
  w.redTap = true
  return '阿满：接杯排留好签杯，我来接红茶。' + (w.dairy ? '' : '要我加奶糖就再点奶糖牌。')
}

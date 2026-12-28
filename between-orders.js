import { firstTarget } from './day.js'
import { idleWipe, wipeTargets } from './wipe-targets.js'
import { washLead } from './press.js'
import { mainSocket } from './wash-station.js'
import { localHand } from './rod-wash.js'
import { shiftChallenge } from './live-account.js'

// No predicted arrival time. These suggestions stop as soon as an order
// arrives and use the same tools as closing, without discarding stock.
function tidy(s) {
  const a = s.clean
  const rod = s.hands.findIndex((c) => c?.tool === '捣棒')
  const cloth = s.hands.findIndex((c) => c?.tool === '抹布')
  const key = (h) => (h === 1 ? '右键' : '左键')
  const local = localHand(s)
  if (local >= 0 && !s.open && !s.moving && !s.jug?.running)
    return ['原位洗棒', key(local) + '趁等客按洗棒']
  const washRod =
    a.rod &&
    !a.cycle &&
    !mainSocket(s) &&
    !s.partner?.hands.some((c) => c?.tool === '捣棒')
  if (rod >= 0)
    return washRod
      ? ['清洗站', key(rod) + '送洗捣棒，洗完自动归架']
      : ['捣棒', key(rod) + '先把捣棒挂回去']
  const target = wipeTargets(s).values().next().value
  if (cloth >= 0) {
    const k = key(cloth)
    if (target == null) return ['抹布', k + '把抹布放回去']
    if (a.cloth >= 12) return ['清洗站', k + '换块干净抹布']
    const spot = { 暴锤: '捣瓜台', 切瓜: '砧板', 壶座: '壶座', 茶阀: '阀下积水', 杯签感应: '感应镜头' }
    return [target, k + '按住擦净' + (spot[target] ?? '空杯垫')]
  }
  if (s.hands.some(Boolean) || s.open || s.moving || s.jug?.running) return
  if (washRod) return ['捣棒', '左键取捣棒，趁等客送去洗']
  if (s.prepper?.hands[0]?.tool === '抹布' || (target != null && idleWipe(s)))
    return [null, '小禾负责等客擦台 · 清洗站前留条路']
  if (target != null)
    return ['抹布', '左键拿抹布，趁等客擦台']
}
export function betweenOrders(s, continuous, idleCounter = false) {
  const solo = !s.partner && !continuous
  if (!s.book.accepting) {
    let line = '卖出去了！点绿屏恢复接单，或按 C 收尾'
    if (solo && !s.ledger.legacy && !s.calls.plaque) {
      const a = shiftChallenge(s)
      if (a.failed)
        line =
          a.failed +
          (a.visit ? ' · 回访明天重新算' : ' · 这局明天再赌') +
          '，按 C 收尾或继续做生意'
      else if (a.visit) {
        const v = a.visit
        line =
          '梁叔回访 · ' +
          (v.reason || (v.prior ? '守到打烊就能挂匾' : '守到打烊算第一天')) +
          ' · 按住 B 点 0 对账'
      } else if (a.met)
        line =
          '卖出去了！' +
          ['首赌', '十杯赌约', '三十杯赌约', '百杯赌约'][s.wins] +
          '条件已够，按 C 收尾或点绿屏继续'
      else if (a.shortfall && s.served < firstTarget) {
        const { drink, cups, missing } = a.shortfall
        line = '卖出去了！试算再卖 ' + cups + ' 杯' +
          (drink === 'jasmine' ? '纯茶' : '西瓜茉莉') + '，' +
          missing[0] + ' · 按住 B 查账或点绿屏接单'
      } else if (a.first && s.day === 1 && s.served === 1)
        line =
          a.example?.fruit != null
            ? '卖出去了！瓜还剩 ' +
              a.example.fruit +
              ' 份。按住 B 算算再卖几杯，点绿屏再接单'
            : '卖出去了！按住 B 看试算，点绿屏再接单'
      else if (a.gaps?.length)
        line = '卖出去了！' + a.gaps.join('，') + ' · 点绿屏继续'
    }
    return ['接单开关', line]
  }
  if (
    idleCounter &&
    !s.partner &&
    !s.moving &&
    !s.hands.some(Boolean) &&
    !s.clean.hands.some(Boolean) &&
    s.press?.stage === 'idle' &&
    !s.press.timedWash &&
    s.press.dirtyUntil != null &&
    s.press.dirtyUntil <= s.time + washLead
  )
    return ['洗锤头', '左键趁等客洗锤头，来单再做杯']
  if (solo && s.day <= 2) {
    const step = tidy(s)
    if (step) return step
    return [
      null,
      '接单中，等客上门 · Tab 看订单，' +
        (s.history.length ? '按住 B 点 0 查当班' : 'B 查当班'),
    ]
  }
  return [null, 'Tab 看订单和赌约，R 查配方，B 翻账单']
}

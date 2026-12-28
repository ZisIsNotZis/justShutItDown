import { clock } from './day.js'
import { handsAtPause } from './stance.js'
import { shiftOrders } from './shift-orders.js'

// Use the receiving seat's world. A takeover switches bodies and the
// incoming snapshot already expresses hands in the new perspective.
export function shiftDesk(s, seat, peer) {
  const record = s.ledger.lastRelief
  const hands = handsAtPause(s, seat) || '双手空着'
  const dirty = s.clean.hands.flatMap((d, h) =>
    d ? [h ? '右手' : '左手'] : [],
  )
  const running = peer === '上工' && s.phase !== 'closed'
  const progress = [
    '第 ' + s.day + ' 天 ' + clock(s.time),
    running ? '店里还在走表' : '已停表',
    '已交 ' + s.served + ' 杯',
    s.phase === 'closed'
      ? '已打烊'
      : s.phase === 'prep'
        ? '开早中'
        : s.book.accepting
          ? '接单中'
          : '停接新单',
  ].join(' · ')
  const receipt = record
    ? '最近接班 ' +
      clock(record.at) +
      ' · ' +
      (record.seat === seat ? '你' : '搭档') +
      '接手时，' +
      record.work
    : ''
  return [
    progress,
    shiftOrders(s),
    '现在 · ' + hands + (dirty.length ? ' · ' + dirty.join('、') + '待洗' : ''),
    receipt,
  ]
    .filter(Boolean)
    .join('\n')
}

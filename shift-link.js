// The world may keep changing while only the outbound path is stalled.
// Sample the normal 50 ms position stream, without sending extra packets.
// Acknowledgement means the host saw this pose, not that an action succeeded.
const actions = new Map([
  ['订三箱', '订三箱瓜'],
  ['订瓜', '订瓜'],
  ['订小瓜', '订小瓜'],
  ['收柠檬', '后门柠檬筐'],
  ['柠檬架', '柠檬架'],
  ['洗瓜', '洗瓜池'],
  ['收货', '后门收货'],
  ['取瓜', '前瓜筐'],
  ['存瓜', '存瓜架'],
  ['收奶', '收奶柜'],
  ['订奶', '订奶'],
  ['订小奶', '订小盒奶'],
  ['奶架', '奶架'],
  ['订干珠', '订干珠'],
  ['收干珠', '收干珠'],
  ['收茶', '收茶'],
  ['订茶', '订茶'],
  ['小茶包', '量干茶'],
  ['茶包', '茶包架'],
  ['泡茶', '泡茶'],
  ['收杯', '收杯'],
  ['收袋', '收袋'],
  ['订杯', '订杯'],
  ['订袋', '订袋'],
  ['取杯', '杯架'],
  ['标签机', '标签机'],
  ['甲位', '甲位'],
  ['乙位', '乙位'],
  ['窗口', '当面递茶'],
  ['出餐口', '出餐口'],
  ['茶阀', '茶阀'],
  ['大口阀', '大口阀'],
  ['烧水机', '烧水机'],
  ['珍珠锅', '珍珠锅'],
  ['接单开关', '接单开关'],
  ['打烊', '打烊'],
])
export function shiftLink() {
  const waiting = []
  let slowUntil = 0
  return {
    reset() {
      waiting.length = 0
      slowUntil = 0
    },
    sent(sequence, now, id, h) {
      const target = actions.get(id)
      if (id != null && !target) return
      waiting.push({ sequence, now, target, h, id })
    },
    pending(now, id) {
      const item = waiting.find(
        (w) =>
          w.target && (id === undefined || id === w.id) && now - w.now >= 450,
      )
      if (!item) return ''
      const hand = item.h === 1 ? '右手' : item.h === 0 ? '左手' : ''
      return hand + item.target + '还没回音'
    },
    received(sequence) {
      while (waiting.length && waiting[0].sequence <= sequence) waiting.shift()
    },
    status(now) {
      const age = waiting.length ? now - waiting[0].now : 0
      if (age >= 3000) return 'lost'
      if (age >= 450) slowUntil = now + 800
      return now < slowUntil ? 'slow' : ''
    },
  }
}

import { fresh, act, tick, restore } from '../src/shop.js'
import { guide } from '../src/guide.js'
import { closingGuide } from '../src/closing-guide.js'
import assert from 'node:assert/strict'

export function serveRed(s, n) {
  const before = s.served
  let msg
  for (let i = 0; i < 650 && s.served < before + n; i++) {
    let [id, line] = guide(s)
    if (id == null && /摇匀|摇出泡沫/.test(line)) id = '摇匀'
    if (id != null) msg = act(s, id, line.includes('右键') ? 1 : 0)
    tick(s, id == null ? 1 : 0.35)
  }
  assert.equal(
    s.served,
    before + n,
    JSON.stringify([s.day, msg, guide(s), s.book.people, s.book.queue]),
  )
}
export function regular({ double = false } = {}) {
  let s = fresh()
  s.book.locals = double ? 6 : 3
  act(s, '下架melon', 0)
  for (const drink of ['blackMilk', 'blackPearl']) act(s, '上架' + drink, 0)
  act(s, '装备料屏', 0)
  for (const qty of [1, 1, 2, 4]) {
    act(s, '接单开关', 0)
    if (qty < 4 && !double) tick(s, 27)
    else if (qty < 4) {
      for (let i = 0; i < 120 && !s.book.queue.length; i++) tick(s, 1)
    }
    if (double) assert.equal(s.book.queue[0]?.extraPearls, true)
    act(s, '接单开关', 0)
    assert.equal(s.book.queue[0]?.qty, qty, JSON.stringify(s.book))
    serveRed(s, qty)
    if (qty < 4) s = tomorrow(s)
  }
  return s
}
export function tomorrow(s) {
  for (let i = 0; i < 270 && s.phase !== 'closed'; i++) {
    const [id, text] = closingGuide(s)
    if (id != null) act(s, id, +text.includes('右键'))
    tick(s, 0.35)
  }
  assert.equal(s.phase, 'closed', JSON.stringify(closingGuide(s)))
  act(s, '次日', 0)
  return restore(JSON.parse(JSON.stringify(s)))
}

// Day six retains the previous shift's washed tip and the unopened big carton.
export function sixthMorning() {
  let s = tomorrow(regular())
  act(s, '看备料', 1)
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  serveRed(s, 9)
  return tomorrow(s)
}

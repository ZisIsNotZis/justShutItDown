import assert from 'node:assert/strict'
import { act, fresh, restore, tick } from '../../src/shop.js'
import { recipe } from '../../src/drinks.js'
import { guide } from '../../src/guide.js'
import { latteMorning } from './simulate-regular.mjs'
import { resetStations } from '../../src/simulate-prep.js'

// Select the rider's visit in the unseeded traffic fixture. Orders, stickers,
// ingredients, handoffs, reviews and the next day's headcount come from play.
export function pharmacyShift(s, hot = 'warm') {
  s.book.locals = 10
  act(s, '下架melon', 0)
  if (hot) act(s, '上架' + hot, 0)
  latteMorning(s)
  act(s, '接单开关', 0)
  tick(s, 27)
  act(s, '接单开关', 0)
  const order = s.book.queue[0]
  assert.equal(order?.guest, '街口药房')
  return order
}
export function followRider(s, stop = '') {
  let line
  for (let i = 0; i < 320 && s.book.queue.length; i++) {
    const [id, text] = guide(s)
    line = text
    if (id === stop) return
    if (s.open) {
      act(s, '茶阀', 0)
      continue
    }
    if (
      (id == null && !text.includes('摇')) ||
      /等骑手|等纸签|等绿灯|盯住/.test(text)
    ) {
      tick(s, 0.35)
      continue
    }
    act(s, id ?? '摇匀', /右键|按住 E/.test(text) ? 1 : 0)
    tick(s, s.open ? recipe(s.slots[1].label).tea / 80 : 0.3)
  }
  assert.equal(s.book.queue.length, 0, line)
}
export function pharmacyWeek(hot = 'warm', stop = '') {
  let s = fresh()
  for (const qty of [2, 3, 4]) {
    const order = pharmacyShift(s, hot)
    assert.equal(order.qty, qty)
    followRider(s, qty === 4 ? stop : '')
    if (qty === 4) return s
    assert.equal(s.served, qty)
    resetStations(s)
    const close = act(s, '打烊', 0)
    assert.equal(s.phase, 'closed', close)
    act(s, '次日', 0)
    s = restore(structuredClone(s))
  }
}

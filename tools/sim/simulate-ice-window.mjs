import { earnBooking } from './simulate-regular.mjs'
import { act, tick } from '../../src/shop.js'
export function fourBookings() {
  const s = earnBooking()
  const p = s.book.people
  for (const guest of ['小区保安', '一中小周', '楼上会计'])
    p[guest] = { ...p.跑团老秦 }
  return s
}
export function latePickup() {
  const s = fourBookings()
  for (const id of [
    '接单开关',
    '接单开关',
    '制冰机',
    '加冰',
    '请店员',
    '店员装袋',
  ])
    act(s, id, 0)
  tick(s, 4)
  const order = s.book.queue.find((o) => o.guest === '跑团老秦')
  const labels = s.printer.roll.filter((l) => l.id === order.id)
  s.printer.roll = s.printer.roll.filter((l) => l.id !== order.id)
  labels.forEach((label, i) => {
    s.slots[8 + i] = { label, tea: 220, milk: 130, sugar: 1, until: 210 }
  })
  return s
}

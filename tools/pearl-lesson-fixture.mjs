import { pair } from './mixed-sugar.mjs'
import { pearlCounter } from './pearl-velvet.mjs'
import { act, tick } from '../src/shop.js'
// Two matched tickets from a mixed office order. The right cup is the
// example, the left one waits for a handoff with tea but no pearls.
export function examples(double = false) {
  const s = pair()
  s.money = 80
  s.kitchen.pot = { stage: 'ready', end: 26, left: 6 }
  for (const [i, c] of s.hands.entries()) {
    const line = { drink: 'boba', sugar: i + 1, ice: !i, extraPearls: double }
    s.book.queue[1].items[i + 2] = line
    Object.assign(c.label, line)
    c.tea = double ? 180 : 220
    c.until = 160
  }
  act(s, 9, 0)
  act(s, '请店员', 0)
  act(s, '鲜奶', 0)
  act(s, '店员奶糖', 0)
  return s
}

// Transfer a lesson from a correctly prepared iced milk tea to hot jasmine.
export function warmStudent() {
  const lesson = examples(true)
  for (const id of ['珍珠锅', '珍珠锅', '店员奶糖']) act(lesson, id, 1)
  const s = pearlCounter(null, 'hotPearl')
  s.money = 100
  s.ledger.opening += 5500
  s.pearlLessons = structuredClone(lesson.pearlLessons)
  const use = (id) => act(s, id, 0)
  for (const id of [
    '双热垫',
    '请店员',
    '阀旁接杯',
    '店员珍珠',
    '取杯',
    '标签机',
    1,
    '茶阀',
  ])
    use(id)
  tick(s, 4)
  use('茶阀')
  use(1)
  return s
}

import { pair } from './mixed-sugar.mjs'
import { act } from '../src/shop.js'
export function twoSlush() {
  const s = pair(false)
  s.money = 80
  for (const [i, c] of s.hands.entries()) {
    const line = { drink: 'slush', ice: true, sugar: 1 }
    Object.assign(c.label, line)
    s.book.queue[1].items[i + 2] = line
    Object.assign(c, { tea: 150, fruit: true, sugar: 1, until: 160 })
  }
  return s
}
export function installed() {
  const s = twoSlush()
  act(s, 8, 0)
  act(s, '装双口', 0)
  act(s, 8, 0)
  return s
}

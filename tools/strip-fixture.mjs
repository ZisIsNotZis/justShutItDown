import { act, fresh, tick } from '../src/shop.js'

export function stagedStrip(h = 0) {
  const s = fresh()
  s.book.visits = 3
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  tick(s, 1)
  act(s, '五连杯', h)
  act(s, '标签机', 1 - h)
  return s
}

export function stagedBasin(h = 0) {
  const s = stagedStrip(h)
  for (let i = 3; i <= 7; i++) act(s, i, h)
  s.hands[h] = { tool: '瓜盆', count: 3, dates: [90, 110, 150] }
  const lines = s.hands[1 - h].strip
  lines[1].drink = lines[4].drink = 'jasmine'
  s.book.queue[0].items = lines.map(({ drink, ice, sugar }) => ({
    drink,
    ice,
    sugar,
  }))
  return s
}

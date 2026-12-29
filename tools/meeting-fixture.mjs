import { earned, open, next, serve } from './sim/simulate-office.mjs'
import { act, tick, restore } from '../src/shop.js'
export function department() {
  const s = earned(1)
  open(s)
  act(s, '加杯2', 0)
  tick(s, 0.2)
  serve(s)
  s.hands[0] = { tea: 300, fruit: true, hits: 4, lid: true }
  act(s, '标签机', 0)
  act(s, '窗口', 0)
  next(s)
  open(s)
  serve(s)
  next(s)
  return restore(JSON.parse(JSON.stringify(s)))
}

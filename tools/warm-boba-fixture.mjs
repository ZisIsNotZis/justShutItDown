import { fresh, act, tick } from '../src/shop.js'
import { finishPearls } from '../src/simulate-prep.js'

export function beforeOpening(double = true) {
  const s = fresh()
  const use = (id) => act(s, id, 0)
  s.book.locals = double ? 6 : 4
  use('下架melon')
  use('烧水机')
  tick(s, 8)
  use('珍珠锅')
  for (let i = 0; i < 3; i++) {
    tick(s, 0.25)
    use('珍珠锅')
  }
  tick(s, 9)
  use('小茶包')
  use('泡茶')
  tick(s, 9)
  use('泡茶')
  finishPearls(s)
  return s
}

import { room } from '../src/coop.js'
import { act, tick } from '../src/shop.js'
import { enqueue, clipId } from '../src/labels.js'

// Start with the real window order, then inject alternating recipes to
// exercise the same nonconsecutive print clip in both clients.
export function rowRelay(linked = false) {
  const s = room()
  s.positions[0].yaw = -Math.PI / 2
  s.positions[1].yaw = Math.PI / 2
  if (linked) {
    s.money = 300
    for (const id of [
      '动线屏',
      '当班手环',
      '急单先印',
      '大口阀',
      '定量壶嘴',
      '读签秤',
    ])
      act(s, id, 0)
  }
  s.book.visits = 3
  s.cupStock = 3
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  const o = s.book.queue[0]
  o.qty = o.left = 100
  o.due = 900
  o.items = Array.from({ length: o.qty }, (_, i) => ({
    drink: i % 2 ? 'latte' : 'melon',
    sugar: i % 2,
    ice: true,
  }))
  s.printer.roll = []
  s.printer.until = 0
  enqueue(s, o)
  tick(s, 17)
  act(s, clipId(s.printer.roll[0]), 0)
  act(s, '五连杯', 1)
  return s
}

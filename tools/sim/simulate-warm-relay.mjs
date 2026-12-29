import { aisleWalk } from './simulate-aisle.mjs'

import { warmDozen, warmHistory, openDozen } from './simulate-warm.mjs'
import { examples } from '../pearl-lesson-fixture.mjs'
import { act, tick } from '../../src/shop.js'
import { guide } from '../../src/guide.js'
export function warmRelay(
  boba,
  duty,
  pace = 0.3,
  observe,
  red = false,
  alternate = false,
) {
  const walk = aisleWalk()
  const s = red
    ? openDozen(warmHistory('warmBlackPearl', false), true)
    : warmDozen(true, boba)
  const start = s.time
  // Same capital and previous lessons in both runs. Only the duty changes.
  s.money += 250
  s.ledger.opening += 25000
  s.pearlLessons = {}
  for (let d of [false, true]) {
    const l = examples(d)
    for (let i = 0; i <= +d; i++) act(l, '珍珠锅', 1)
    act(l, '店员奶糖', 1)
    Object.assign(s.pearlLessons, l.pearlLessons)
  }
  for (let id of [
    '双热垫',
    '定量阀',
    '请店员',
    '阀旁接杯',
    '店员奶糖',
    '店员装袋',
    ...(!duty ? [] : ['店员珍珠']),
  ])
    act(s, id, 0)
  let actions = 0,
    parallel = 0
  for (let i = 0; i < 3000 && s.book.queue.length; i++) {
    const [id, line] = guide(
      s,
      undefined,
      undefined,
      true,
      true,
      false,
      true,
      alternate,
    )
    observe?.(s, id, line)
    const wait =
      (id == null && !line.includes('摇')) ||
      /等阿满交完|等珍珠沥干|定量阀会自停|等绿灯|等三格|盯住|浸泡中|冲洗中|等备茶|等滤篮|等纸签|等满壶自停|等珍珠焖好/.test(
        line,
      )
    if (id != null && !wait && walk.approach(s, id)) continue
    if (!wait) {
      const h = /右键|按住 E/.test(line) ? 1 : 0
      const tagging = s.staff.warmPrep && id === '标签机' && !s.hands[h]?.label
      act(s, id ?? '摇匀', h)
      if (tagging && s.hands[h]?.label) parallel++
      actions++
    }
    tick(s, wait ? 0.12 : pace, walk.pose)
  }
  return {
    served: s.served,
    metres: walk.metres(),
    seconds: +(s.time - start).toFixed(1),
    actions,
    parallel,
    loads: s.ledger.staffWarmLoads ?? 0,
    scoops: s.ledger.staffPearls ?? 0,
  }
}

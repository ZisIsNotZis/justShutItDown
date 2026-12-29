import { regular, tomorrow } from '../red-regular.mjs'
import { operator } from './simulate-operator.mjs'
import { act } from '../../src/shop.js'
import { guide } from '../../src/guide.js'
import { recipe } from '../../src/drinks.js'
import { blackStage } from '../../src/black-tea.js'
import { pathToFileURL } from 'node:url'

export function tailRoute(
  morning,
  strategy,
  reach,
  { continuous = false, observe, delay = 0, measure = false } = {},
) {
  const s = structuredClone(morning)
  if (strategy === '按款') act(s, '看备料', 1)
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  const { use, wait, stats, until } = operator(
    s,
    1.54,
    undefined,
    reach,
    true,
    true,
  )
  const start = s.time
  const waits = {}
  const pause = (line) => {
    const key = line.replace(/\d+/g, '…')
    waits[key] = (waits[key] ?? 0) + 1
    wait(0.2)
  }
  let shakes = 0
  const take = (id, h) => {
    if (delay) wait(delay)
    const msg = use(id, h)
    observe?.(s, id)
    until(() => !s.hands[h]?.dose, 4)
    return msg
  }
  let last
  while (s.book.queue.length && s.time - start < 300) {
    const [id, line] = guide(s, undefined, undefined, continuous)
    const h = +line.includes('右键')
    if (id === '珍珠锅' && /^等/.test(line)) pause(line)
    else if (
      strategy === '留尾' &&
      id === '洗红壶' &&
      blackStage(s) === '可接茶' &&
      !s.hands[h]
    ) {
      take('取杯', h)
      take('标签机', h)
      const cup = s.hands[h]
      if (!cup?.label || !recipe(cup.label).black)
        throw Error(JSON.stringify(s.hands))
      last = take('接红尾茶', h)
      if (!cup.tea) throw Error(last)
    } else if (id == null && line.includes('摇匀')) {
      last = act(s, '摇匀', +line.includes(' E '))
      shakes++
      wait(0.35)
    } else if (id == null) pause(line)
    else {
      last = take(id, h)
      if (id === '珍珠锅' && line.includes('按住')) wait(0.21)
    }
  }
  return {
    strategy,
    reach,
    ...(measure
      ? {
          delay,
          continuous,
          milkCents: -(s.ledger.flows.鲜奶进货 ?? 0),
          waits: Object.fromEntries(
            Object.entries(waits).map(([k, v]) => [k, v / 5]),
          ),
        }
      : {}),
    served: s.served,
    seconds: +(s.time - start).toFixed(2),
    metres: +stats().walked.toFixed(2),
    actions: stats().actions + shakes,
    pots: s.ledger.blackBrews,
    tail: s.ledger.redTailMl || 0,
    sold: s.ledger.flows.售茶,
    discardedAndLeft: (s.ledger.blackWaste || 0) + (s.blackPot.ml || 0),
    ...(s.served !== 9 && {
      last,
      review: s.book.reviews[0],
      hands: s.hands.map((c) => c?.label?.n || c?.tool),
    }),
  }
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const morning = tomorrow(regular({ double: process.argv.includes('--double') }))
  const measure = process.argv.includes('--compare')
  for (const delay of measure ? [0, 0.2, 0.4] : [0])
    for (const continuous of measure ? [false, true] : [false])
      for (const reach of [0, 0.2, 0.35])
        for (const mode of ['接龙', '留尾', '按款'])
          console.log(
            JSON.stringify(
              tailRoute(morning, mode, reach, { continuous, delay, measure }),
            ),
          )
}

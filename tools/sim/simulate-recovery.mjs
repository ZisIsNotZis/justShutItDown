import { fresh, act, tick } from '../../src/shop.js'
import { guide } from '../../src/guide.js'
import { resetStations } from '../../src/simulate-prep.js'
import { pathToFileURL } from 'node:url'
export function setup(seed, stock) {
  const s = fresh()
  s.money = s.ledger.opening = s.dry.count = s.dry.consigned = 0
  if (stock !== '寄售奶') s.dairy.shelf = []
  if (stock === '四架空') {
    s.supply.stock = s.supply.consigned = 0
    s.supply.stockLots = []
    s.leaves.packets = 0
  }
  s.book.locals = 4
  s.book.seed = seed
  act(s, '下架melon', 0)
  return s
}
export function run(seed, stock, orders = 3) {
  const s = setup(seed, stock)
  const trail = []
  let rodWashes = 0
  let reason = ''
  for (let i = 0; i < orders; i++) {
    act(s, '接单开关', 0)
    while (!s.book.queue.length && s.time < 600) tick(s, 0.2)
    const o = s.book.queue[0]
    if (!o) {
      reason = '无单'
      break
    }
    const expected = s.served + o.qty
    trail.push(o.drink)
    let last = ''
    while (s.book.queue.length && s.time < o.due) {
      const [id, line] = guide(s)
      if (
        /等绿灯|等三格|盯住|浸泡中|冲洗中|等瓜勺|等珍珠|等干珠|等骑手|等纸签|等洗棒|等瓜到|等茶盒|等鲜奶/.test(
          line,
        )
      ) {
        tick(s, 0.12)
        continue
      }
      if (line.includes('沿冰缓倒')) {
        act(s, '分茶' + id, line.includes('按住 E') ? 1 : 0, 0.1)
        tick(s, 0.1)
        continue
      }
      const result = act(s, id ?? '摇匀', /右键|按住 E/.test(line) ? 1 : 0)
      if (id === '清洗站' && result.includes('洗棒消毒')) rodWashes++
      last = line + '→' + result
      tick(s, 0.3)
    }
    if (s.served !== expected) {
      reason = last
      break
    }
  }
  if (!reason) {
    act(s, '清锅', 0)
    resetStations(s)
    const msg = act(s, '打烊', 0)
    if (s.phase !== 'closed') reason = msg
  }
  return {
    seed,
    trail,
    rodWashes,
    reason,
    net: s.history[0]?.net,
    served: s.served,
    missed: s.ledger.missed,
    errors: s.ledger.errors,
    peak: s.ledger.credit?.peak ?? 0,
  }
}

export function compare(stock, orders, size = 128) {
  const rows = Array.from({ length: size }, (_, i) => run(i, stock, orders))
  const done = rows.filter((r) => !r.reason)
  const net = done.map((r) => r.net)
  return {
    stock,
    orders,
    done: done.length,
    positive: net.filter((n) => n > 0).length,
    min: Math.min(...net),
    max: Math.max(...net),
    peak: Math.max(...rows.map((r) => r.peak)),
    missed: rows.reduce((n, r) => n + r.missed, 0),
    errors: rows.reduce((n, r) => n + r.errors, 0),
    failures: rows.filter((r) => r.reason),
  }
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  for (const stock of ['寄售奶', '空奶柜', '四架空']) {
    for (const n of [3, 4, 5, 6]) console.log(JSON.stringify(compare(stock, n)))
  }
}

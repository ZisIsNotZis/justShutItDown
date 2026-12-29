import { fresh, act, tick } from '../../src/shop.js'
import { guide } from '../../src/guide.js'
import { closingGuide } from '../../src/closing-guide.js'
import { cutoff } from '../../src/day.js'
import { prepareFive, heatWater } from '../../src/simulate-prep.js'
import { pathToFileURL } from 'node:url'
export function continuous(
  seed,
  litres,
  off,
  observe,
  earlyFruit = true,
  setup,
  earlyMilk = earlyFruit,
) {
  const s = fresh()
  s.money = 100
  s.ledger.opening = 10000

  s.book.seed = seed
  s.book.visits = 3
  setup?.(s)
  const use = (id, h = 0) => act(s, id, h)
  heatWater(s, 3)
  for (let i = 0; i < litres; i++) use('小茶包')
  use('泡茶')
  if (off) use('烧水机')
  prepareFive(s)
  tick(s, s.brew)
  use('泡茶')
  use('接单开关')
  const trace = []
  let fruitWait = 0,
    orders = 0,
    wait = 0,
    prev,
    repeats = 0
  for (let i = 0; i < 20000 && s.phase !== 'closed'; i++) {
    const closing = s.time >= cutoff && !s.book.queue.length
    if (!closing && !s.book.queue.length) {
      tick(s, Math.max(0.1, Math.min(cutoff, s.book.next) - s.time))
      continue
    }
    const [id, line] = closing
      ? closingGuide(s)
      : guide(s, undefined, undefined, true, earlyFruit, false, earlyMilk)
    observe?.(s, id, line)
    if (line.includes('等瓜到')) fruitWait++
    if (id === '订瓜' || id === '订三箱') orders += id === '订瓜' ? 1 : 3
    if (/等绿灯，.*热水|等绿灯，.*升|等三格/.test(line)) wait += 0.1
    if (id === '接单开关' || (id == null && !/按住? [QE]|^等/.test(line)))
      throw Error(JSON.stringify({ seed, line, trace }))
    if (
      /等绿灯|等三格|盯住|浸泡中|冲洗中|等瓜勺|正在冲洗|等珍珠|等干珠|等骑手|等预订|等团单核单|等纸签|等洗棒|等瓜到|等茶盒|等鲜奶/.test(
        line,
      ) ||
      (!id && id !== 0 && !/按住? [QE]/.test(line))
    ) {
      tick(s, 0.1)
      continue
    }
    const h = /右键|按住? E/.test(line) ? 1 : 0
    const pour = line.includes('沿冰缓倒')
    const result = use(
      line.includes('对准左机座按空格')
        ? line.includes('一起取回')
          ? '双取11'
          : '双放11'
        : pour
          ? '分茶' + id
          : (id ?? (/^按 [QE] (取出|装入)第/.test(line) ? '袋内取放' : '摇匀')),
      h,
    )
    if (line.includes('按住 Q 和 E')) use('摇匀', 1)
    const key = line + result
    repeats = prev === key ? repeats + 1 : 0
    prev = key
    trace.push([s.time.toFixed(1), id, line, result])
    if (trace.length > 8) trace.shift()
    if (repeats > 8) break
    tick(s, pour ? 0.1 : 0.3)
  }
  if (s.phase !== 'closed')
    throw Error(JSON.stringify({ seed, litres, off, trace }))
  const d = s.history[0]
  return {
    seed,
    litres,
    off,
    fruitWait: fruitWait / 10,
    orders,
    wasteFruit: d.wasteFruit,
    cups: d.cups,
    net: d.net,
    waste: d.wasteTea,
    wait: +wait.toFixed(1),
    missed: d.missed,
    errors: d.errors,
  }
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  for (const litres of [2, 3])
    for (const off of [true, false]) {
      const rows = Array.from({ length: 32 }, (_, seed) =>
        continuous(seed, litres, off),
      )
      const total = (k) => +rows.reduce((n, r) => n + r[k], 0).toFixed(1)
      console.log({
        litres,
        off,
        cups: total('cups'),
        netCents: total('net'),
        wasteMl: total('waste'),
        heatWait: total('wait'),
        missed: total('missed'),
        errors: total('errors'),
      })
    }
}

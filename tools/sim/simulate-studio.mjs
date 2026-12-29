import { operator, approachPoint } from './simulate-operator.mjs'
import { fresh, act, tick } from '../../src/shop.js'
import { guide } from '../../src/guide.js'
import { serveRed, tomorrow } from '../red-regular.mjs'

export function studioMorning() {
  let s = fresh()
  s.book.locals = 2
  for (const id of ['下架melon', '上架blackLemon', '上架hotBlackLemon'])
    act(s, id, 0)
  for (const n of [1, 1, 2]) {
    act(s, '接单开关', 0)
    tick(s, 27)
    act(s, '接单开关', 0)
    serveRed(s, n)
    s = tomorrow(s)
  }
  return s
}
export function studio(
  s,
  reach = 0.35,
  delay = 0.2,
  observe = () => {},
  serial = false,
  delegate = false,
) {
  const op = operator(s, 1.54, undefined, reach, true, true)
  op.seq('接单开关', '接单开关')
  if (delegate) {
    op.seq('店员红壶', '店员红壶')
  }
  const target = s.book.queue[0]?.id
  const log = []
  for (let i = 0; i < 900 && s.book.queue.some(o => o.id === target); i++) {
    observe(s)
    let [id, line, , number] = guide(s, undefined, undefined, true)
    if (line.includes('不用点，给小禾让出红壶') || line.includes('等阿满交完')) {
      op.move(...approachPoint(s, id, 1.54, true))
      op.wait(0.2)
      continue
    }
    if (serial && id === '取杯' && s.slots[1]?.black) {
      op.wait(0.2)
      continue
    }
    if (number && line.includes(' 抽 ')) {
      const bag = s.bays[id]
      const index = bag.cups.findIndex((c) => c.label.n === number)
      id = '抽' + id + (bag.pockets?.[index] ?? index)
    }
    if (id === '封杯' && line.includes('揭盖')) id = '揭盖'
    const h = +/右键|按住? E/.test(line)
    if (
      (id == null && !/按住? [QE]/.test(line)) ||
      /等纸签|浸泡中|等绿灯|等三格|盯住|等奶糖出料/.test(line)
    ) {
      op.wait(0.2)
      continue
    }
    let result
    try {
      result =
        id == null
          ? act(s, /^按 [QE] (取出|装入)第/.test(line) ? '袋内取放' : '摇匀', h)
          : op.use(id, h)
    } catch (e) {
      throw Error(JSON.stringify([id, line, e.message, log.slice(-2)]))
    }
    log.push([s.time.toFixed(1), id, line, result])
    op.wait(delay)
  }
  return { time: s.time, served: s.served, ...op.stats(), log }
}

export function recordingMorning() {
  const prior = studioMorning()
  studio(prior)
  return tomorrow(prior)
}

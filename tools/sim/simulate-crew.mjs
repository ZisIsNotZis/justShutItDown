import { trackPlaces, placeKey } from '../../src/occupancy.js'
import { firstShift, prompt, stationIntents } from './simulate-pair-opening.mjs'
import { act, tick } from '../../src/shop.js'
import { asSeat, room, command } from '../../src/coop.js'
import { tapRate } from '../../src/brew.js'
import { teaTarget } from '../../src/drinks.js'
import assert from 'node:assert/strict'

export function walkIns() {
  const { s } = firstShift()
  act(s, '接单开关', 0)
  for (let i = 0; i < 120 && s.book.queue.length < 3; i++) tick(s, 1)
  act(s, '接单开关', 0)
  assert.deepEqual(
    s.book.queue.map((o) => [o.id, o.drink, o.ice]),
    [
      [2, 'melon', true],
      [3, 'melon', false],
      [4, 'jasmine', true],
    ],
  )
  return s
}

// Every seat sees the same snapshot before either acts. While pouring,
// let the second operator watch the line, with perfect valve timing.
export function rush({
  startState,
  throughClose = false,
  cleanup = false,
  early = true,
  walk,
  pace = [1, 1],
  reverse = false,
  restore = false,
  solo = false,
  observe,
  afterCommand,
  linked = false,
} = {}) {
  let s = startState ?? walkIns()
  const start = s.time,
    ready = [0, 0],
    log = []
  const places = linked && trackPlaces()
  let reloaded = false
  for (let i = 0; i < 65000; i++) {
    if (!s.book.queue.length) {
      if (!throughClose || !s.book.accepting) break
      tick(s, 0.05, undefined, true)
      continue
    }
    const hints = [0, 1].map((a) => prompt(s, a, !solo, true, cleanup, early))
    observe?.(s, hints)
    const intents = stationIntents(s, hints)
    const until =
      s.open && s.slots[1]
        ? (teaTarget(s.slots[1]) - s.slots[1].tea) / tapRate(s)
        : Infinity
    const dt = Math.min(walk ? 0.05 : 0.25, until > 1e-6 ? until : Infinity)
    const watching = s.open
    let revisions
    for (const a of reverse ? [1, 0] : [0, 1]) {
      if (solo && a === 1) continue
      const [target, t] = hints[a]
      const shake =
        target == null && t.match(/^按住 ([QE]) (?:摇匀茶奶|摇出泡沫|摇出厚泡|和 E，两手同时摇匀)/)
      const spoon = target == null && t.match(/^按 ([ZX]) 把珍珠/)
      const pour = /^按住 [QEXZ] (?:沿冰缓倒|补第|给签杯补奶|给另一手分奶|续倒同份奶|分奶)/.test(t)
      const id = pour ? target ?? '手中' : spoon ? '手中落珠' : shake ? '摇匀' : target
      if (walk && t.startsWith('等搭档搬箱')) {
        walk.approach(s, a, id, dt)
        continue
      }
      if (id == null || /^(等|浸泡中|滤篮正在)/.test(t)) continue
      const valve = id === "茶阀" && (linked ? watching : s.open)
      if (valve && s.slots[1] && s.slots[1].tea < teaTarget(s.slots[1]) - 1e-6)
        continue
      if (!valve && s.time + 1e-7 < ready[a]) continue
      if (walk && target != null && !walk.approach(s, a, id, dt)) continue
      const h = spoon ? +(spoon[1] === 'X') : +/右键|按住 [EX]/.test(t)
      const action = pour
        ? '分茶' + id
        : id === '封杯' && t.includes('揭盖')
          ? '揭盖'
          : id
      const data = { id: action, h, ...intents[a], contact: pour ? dt : undefined }
      const run = () => walk
        ? command(s, a, data)
        : asSeat(s, a, () => act(s, action, h))
      // Capture before either seat acts. No snapshot is needed while walking.
      if (places) {
        revisions ??= places.snapshot(s)
        data.revision = revisions[placeKey(data.id, h)]
      }
      const message = places ? places.apply(s, data, a, run) : run()
      afterCommand?.(s, a)
      log.push([+(s.time - start).toFixed(3), a, id, message])
      ready[a] = s.time + (pour ? dt : pace[a])
    }
    if (
      restore &&
      !reloaded &&
      s.open &&
      (typeof restore === 'function' ? restore(s) : s.hands[0]?.label?.id === 3)
    ) {
      s = room(JSON.parse(JSON.stringify(s)))
      reloaded = true
    }
    if (!s.book.queue.length && !throughClose) break
    const remaining =
      s.open && s.slots[1]
        ? (teaTarget(s.slots[1]) - s.slots[1].tea) / tapRate(s)
        : Infinity
    tick(s, remaining > 1e-6 ? Math.min(dt, remaining) : dt, undefined, true)
  }
  return { s, log, reloaded, seconds: +(s.time - start).toFixed(3) }
}
if (import.meta.main) {
  for (const pace of [
    [1, 1],
    [0.5, 1],
    [1, 0.5],
    [1, 2],
    [2, 1],
    [1, 3],
    [3, 1],
  ]) {
    for (const reverse of [true, false]) {
      const { s, log, reloaded, seconds } = rush({
        pace,
        reverse,
        restore: true,
      })
      console.log(
        pace,
        reverse,
        seconds,
        s.served,
        s.ledger.errors,
        s.ledger.spilled,
        reloaded,
        log.length,
        log.filter((x) => x[2] === '取杯').length,
      )
      if (s.served !== 4) console.log(log.slice(-3))
    }
  }
}

export function supplyQueue() {
  const s = walkIns()
  for (const o of [...s.book.queue, ...s.printer.roll])
    Object.assign(o, o.id === 2 ? { drink: 'foam', sugar: 2 } : { drink: 'boba' })
  s.dairy.shelf = []
  s.kitchen.milk = 0
  s.dry.count = s.dry.consigned = 0
  return s
}

export function potQueue() {
  const s = supplyQueue()
  s.dry.count = s.dry.consigned = 3
  s.dairy.shelf = [{ through: 3, consigned: true }]
  return s
}

export function reserveQueue() {
  const s = potQueue()
  s.cartons.珍珠锅 = 0
  Object.assign(s.kitchen.pot, {
    stage: 'ready', left: 1, stirs: 3, folds: 2, end: s.time - 20,
  })
  return s
}

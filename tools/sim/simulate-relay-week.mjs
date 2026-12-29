import assert from 'node:assert/strict'
import { career } from './simulate-career.mjs'
import { line } from './simulate-line.mjs'
import { act, restore } from '../../src/shop.js'
import { relayAssignment } from '../../src/roster.js'

// Use five played shifts to earn the invitation. Day six funds equipment
// for day seven. Compare routes from independent copies of the same morning.
function morning(s) {
  const next = restore(JSON.parse(JSON.stringify(s)))
  act(next, '次日', 0)
  assert.equal(next.day, s.day + 1)
  return next
}
function run(s, film, save, maker = false, opener = false, badge = false) {
  let reloaded = false
  const observe = (world) => {
    if (
      save &&
      !reloaded &&
      world.staff?.hands.every((c) => c?.label) &&
      world.served >= 40
    ) {
      const copy = restore(JSON.parse(JSON.stringify(world)))
      for (const k of Object.keys(world)) delete world[k]
      Object.assign(world, copy)
      reloaded = true
    }
  }
  const work = line({
    s,
    film,
    maker,
    opener,
    badge,
    observe,
    physical: true,
    advance: true,
    openFirst: true,
    stand: 1.8,
    reach: 0.38,
    refill: true,
  })
  const d = s.history[0]
  assert.equal(d.cups, 100)
  assert.equal(d.staffPacked, 100)
  assert.equal(d.errors, 0)
  assert.equal(d.missed, 0)
  assert.equal(d.flows.售茶, 70000)
  assert.equal(d.flows.打包袋, -625)
  assert.equal(Object.values(d.groups)[0].bags, 25)
  assert.equal(
    d.closing,
    d.opening + Object.values(d.flows).reduce((a, b) => a + b, 0),
  )
  if (film) {
    assert.equal(d.filmCups, 100)
    assert.equal(d.filmRolls, 4)
    assert.equal(d.staffFilmLoads, 2)
    assert.equal(s.shaker.feed[11] + s.shaker.feed[12], 0)
  }
  if (film === 'relay') {
    const tomorrow = morning(s)
    act(tomorrow, '请店员', 1)
    assert.equal(tomorrow.staff.assignment, relayAssignment)
  }
  if (badge) {
    assert.equal(d.motion.cups, 100)
    assert.deepEqual(d.motion.service, s.monitor.current.service)
    assert.equal(d.motion.trips.manual + d.motion.trips.opened, 25)
  }
  assert.equal(reloaded, save)
  return {
    day: s.day,
    route: film === 'relay' ? '左排＋双头' : film ? '玩家移杯' : '左排手扣',
    equipment:
      [maker && '台上制冰', opener && '撑袋架'].filter(Boolean).join('＋') ||
      '原配',
    actions: work.actions,
    walked: +work.walked.toFixed(1),
    staff: +work.staffMetres.toFixed(1),
    seconds: +work.seconds.toFixed(1),
    closed: +d.closed.toFixed(1),
    cash: s.money,
    net: d.net / 100,
    ...(badge
      ? Object.fromEntries(
          ['bucket', 'rear', 'detour', 'dry', 'bag', 'press'].map((key) => [
            key,
            d.motion.service[key] / 10,
          ]),
        )
      : {}),
  }
}
export function relayWeek(compare = false, badge = false) {
  const { s } = career({ shifts: 5 })
  const sixth = run(s, false, false)
  const options = [[false, false]]
  if (compare) options.push([true, false], [false, true], [true, true])
  return [
    sixth,
    ...options.flatMap(([maker, opener]) =>
      [false, true, 'relay'].map((route) =>
        run(morning(s), route, route === 'relay', maker, opener, badge),
      ),
    ),
  ]
}
if (import.meta.main)
  console.table(
    relayWeek(
      process.argv.includes('--equipment'),
      process.argv.includes('--badge'),
    ),
  )

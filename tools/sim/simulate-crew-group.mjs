import { earned, open } from './simulate-office.mjs'
import { moveStation } from '../../src/layout.js'
import { act } from '../../src/shop.js'
import { room } from '../../src/coop.js'
import { rush } from './simulate-crew.mjs'
import { crewWalk } from '../crew-walk.mjs'
import assert from 'node:assert/strict'

export function department(
  n = 5,
  { auto = false, maker = false, near = false } = {},
) {
  const s = room(earned(n))
  if (auto) {
    act(s, '定量阀', 0)
    assert.ok(s.auto)
  }
  if (maker) {
    act(s, '台上制冰', 0)
    assert.ok(s.maker.on)
  }
  if (near) {
    moveStation(s, '标签机')
    assert.ok(s.printerNear)
  }
  open(s)
  return s
}
export function runGroup(n, options = {}) {
  const startState = department(n, options)
  const walk = crewWalk(options.reach)
  const result = rush({ startState, pace: [0.45, 0.45], walk, ...options })
  return { ...result, walk }
}
// Resume intake during production and pause only after four new tickets.
export function interrupted({ at = 80, observe, ...options } = {}) {
  let opened = false
  return runGroup(5, {
    ...options,
    observe(s, hints) {
      if (!opened && s.time >= at) {
        opened = true
        act(s, '接单开关', 0)
      }
      if (s.book.accepting && s.book.queue.some((o) => o.id >= 10))
        act(s, '接单开关', 0)
      observe?.(s, hints)
    },
  })
}
if (import.meta.main && process.argv.includes('--service')) {
  for (const auto of [true, false])
    for (const limit of [0, 2, 4, 8]) {
      const { s } = serviceDay({ auto, limit })
      console.log({
        auto,
        limit,
        served: s.served,
        missed: s.ledger.missed,
        away: s.ledger.diverted?.cups ?? 0,
        group: s.ledger.groups[6]?.paid,
        bags: s.ledger.groups[6]?.bags,
        errors: s.ledger.errors,
        spill: s.ledger.spilled,
        end: Math.round(s.time),
      })
    }
} else if (import.meta.main) {
  const equipment = [
    {},
    { auto: true },
    { maker: true },
    { auto: true, maker: true },
  ]
  const settings = process.argv.includes('--pace')
    ? [false, true].flatMap((near) =>
        [
          [1, 0.5],
          [0.5, 1],
          [1, 1],
          [1.5, 0.5],
          [0.5, 1.5],
        ].map((pace) => ({ near, pace })),
      )
    : equipment
  for (const opts of settings) {
    const { s, log, seconds, walk } = runGroup(5, opts)
    console.log(
      opts,
      seconds,
      s.served,
      s.ledger.missed,
      s.ledger.groups?.[6]?.bags,
      s.ledger.errors,
      walk.metres.map(Math.round),
      log.length,
    )
    console.log(
      Object.entries(walk.byStation[1])
        .sort((a, b) => b[1] - a[1])
        .slice(0, 7)
        .map(([k, v]) => k + Math.round(v))
        .join(' '),
    )
    if (
      s.served !== 100 ||
      s.ledger.missed ||
      s.ledger.errors ||
      s.ledger.groups?.[6]?.bags !== 25
    ) {
      console.log(log.slice(-4))
      process.exitCode = 1
    }
  }
}

// Set the till while both hands are free. Once resumed, keep taking
// customers until the shop clock cuts intake and clear remaining orders.
export function serviceDay({ limit = 4, at = 80, observe, ...options } = {}) {
  let resumed = false
  const startState = department(5, options)
  act(startState, '团交限' + limit, 0)
  assert.equal(startState.book.limit, limit)
  const walk = crewWalk()
  const result = rush({
    startState,
    walk,
    pace: [0.45, 0.45],
    ...options,
    throughClose: true,
    observe(s, hints) {
      if (!resumed && s.time >= at) {
        act(s, '接单开关', 0)
        assert.ok(s.book.accepting)
        resumed = true
      }
      observe?.(s, hints)
    },
  })
  return { ...result, walk }
}

import { pathToFileURL } from 'node:url'
import { career } from './simulate-career.mjs'
import { rush } from './simulate-guided-rush.mjs'
import { aisleWalk } from './simulate-aisle.mjs'
import { act } from '../../src/shop.js'
import assert from 'node:assert/strict'

export function pumpRun(qty, pace, moving, team, observe) {
  const walk = moving ? aisleWalk() : undefined
  const initial = career({ shifts: qty === 100 ? 5 : 4 }).s
  // The fourth morning cannot yet afford the reserve, meter and both hires.
  if (qty === 30) initial.money += 200
  let installed = false,
    cycles = 0,
    taps = 0
  const result = rush(
    qty,
    'auto',
    pace,
    true,
    team ? 0 : undefined,
    team,
    undefined,
    false,
    undefined,
    {
      initial,
      stage: 'left',
      sweepSeconds: 0.22,
      walk,
      observe(s, id, line) {
        observe?.(s, id, line)
        if (installed) return
        s.money += 200
        for (const id of ['五杯锤', '大口阀', '联动泵']) act(s, id, 0)
        assert.ok(s.press.pump)
        installed = true
      },
      afterAction(s, id) {
        if (id === '联动泵' && s.press.linked) cycles++
        if (id === '茶阀' && s.open) taps++
      },
    },
  )
  const { served, t, spilled, errors, missed, tea, actions } = result
  return {
    team,
    metres: walk?.metres(),
    served,
    t,
    cycles,
    taps,
    spilled,
    errors,
    missed,
    tea,
    actions,
  }
}
if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  const qty = Number(process.argv[2] ?? 100)
  const pace = Number(process.argv[3] ?? 0.3)
  assert.ok([30, 100].includes(qty) && pace > 0 && Number.isFinite(pace))
  for (const moving of [false, true])
    for (const team of [false, true])
      console.log(pumpRun(qty, pace, moving, team))
}

import { waitDeadline } from '../../src/wait-deadline.js'
import { doubleShift } from './simulate-double.mjs'
import { line } from './simulate-line.mjs'
import { runFestival } from './simulate-festival.mjs'
import { act } from '../../src/shop.js'
import { startShift } from './simulate-sports.mjs'
import { packSave, unpackSave } from '../../src/saves.js'
import assert from 'node:assert/strict'
export function jointMorning(seed) {
  const s = unpackSave(packSave(doubleShift(true, seed).s))
  act(s, '次日', 0)
  return s
}
export function twoHundred(reach = 0, alternate = true) {
  const s = jointMorning()
  for (const id of ['接校庆', '订瓜', '订茶']) act(s, id, 0)
  startShift(s)
  assert.equal(s.printer.roll.length, 200)
  const schoolDeadline = waitDeadline(
    s.book.queue.find((o) => o.event === '校庆'),
  )
  const first = line({ s, rolling: true, keepOpen: true, reach })
  const next = runFestival(unpackSave(packSave(s)), true, reach, alternate)
  return { ...next, schoolDeadline, first: first.walked }
}

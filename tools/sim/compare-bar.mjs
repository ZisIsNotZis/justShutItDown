import { barShop } from '../bar-fixture.mjs'
import { guide } from '../../src/guide.js'
import { tailAdvice } from '../../src/rush-bag.js'
import { runFestival } from './simulate-festival.mjs'
import { act } from '../../src/shop.js'
import assert from 'node:assert/strict'
const base = barShop()
const yieldRoute = process.argv.includes('--yield')
let current, giveWay
const simulate = (reader, help, learned, reach = 1, assist = reader) => {
  const s = structuredClone(base)
  current = s
  giveWay = yieldRoute ? [] : undefined
  if (reader) act(s, '读签头', 0)
  assert.equal(!!s.syrup.reader, reader)
  if (learned) {
    s.pearlLessons = structuredClone(learned)
    act(s, '店员珍珠', 0)
  }
  const warnings = []
  const { work, end } = runFestival(s, true, reach, false, 'manual', {
    physical: true,
    reader: assist,
    giveWay,
    drain: process.argv.includes('--drain'),
    beforeTea(state, n) {
      if (
        !process.argv.includes('--drain') ||
        !tailAdvice(state, undefined, true)
      )
        return
      warnings.push([
        n,
        Math.round(state.tea),
        Math.ceil(state.teaDate - state.time),
        guide(state, undefined, undefined, true)[0],
      ])
    },
    finishCrew: true,
    pipeline: true,
    teach: true,
    help,
  })
  const d = s.history[0]
  assert.equal(s.served, 100)
  for (const warning of warnings) assert.equal(warning[3], '排茶')
  assert.equal(d.errors, 0)
  assert.equal(d.missed, 0)
  assert.equal(d.flows.糖浆, -2000)
  const counts = Object.values(d.machineLog.bar)
  for (const [key, total] of [
    ['milk', 100],
    ['pumps', 200],
  ])
    assert.equal(
      counts.reduce((n, r) => n + r[key], 0),
      total,
    )
  if (assist) assert.equal(d.machineLog.rows.糖泵读签头.sold, 100)
  console.log(
    JSON.stringify({
      reach,
      reader,
      assist,
      help,
      work,
      giveWay,
      warnings,
      wasteTea: d.wasteTea,
      flows: d.flows,
      trained: !!learned,
      end,
      closed: d.closed,
      walk: work.walked,
      staff: s.monitor.current.metres,
      bar: d.machineLog.bar,
      device: d.machineLog.rows.糖泵读签头,
      net: d.net,
      spent: d.flows.设备,
      errors: d.errors,
      missed: d.missed,
      waste: d.wasteMilk,
    }),
  )
  return s.pearlLessons
}
function run(reader, help, learned, reach, assist = reader) {
  try {
    return simulate(reader, help, learned, reach, assist)
  } catch (error) {
    console.log(
      JSON.stringify({
        reach,
        reader,
        assist,
        help,
        trained: !!learned,
        giveWay,
        error: error.message.slice(0, 340),
        served: current.served,
        at: current.time,
        staff: current.staff?.task,
        target: current.staff?.target,
        seat: current.staff?.yieldSeat,
        held: current.hands.map((c) => c?.label?.n),
      }),
    )
    if (yieldRoute && process.argv.includes('--drain')) process.exitCode = 1
    if (!reader && !learned) return current.pearlLessons
  }
}

const smoke = process.argv.includes('--smoke')
for (const reach of smoke ? [1] : [0.7, 0.85, 1]) {
  const learned = run(false, false, null, reach)
  assert.ok(learned?.[1] && learned?.[2])

  for (const [lessons, help] of [
    [null, false],
    [learned, false],
    [learned, true],
  ]) {
    if (lessons) run(false, help, lessons, reach)
    run(true, help, lessons, reach, false)
    run(true, help, lessons, reach, true)
  }
}

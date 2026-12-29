import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { rush } from './simulate-guided-rush.mjs'
import { act, tick, restore } from '../../src/shop.js'
import { closingGuide } from '../../src/closing-guide.js'
import { pressPrice, pumpPrice } from '../../src/press.js'
import { jugPrice } from '../../src/jug.js'
import { refundable } from '../../src/cash.js'

// This is a player strategy, never a purchase requirement. Hold back cash
// for the next delivery. Buy between rows, only with both hands free.
export function financed(advance, buffer = 25, previous, prepare = false) {
  const initial = previous && restore(JSON.parse(JSON.stringify(previous)))
  if (initial) act(initial, '次日', 0)
  const priorHits = initial?.press?.count ?? 0
  const plan =
    initial?.press?.pump || buffer === Infinity
      ? []
      : [
          ['五杯锤', pressPrice],
          ['大口阀', jugPrice],
          ['联动泵', pumpPrice],
        ]
  let last,
    preview,
    peak = 0,
    lowest = Infinity,
    asked = false
  const result = rush(
    100,
    'auto',
    0.3,
    true,
    0,
    true,
    undefined,
    false,
    undefined,
    {
      initial,
      rehire: !!initial,
      prepare,
      stage: 'left',
      sweepSeconds: 0.22,
      beforeAction(s, id) {
        if (advance && !asked) {
          asked = true
          return '收备料款' + s.book.queue[0].id
        }
        if (
          id === '五连杯' &&
          s.hands.every((c) => !c) &&
          plan.length &&
          s.money >= plan[0][1] + buffer
        ) {
          if (plan[0][0] === '联动泵' && s.press?.stage !== 'idle') return
          if (!preview && plan[0][0] === '五杯锤') preview = structuredClone(s)
          return plan.shift()[0]
        }
      },
      observe(s) {
        last = s
        lowest = Math.min(lowest, s.money)
        peak = Math.max(
          peak,
          refundable(s.ledger.advance) - Math.round(s.money * 100),
        )
      },
    },
  )
  assert.equal(result.served, 100, JSON.stringify(result.last))
  assert.ok(result.saved && (buffer === Infinity || last.press?.pump))
  let s = restore(JSON.parse(JSON.stringify(last)))
  for (let i = 0; i < 350 && s.phase !== 'closed'; i++) {
    const [id, text] = closingGuide(s)
    if (id != null) act(s, id, /右键/.test(text) ? 1 : 0)
    tick(s, 0.35)
  }
  assert.equal(s.phase, 'closed')
  const d = s.history[0]
  assert.equal((d.handHits ?? 0) + (d.machineHits ?? 0), 400)
  assert.equal(d.machineHits ?? 0, (s.press?.count ?? 0) - priorHits)
  assert.ok((d.pumpFills ?? 0) <= 100)
  return {
    s,
    preview,
    d,
    metrics: {
      advance,
      buffer,
      actions: result.actions,
      sampledLow: lowest,
      sampledRefundGap: peak / 100,
      strokes: (s.press?.count ?? 0) - priorHits,
      at: (d.purchases ?? []).map((x) => x.cups),
      cash: d.closing / 100,
      net: d.net / 100,
    },
  }
}
if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  for (const buffer of [10, 25, 50])
    for (const advance of [false, true])
      console.log(financed(advance, buffer).metrics)
}

export function repeatRush(buffer, shifts = 5) {
  let s
  const days = []
  for (let i = 0; i < shifts; i++) {
    const run = financed(false, buffer, s)
    s = run.s
    days.push({
      day: s.day,
      ...run.metrics,
      wages: run.d.flows.工资,
      purchases: run.d.flows.设备 ?? 0,
    })
  }
  return days
}
if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  console.table([25, Infinity].flatMap((b) => repeatRush(b)))
}

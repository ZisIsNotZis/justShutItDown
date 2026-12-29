import { career } from './simulate-career.mjs'
import { financed } from './simulate-finance.mjs'
import { rush } from './simulate-guided-rush.mjs'
import { aisleWalk } from './simulate-aisle.mjs'
import { act, tick, restore } from '../../src/shop.js'
import { closingGuide } from '../../src/closing-guide.js'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
export function referral() {
  let { s } = career({ firstPace: 2 })
  for (let i = 0; i < 2; i++) s = financed(false, 25, s).s
  return s
}
export function vanShift(s, prepare, pace, prepaid = false) {
  const initial = structuredClone(s)
  act(initial, '次日', 0)
  const walk = aisleWalk()
  let last
  const result = rush(
    100,
    'auto',
    pace,
    true,
    0,
    true,
    undefined,
    false,
    undefined,
    {
      initial,
      rehire: true,
      stage: 'left',
      sweepSeconds: 0.22,
      prepare,
      walk,
      beforeAction(s) {
        if (prepaid && !s.ledger.advance) return '收备料款' + s.book.queue[0].id
      },
      atFinish(s) {
        last = s
      },
    },
  )
  return { result, last, walk }
}

export function afterDeparture({ last, walk }) {
  const reload = (state) => restore(JSON.parse(JSON.stringify(state)))
  let world = reload(last)
  const trail = []
  let saved = false
  for (let i = 0; i < 300 && world.phase !== 'closed'; i++) {
    const [id, hint] = closingGuide(world)
    if (id != null && walk.approach(world, id)) continue
    const result =
      id == null ? '' : act(world, id, Number(hint.startsWith('右键')))
    trail.push([id, hint, result])
    tick(world, 0.35, walk.pose)
    if (!saved && world.hands.some((c) => c?.label?.void)) {
      world = reload(world)
      saved = true
    }
  }
  assert.equal(world.phase, 'closed', JSON.stringify(trail.slice(-4)))
  const receipt = world.history[0]
  world = reload(world)
  act(world, '次日', 0)
  assert.equal(world.phase, 'prep')
  assert.equal(receipt.cups + receipt.missed, 100)
  if (receipt.advance) {
    assert.equal(
      receipt.advance.refunded,
      receipt.missed * receipt.advance.rate,
    )
    assert.equal(
      receipt.advance.applied + receipt.advance.refunded,
      receipt.advance.received,
    )
  }
  assert.equal(
    receipt.closing,
    receipt.opening + Object.values(receipt.flows).reduce((a, b) => a + b, 0),
  )
  assert.ok(world.slots.every((c) => !c || (!c.label && !c.stale)))
  if (receipt.missed) {
    assert.equal(world.book.office.take, 30)
    assert.equal(receipt.cancelledGroup.missed, receipt.missed)
    assert.equal(receipt.cancelledGroup.refund, receipt.advance?.refunded ?? 0)
  }
  return { receipt, world, trail, saved }
}

if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  const s = referral()
  const close = process.argv.includes('--close')
  for (const prepare of [false, true])
    for (const pace of [0.3, 0.5, 0.7, 1, 1.2, 1.4, 1.6, 1.8, 2]) {
      const run = vanShift(s, prepare, pace, process.argv.includes('--advance'))
      const { result, last, walk } = run
      if (close) {
        const { receipt, world, saved } = afterDeparture(run)
        const lot = receipt.packaging.cups
        assert.ok(lot, JSON.stringify(receipt.cupSupply))
        assert.equal(lot.used, receipt.cups + (receipt.cupWaste?.empty ?? 0) + (receipt.cupWaste?.filled ?? 0))
        assert.equal(lot.value, world.ledger.openingPack.cents)
        assert.equal(lot.paid, receipt.cupSupply.cents)
        console.log(
          JSON.stringify({
            prepare,
            pace,
            cups: receipt.cups,
            missed: receipt.missed,
            refund: receipt.advance?.refunded,
            filled: receipt.cupWaste?.filled ?? 0,
            cleared: receipt.cancelledGroup?.discarded ?? 0,
            peeled: receipt.cancelledGroup?.peeled ?? 0,
            blanks: world.slots.filter(Boolean).length,
            rack: world.cupStock || 0,
            cupValue: lot.value,
            cupExpense: lot.expense,
            voids: world.slots.filter((c) => c?.label?.void).length,
            offer: world.book.office?.take,
            saved,
          }),
        )
        continue
      }
      console.log(
        JSON.stringify({
          prepare,
          pace,
          cups: result.served,
          missed: result.missed,
          errors: result.errors,
          walk: walk.metres(),
          wait: last.ledger.reply?.wait,
          outcome: last.ledger.reply?.outcome,
          tea: last.ledger.wasteTea,
          fruit: last.ledger.wasteFruit,
          hits: last.ledger.machineHits ?? 0,
        }),
      )
    }
}

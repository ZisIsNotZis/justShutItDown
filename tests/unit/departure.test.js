import { pressIntent } from '../../src/press.js'
import { tick } from '../../src/shop.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { referral, vanShift, afterDeparture } from '../../tools/sim/simulate-catering.mjs'
import { aisleWalk } from '../../tools/sim/simulate-aisle.mjs'
import { rush } from '../../tools/sim/simulate-guided-rush.mjs'
import { act, fresh, restore } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
import { scrapGuide, scrapPad } from '../../src/scrap-run.js'
import { liveAccount } from '../../src/live-account.js'
import { refundable } from '../../src/cash.js'
import { room, command } from '../../src/coop.js'

const previous = referral()
for (const [pace, served, filled, blanks] of [
  [1.8, 95, 5, 0],
  [2, 84, 0, 5],
]) {
  test('发车撤单，预收只退未交部分，收尾读档再做三十杯 · 已交' + served, () => {
    const run = vanShift(previous, false, pace, true)
    const snapshot = liveAccount(run.last)
    const { receipt: d, world, saved, trail } = afterDeparture(run)
    assert.ok(saved)
    assert.equal(d.cups, served)
    if (served === 95) {
      assert.equal(trail[0][0], '联动泵')
      assert.equal(Math.round(d.cupWaste.groups.废签.tea), 893)
      assert.equal(Math.round(d.wasteTea), 1500)
    }
    assert.equal(d.missed, 100 - served)
    assert.equal(d.advance.applied, 200 * served)
    assert.equal(d.advance.refunded, 200 * (100 - served))
    assert.equal(refundable(d.advance), 0)
    assert.equal(d.cancelledGroup.refund, d.advance.refunded)
    assert.equal(
      snapshot.cancelledGroup.peeled + snapshot.cancelledGroup.discarded,
      0,
    )
    assert.equal(d.cancelledGroup.discarded, filled)
    assert.equal(d.cancelledGroup.peeled, blanks)
    assert.equal(d.cupWaste.empty, 0)
    assert.equal(d.flows.售茶, served * 700)
    assert.equal(
      d.closing,
      d.opening + Object.values(d.flows).reduce((sum, n) => sum + n, 0),
    )
    assert.equal(world.day, 11)
    assert.equal(world.book.office.take, 30)
    assert.equal(world.slots.filter(Boolean).length, 0)
    assert.equal(world.cupStock || 0, blanks)
    assert.equal(d.packaging.cups.left, blanks)
    assert.equal(d.packaging.cups.value, blanks * 30)
    assert.equal(world.ledger.openingPack.cents, blanks * 30)
    assert.equal(d.packaging.cups.used, served + d.cupWaste.filled)
    assert.ok(world.slots.every((c) => !c || (!c.label && !c.stale)))
    assert.equal(world.ledger.cancelledGroup, undefined)
    let last
    const next = rush(
      30,
      'auto',
      0.5,
      true,
      0,
      true,
      undefined,
      false,
      undefined,
      {
        initial: world,
        rehire: true,
        walk: aisleWalk(),
        stage: 'left',
        sweepSeconds: 0.22,
        atFinish(s) {
          last = s
        },
      },
    )
    assert.equal(next.served, 30)
    assert.equal(next.errors + next.missed, 0)
    assert.equal(last.ledger.flows.杯材, -30 * (30 - blanks))
    assert.equal(liveAccount(last).packaging.cups.expense, 900)
    assert.equal(last.book.office.qty, 100)
  })
}

function cancelled() {
  const s = fresh()
  s.phase = 'service'
  s.book.accepting = false
  s.ledger.cancelledGroup = { id: 7, discarded: 0, peeled: 0 }
  for (let i = 3; i <= 5; i++)
    s.slots[i] = {
      ...cup(),
      tea: i === 5 ? 0 : 300,
      label: { id: 7, n: i, void: true, drink: 'melon' },
    }
  return s
}

test('散单还在接或另有单时不催倒，员工不抢，清台避开出料和在制杯', () => {
  const s = cancelled()
  s.book.accepting = true
  assert.equal(scrapGuide(s), undefined)
  s.book.accepting = false
  s.book.queue.push({ id: 9 })
  assert.equal(scrapGuide(s), undefined)
  s.book.queue = []
  assert.equal(scrapPad(s, 3), false)
  s.slots[3].dose = { left: 1 }
  s.slots[4].drop = { at: 3 }
  assert.equal(scrapGuide(s)[0], 5)
  s.slots[5].label.void = false
  assert.equal(scrapGuide(s), undefined)
})

test('两席分拿同单撤单杯，跨读档只计实倒和揭签，外单不混入', () => {
  let s = room(cancelled())
  s.positions[0].x = -0.8
  s.positions[1].x = 0.1
  for (const seat of [0, 1]) command(s, seat, { id: 3 + seat, h: 0 })
  assert.equal(s.hands[0]?.label.n, 3)
  assert.equal(s.partner.hands[0]?.label.n, 4)
  s = restore(structuredClone(s))
  for (const seat of [0, 1]) {
    s.positions[seat].x = -3.8
    command(s, seat, { id: '倒掉', h: 0 })
  }
  assert.equal(s.ledger.cancelledGroup.discarded, 2)
  assert.equal(s.ledger.wasteTea, 600)
  act(s, 5, 1)
  act(s, '标签机', 1)
  assert.equal(s.ledger.cancelledGroup.peeled, 1)
  assert.equal(s.printer.roll.length, 0)
  s.hands[1] = { ...cup(), label: { id: 8, void: true } }
  act(s, '标签机', 1)
  assert.equal(s.ledger.cancelledGroup.peeled, 1)
})

test('两席同时停泵，迟到的停泵不能重启或打断下一轮', () => {
  const s = room(structuredClone(vanShift(previous, false, 1.8, true).last))
  for (const seat of [0, 1]) Object.assign(s.positions[seat], { x: -0.8, z: 1.54 })
  const id = '联动泵'
  const stop = { id, h: 1, pressStamp: pressIntent(s, id) }
  assert.match(command(s, 0, stop), /停泵/)
  tick(s, 10)
  assert.equal(s.press.stage, 'idle')
  assert.match(command(s, 1, stop), /状态已变/)
  const start = { ...stop, pressStamp: pressIntent(s, id) }
  assert.match(command(s, 0, start), /扫一趟/)
  assert.match(command(s, 1, start), /状态已变/)
  assert.match(command(s, 1, stop), /状态已变/)
})

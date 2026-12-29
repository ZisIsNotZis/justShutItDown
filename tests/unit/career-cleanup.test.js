import test from 'node:test'
import assert from 'node:assert/strict'
import { teamWeek } from '../../tools/sim/simulate-team.mjs'

test('实际起步连续经营，提前自清能保住第十一天百杯回购，晚清会引起卫生投诉和缩单', () => {
  for (const mode of ['normal', 'self']) {
    const replies = []
    const shifts = teamWeek(
      0,
      5,
      (s) => replies.push(s.ledger.reply),
      false,
      mode,
    )
    assert.ok(shifts.every((r) => !r.errors))
    assert.equal(shifts.at(-1).day, 11)
    assert.equal(replies[0].qty, 100)
    for (let i = 1; i < replies.length; i++)
      assert.equal(replies[i].qty, replies[i - 1].next)
    if (mode === 'normal') {
      // A clean recovery shift can earn another hundred. Check the
      // actual next order after each complaint, not an arbitrary end day.
      const lost = replies.filter((r) => r.outcome === '卫生')
      assert.ok(lost.length > 0)
      assert.ok(lost.every((r) => r.next < r.qty))
      assert.ok(replies.some((r) => r.qty === 30 && r.paid === 30 && r.next === 100))
      assert.ok(replies.reduce((n, r) => n + r.paid, 0) < 500)
    } else {
      assert.ok(replies.every((r) => r.paid === 100))
    }
  }
})

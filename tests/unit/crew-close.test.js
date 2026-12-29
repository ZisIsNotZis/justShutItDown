import test from 'node:test'
import assert from 'node:assert/strict'
import { serviceDay } from '../../tools/sim/simulate-crew-group.mjs'
import { cleanDown } from '../../tools/sim/simulate-crew-close.mjs'
import { asSeat, room } from '../../src/coop.js'
import { closingGuide } from '../../src/closing-guide.js'
import { tasks } from '../../src/hygiene.js'
import { act } from '../../src/shop.js'

const cue = (s, a, paired = true) =>
  asSeat(s, a, () =>
    closingGuide(s, undefined, true, false, false, false, paired ? a : null),
  )
test('两席只提示一次停单，关阀优先，搭档休息后可接手', () => {
  const s = room()
  act(s, '接单开关', 0)
  assert.equal(cue(s, 0)[0], '接单开关')
  assert.equal(cue(s, 1)[0], null)
  assert.equal(cue(s, 1, false)[0], '接单开关')
  s.open = true
  for (const a of [0, 1]) assert.equal(cue(s, a)[0], '茶阀')
})

test('年会空档清运，收尾拆糖嘴时读档，清台洗锅后只记一次账', () => {
  const { s } = serviceDay({ auto: true, cleanup: true })
  assert.equal(s.ledger.witness?.orders ?? 0, 0)
  assert.equal(s.ledger.missed, 0)
  assert.equal(s.ledger.groups[6].paid, 100)
  assert.equal(cue(s, 0)[0], '烧水机')
  assert.equal(cue(s, 1)[0], '清锅')
  assert.equal(cue(s, 0, false)[0], '清锅')
  for (const reverse of [false, true]) {
    const next = cleanDown(structuredClone(s), {
      restore: true,
      reverse,
      pace: reverse ? [0.4, 0.75] : [0.55, 0.3],
    })
    assert.ok(next.restored)
    assert.equal(next.s.history.filter((d) => d.day === s.day).length, 1)
    assert.equal(next.s.history[0].cups, s.served)
    assert.equal(next.s.history[0].closing, Math.round(next.s.money * 100))
    assert.deepEqual(tasks(next.s), [])
    for (const [seat, id] of [
      [0, '打烊'],
      [0, '烧水机'],
      [1, '洗糖嘴'],
      [1, '清锅'],
      [1, '撤冰清洗'],
    ]) {
      assert.deepEqual(
        next.log.filter((row) => row[1] === id).map((row) => row[0]),
        [seat],
      )
    }
  }
})

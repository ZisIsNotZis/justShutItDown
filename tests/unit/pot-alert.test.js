import { test } from 'node:test'
import assert from 'node:assert/strict'
import { stirWarning } from '../../src/pot-alert.js'

test('只在还能手搅的最后六秒催锅，按实际差额提示', () => {
  const pot = { stage: 'boiling', stirs: 0, end: 22 }
  const s = { time: 15.99, kitchen: { pot } }
  assert.equal(stirWarning(s), '')
  s.time = 16
  assert.equal(stirWarning(s), '珍珠还差3下 6秒')
  pot.stirs = 2
  s.time = 21.95
  assert.equal(stirWarning(s), '珍珠还差1下 1秒')
  assert.equal(stirWarning({ ...s, stirrer: true }), '')
  assert.equal(stirWarning({ ...s, time: 22 }), '')
  pot.stage = 'rest'
  assert.equal(stirWarning(s), '')
  pot.stage = 'boiling'
  pot.stirs = 3
  assert.equal(stirWarning(s), '')
})

import { pearlEvents, potRelay } from '../../src/pot-alert.js'

test('长帧跨过焖制和拌糖，自动锅只报最后状态，不复播放凉或已经完成的锅', () => {
  const pot = { stage: 'boiling', end: 10 }
  const s = { day: 1, stirrer: true, kitchen: { pot } }
  const read = pearlEvents()
  assert.equal(read(s), undefined)
  pot.stage = 'drain'
  assert.equal(read(s), 'lift')
  assert.equal(read(structuredClone(s)), undefined)
  assert.equal(pearlEvents()(s), 'lift')
  s.pearlLift = true
  pot.end++
  pot.stage = 'rest'
  assert.equal(read(s), undefined)
  pot.stage = 'ready'
  assert.equal(read(s), 'ready')
  assert.equal(read(s), undefined)
  assert.equal(pearlEvents()(s), undefined)
  pot.stage = 'expired'
  assert.equal(read(s), undefined)
})

test('红茶和冰沙的珍珠签只提示回锅，已加足、改派或手阀开着时不打扰', () => {
  const s = {
    phase: 'service',
    slots: [],
    kitchen: { pot: { stage: 'drain' } },
  }
  for (const drink of ['blackPearl', 'pearlSlush', 'warmBoba']) {
    const c = (s.slots[1] = { label: { drink, extraPearls: true }, pearls: 1 })
    assert.match(potRelay(s), /回锅提篮/)
    assert.equal(potRelay({ ...s, open: true }), '')
    assert.equal(
      potRelay({ ...s, prepper: { active: true, potDuty: true } }),
      '',
    )
    c.pearls++
    assert.equal(potRelay(s), '')
  }
})

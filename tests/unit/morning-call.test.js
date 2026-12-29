import test from 'node:test'
import assert from 'node:assert/strict'
import { act, fresh, restore, tick } from '../../src/shop.js'
import { markOpening, openingNotes, showMorning } from '../../src/opening-notes.js'
import { warmHistory } from '../../tools/sim/simulate-warm.mjs'
import { morningBars } from '../../src/morning-call.js'
import { closeReply } from '../../src/close-call.js'

test('首笔四杯红茶混单连麦按预约解释，不把开门前后混在一起算', () => {
  const replay = (overlap) =>
    restore(
      JSON.parse(
        JSON.stringify(
          warmHistory('warmBlackPearl', false, { closeFourth: true, overlap }),
        ),
      ),
    )
  const original = replay(false)
  const parallel = replay(true)
  const day = original.history[0]
  assert.deepEqual(day.firstHandoff, { count: 4, start: 38.8, pickupAt: 98.8 })
  assert.deepEqual(morningBars(original), [
    { label: '今天', open: 38.8, sale: 101.8 },
    { label: '第1天', open: 38.8, sale: 75.8 },
  ])
  const before = structuredClone(original)
  assert.match(closeReply(original, 4)[1], /红壶浸着时就开锅.*98.8 秒/)
  assert.match(closeReply(original, 4)[2], /4 杯.*晚 26.0 秒/)
  assert.deepEqual(original, before)
  assert.doesNotMatch(closeReply(parallel, 4)[1], /浸着时就开锅/)
  const after = parallel.history[0]
  assert.equal(after.morningSteps.open, 28.8)
  assert.equal(after.morningSteps.sale, 91.8)
  assert.equal(after.firstHandoff.pickupAt, 88.8)
  assert.equal(after.net, day.net)
  assert.equal(after.errors + after.missed, 0)
})

test('红壶和自动珍珠锅只记录真正开工，首笔以后不再补记', () => {
  let s = fresh()
  const use = (id) => act(s, id, 0)
  s.stirrer = s.pearlLift = true
  use('珍珠锅')
  use('红茶包')
  use('泡红茶')
  assert.deepEqual(s.ledger.morningSteps, {})
  use('红茶包')
  use('烧水机')
  tick(s, 6)
  use('红茶包')
  use('泡红茶')
  use('珍珠锅')
  tick(s, 12)
  use('泡红茶')
  s = restore(JSON.parse(JSON.stringify(s)))
  tick(s, 11)
  assert.deepEqual(s.ledger.morningSteps, {
    heat: 0,
    redStart: 6,
    redLift: 18,
    pearlStart: 6,
    pearlReady: 26.28,
  })
  s.ledger.hostLesson = true
  use('接单开关')
  markOpening(s, 'sale')
  assert.equal(s.ledger.lessonTopic, '红茶珍珠')
  const rows = []
  const record = (...a) => rows.push(a.join(' '))
  showMorning(openingNotes(s), s.time, record, record)
  assert.match(rows.join(' '), /红壶提篮.*首批拌好.*我去擦桌子吧/)
  const frozen = structuredClone(s.ledger.morningSteps)
  markOpening(s, 'fruit')
  assert.deepEqual(s.ledger.morningSteps, frozen)
})

test('无首笔和老存档都不补造时间，开门发生在零秒也可比较', () => {
  const s = fresh()
  act(s, '打烊', 0)
  const d = s.history[0]
  assert.deepEqual(morningBars(s), [])
  assert.match(closeReply(s, 4)[1], /门没开/)
  d.morningSteps = { open: 0, sale: 8 }
  assert.equal(morningBars(s)[0].open, 0)
  delete d.morningSteps
  assert.match(closeReply(s, 4)[1], /没留开早记录/)
  assert.deepEqual(morningBars(s), [])
})

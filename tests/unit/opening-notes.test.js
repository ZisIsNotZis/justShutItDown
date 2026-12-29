import test from 'node:test'
import assert from 'node:assert/strict'
import { act, fresh, restore, tick } from '../../src/shop.js'
import { markOpening, showMorning } from '../../src/opening-notes.js'
import { liveAccount } from '../../src/live-account.js'
import { career } from '../../tools/sim/simulate-career.mjs'
import { financed } from '../../tools/sim/simulate-finance.mjs'

test('七天自己开店赢四局，第八天首次组队，先开门与先备料按两段用时复盘', () => {
  const { s } = career({ firstPace: 2 })
  assert.equal(s.wins, 4)
  assert.ok(s.history.every((d) => !d.hostLesson))
  const [early, prep] = [false, true].map((prepare) => {
    const { d, s: next } = financed(false, 25, s, prepare)
    assert.equal(d.day, 8)
    assert.equal(d.cups, 100)
    assert.equal(d.errors + d.missed + d.spilled, 0)
    assert.equal(d.hostLesson, true)
    const log = restore(structuredClone(next)).calls
    const rows = []
    const out = (...args) => rows.push(args.join(' '))
    showMorning(
      { steps: d.morningSteps, first: log.firstSlip, lesson: d.hostLesson },
      d.closed,
      out,
      out,
      true,
    )
    assert.match(rows.join(' '), prepare ? /门一开就有茶/ : /门倒是开早了/)
    return d
  })
  assert.equal(early.net, prep.net)
  assert.ok(early.morningSteps.sale > prep.morningSteps.sale)
  assert.ok(early.closed < prep.closed)
  assert.ok(early.byFirstSlip > prep.byFirstSlip)
})

test('开早笔记只记第一次成功启动和出茶，跨长帧按自动提篮实际时间，首笔后停记', () => {
  const s = fresh()
  act(s, '小茶包', 0)
  act(s, '烧水机', 0)
  act(s, '泡茶', 0)
  assert.deepEqual(s.ledger.morningSteps, {})
  act(s, '烧水机', 1)
  tick(s, 2)
  s.autoLift = true
  act(s, '泡茶', 0)
  tick(s, 11)
  assert.deepEqual(s.ledger.morningSteps, { heat: 0, steep: 2, lift: 10 })
  act(s, '烧水机', 1)
  act(s, '烧水机', 1)
  markOpening(s, 'sale')
  const snap = liveAccount(s)
  markOpening(s, 'fruit')
  assert.deepEqual(snap.morning.steps, {
    heat: 0,
    steep: 2,
    lift: 10,
    sale: 13,
  })
  assert.deepEqual(s.ledger.morningSteps, snap.morning.steps)
  delete s.ledger.morningSteps
  assert.equal(liveAccount(restore(structuredClone(s))).morning, undefined)
})

test('旧首票没有开门时刻时只比较首笔，不编造等待时长', () => {
  const rows = []
  const out = (...args) => rows.push(args.join(' '))
  showMorning(
    { steps: { open: 10, sale: 15 }, first: { at: 20 } },
    25,
    out,
    out,
    true,
  )
  assert.match(rows.join(' '), /早 5.0 秒/)
  assert.doesNotMatch(rows.join(' '), /开门前|开门到首笔/)
})

test('跟班连续撞见同一问题只留数据，改变开门顺序后再接话', () => {
  const week = career({ firstPace: 2 }).s
  const first = financed(false, 25, week)
  const next = financed(false, 25, first.s)
  const changed = financed(false, 25, next.s, true)
  assert.equal(first.d.lessonTopic, '放客')
  assert.equal(next.d.repeatLesson, true)
  const out = []
  const push = (...args) => out.push(args.join(' '))
  showMorning(
    {
      steps: next.d.morningSteps,
      lesson: true,
      quiet: next.d.repeatLesson,
      first: next.s.calls.firstSlip,
    },
    next.d.closed,
    push,
    push,
    true,
  )
  assert.match(out.join(' '), /首笔交付/)
  assert.doesNotMatch(out.join(' '), /梁叔「/)
  assert.equal(changed.d.lessonTopic, '备茶')
  assert.ok(!changed.d.repeatLesson)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { line } from '../../tools/sim/compare-film-shift.mjs'
import { party } from '../../tools/film-office.mjs'
import { fresh, act, tick } from '../../src/shop.js'
import { staffAlert } from '../../src/staff.js'
import { feedHint } from '../../src/lid-feed.js'
import { shakerHint } from '../../src/shaker.js'
import { cup } from '../../src/prep.js'
test('双仓连发 100 杯，压盖头有杯也可续卷，换卷读档不漏交', () => {
  const args = { qty: 100, pads: [11, 12], dual: true }
  const auto = line({ ...args, save: true })
  const manual = line({ ...args, spare: false })
  assert.equal(auto.films, 100)
  assert.equal(auto.loaded, 2)
  assert.equal(auto.reloads, 2)
  assert.equal(manual.films, 50)
  assert.equal(manual.rolls, 2)
  assert.ok(auto.seconds < manual.seconds)
})
test('百杯年会 25 袋，双手成对送达，每次换卷读档，日结余料跨日一致', () => {
  for (const maker of [false, true]) {
    const paired = party({ maker, save: true })
    const single = party({ maker, paired: false })
    assert.equal(paired.films, 100)
    assert.equal(paired.reloads, 2)
    assert.ok(paired.pairs > 0)
    assert.equal(single.pairs, 0)
    assert.equal(paired.iceWait === 0, maker)
    if (maker) assert.ok(paired.seconds < single.seconds)
  }
})
function ready() {
  const s = fresh()
  s.money = 300
  for (const id of [
    '摇茶机',
    '装压盖',
    '改装封膜',
    '请店员',
    '接单开关',
    '接单开关',
  ])
    act(s, id, 0)
  Object.assign(s.book.queue[0], {
    qty: 10,
    left: 10,
    drink: 'jasmine',
    ice: false,
    sugar: 0,
  })
  act(s, '压盖开关', 1)
  act(s, '左盖仓', 1)
  s.shaker.feed[11] = 1
  return s
}
function park(s, i, n, until = 90) {
  s.hands[0] = {
    ...cup(),
    tea: 380,
    until,
    label: { id: 1, n, qty: 10, drink: 'jasmine', ice: false, sugar: 0 },
  }
  act(s, i, 0)
}
test('阿满提醒尾膜，有备用卷便停，机座与仓牌同报换卷', () => {
  const s = ready()
  assert.match(staffAlert(s), /剩 1 张膜/)
  act(s, '压盖开关', 1)
  assert.doesNotMatch(staffAlert(s), /张膜/)
  act(s, '压盖开关', 1)
  assert.doesNotMatch(staffAlert(s), /张膜/)
  s.shaker.feed[11] = 0
  assert.match(feedHint(s, '左盖仓'), /取备用卷/)
  park(s, 11, 1)
  park(s, 8, 2)
  for (let i = 0; i < 70 && s.staff.task !== '换卷膜'; i++) tick(s, 0.1)
  assert.match(feedHint(s, '左盖仓'), /阿满正在装卷/)
  assert.match(shakerHint(s, 11), /阿满正在装卷/)
  tick(s, 9)
  assert.equal(s.served, 2)
})
test('临期杯先送，托架上有两杯也不绕路拿卷', () => {
  const s = ready()
  act(s, '压盖开关', 1)
  act(s, '压盖开关', 1)
  s.shaker.feed[11] = 0
  park(s, 11, 1)
  park(s, 9, 2, 6)
  tick(s, 0.2)
  assert.equal(s.staff.target, 9)
  assert.ok(s.shaker.feed.film.spare)
})
test('上游只往左仓送，阿满自己移到右仓的杯子不应误触发抢装卷膜', () => {
  const args = { qty: 100, pads: [11], dual: true }
  const single = line(args)
  const without = line({ ...args, spare: false })
  assert.equal(single.films, 50)
  assert.equal(single.loaded, 0)
  assert.ok(single.seconds <= without.seconds)
})

test('百杯开工前备齐四卷，营业中不再购膜，两次员工换卷中途读档', () => {
  const run = party({stockAhead:true,save:true})
  assert.equal(run.rolls,4)
  assert.equal(run.loaded,2)
  assert.equal(run.reloads,2)
  assert.equal(run.films,100)
  assert.equal(run.bags,25)
})

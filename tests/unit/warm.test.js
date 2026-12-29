import { packedCaps } from '../../src/bag-pocket.js'
import { warmMorning } from '../../tools/sim/simulate-warm.mjs'
import { command, room } from '../../src/coop.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, restore, tick } from '../../src/shop.js'
import { warmSeconds, warmth, warmHint, errorFor, heating } from '../../src/drinks.js'
import { guide } from '../../src/guide.js'
import { visitorAt } from '../../src/visitors.js'
function start(auto = false) {
  const s = fresh()
  s.tea = 2000
  s.teaDate = 360
  s.book.locals = 2
  assert.equal(visitorAt(s, 2).drink, 'jasmine')
  for (const id of ['下架melon', '上架warm', '接单开关']) act(s, id, 0)
  tick(s, 27)
  for (const id of ['接单开关', '取杯', '标签机', 1]) act(s, id, 0)
  assert.equal(s.slots[1].label.drink, 'warm')
  s.auto = auto
  act(s, '茶阀', 0)
  return s
}
test('暖茉莉从关阀才升温，恒温不续期，取走后交付按实物扣时', () => {
  const s = start()
  tick(s, 4.75)
  const c = s.slots[1]
  assert.equal(c.coolAt, undefined)
  act(s, '茶阀', 0)
  assert.match(guide(s)[1], /黄灯/)
  tick(s, 10)
  assert.match(guide(s)[1], /绿灯/)
  act(s, 1, 1)
  assert.equal(c.until, 360)
  assert.equal(s.tea, 1620)
  assert.match(act(s, '摇匀', 1), /热饮/)
  act(s, '封杯', 1)
  tick(s, 60)
  assert.match(guide(s)[1], /揭盖/)
  assert.match(act(s, '出餐', 1), /回温/)
  assert.ok(!c.tainted)
  assert.equal(s.served, 0)
  act(s, '揭盖', 1)
  assert.equal(guide(s)[0], 1)
  act(s, 1, 1)
  tick(s, 3)
  assert.equal(warmth(c, s.time), 50)
  act(s, 1, 0)
  act(s, '封杯', 0)
  act(s, '出餐', 0)
  assert.equal(s.served, 1)
})
test('定量截流后只计余下时间，百帧与读档一致', () => {
  for (const frames of [1, 100]) {
    let s = start(true)
    for (let n = 0; n < frames; n++) {
      tick(s, 6.75 / frames)
      if (n === Math.floor(frames * 0.8))
        s = restore(JSON.parse(JSON.stringify(s)))
    }
    const c = s.slots[1]
    assert.ok(Math.abs(warmth(c, s.time) - 20) < 1e-7)
    tick(s, 3)
    assert.match(warmHint(c, s.time, true), /绿灯/)
    assert.equal(errorFor(c, c.label, s.time), '')
    assert.match(errorFor(c, { ...c.label, drink: 'jasmine' }, s.time), /热/)
    for (const extra of [
      { tainted: true },
      { until: s.time },
      { lid: true },
      { milk: 130 },
      { ice: true },
      { tea: 354 },
      { label: { ...c.label, void: true } },
    ])
      assert.ok(!heating({ ...c, ...extra }, s.time))
  }
})
test('全部果茶上架时，雨天仍有人要热茶，保留冷饮和配送机会', () => {
  const s = fresh()
  s.book.seed = 7
  for (const key of ['warm', 'lemon', 'melonLemon']) act(s, '上架' + key, 0)
  const sample = (day) => {
    s.day = day
    const counts = {}
    for (let i = 4; i < 1204; i++) {
      const v = visitorAt(s, i)
      if (v.drink === 'warm') assert.ok(!v.ice && !v.rider)
      counts[v.drink] = (counts[v.drink] ?? 0) + 1
    }
    return counts
  }
  const rain = sample(4),
    hot = sample(3)
  assert.ok(
    rain.warm > hot.warm &&
      hot.warm &&
      rain.lemon &&
      rain.melonLemon &&
      rain.jasmine,
  )
  assert.deepEqual(rain, sample(4))
})
test('搭档先拿杯，另一人不能重复拿，断线恢复仍从离垫时算', () => {
  let s = room(start(true))
  tick(s, 10)
  command(s, 1, { id: 1, h: 1 })
  command(s, 0, { id: 1, h: 0 })
  assert.equal(s.hands[0], null)
  assert.equal(s.slots[1], null)
  tick(s, 9)
  s = room(JSON.parse(JSON.stringify(s)))
  assert.equal(warmth(s.partner.hands[1], s.time), 41)
  command(s, 1, { id: '封杯', h: 1 })
  command(s, 1, { id: '出餐', h: 1 })
  assert.equal(s.served, 1)
  assert.equal(s.partner.hands[1], null)
})
test('阿满略过右排凉茶，等玩家复温后接杯压盖送单', () => {
  const s = start(true)
  tick(s, 5)
  act(s, 1, 0)
  act(s, 8, 0)
  act(s, '请店员', 0)
  tick(s, 6)
  assert.ok(s.slots[8])
  assert.equal(s.staff.served, 0)
  act(s, 8, 0)
  act(s, 1, 0)
  tick(s, 5)
  act(s, 1, 0)
  act(s, 8, 0)
  tick(s, 10)
  assert.equal(s.staff.served, 1)
  assert.equal(s.served, 1)
})
test('会计三天回购，次日两冰两热，核单后按各杯实收并接到十二杯预订', () => {
  assert.equal(warmMorning(false).day, 5)
})
test('压盖只放慢散热，反复揭盖换盖不能加热或续期', () => {
  const s = start(true)
  tick(s, 10)
  act(s, 1, 0)
  const c = s.hands[0]
  tick(s, 10)
  assert.equal(warmSeconds(c, s.time), 20)
  act(s, '封杯', 0)
  assert.equal(warmSeconds(c, s.time), 40)
  tick(s, 10)
  for (let i = 0; i < 3; i++) {
    act(s, '揭盖', 0)
    assert.equal(warmSeconds(c, s.time), 15)
    act(s, '封杯', 0)
    assert.equal(warmSeconds(c, s.time), 30)
  }
  assert.equal(c.until, 360)
})
test('第三杯核单前降温，提袋后按 Q 抽出第三杯，末杯留在原格', () => {
  const s = warmMorning()
  const use = (id) => act(s, id, 0)
  use('打包袋')
  use('甲位')
  for (let i = 1; i <= 4; i++) {
    use('取杯')
    use('标签机')
    use(1)
    use('茶阀')
    tick(s, 4.75)
    use('茶阀')
    if (i > 2) tick(s, 5)
    use(1)
    if (i <= 2) use('加冰')
    use('封杯')
    use('甲位')
    if (i === 3) tick(s, 49)
  }
  assert.deepEqual(
    packedCaps(s.bays.甲位).map((l) => l.drink),
    [undefined, undefined, 'warm', 'warm'],
  )
  assert.match(guide(s)[1], /3 号.*凉/)
  tick(s, 3)
  assert.match(s.bays.甲位.problem, /第 3 杯/)
  use('甲位')
  assert.match(guide(s)[1], /按 Q 取出第 3 杯/)
  use('袋内取放')
  assert.equal(s.hands[1].label.n, 3)
  assert.deepEqual(s.hands[0].pockets, [0, 1, 3])
})

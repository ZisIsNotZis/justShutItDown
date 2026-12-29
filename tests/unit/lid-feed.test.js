import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { cup } from '../../src/prep.js'
import { guide } from '../../src/guide.js'
import { feedPrice, pressSeconds } from '../../src/lid-feed.js'
import { shakerPrice, shakerHeight, shakerLight, shakerHint } from '../../src/shaker.js'
function installed() {
  const s = fresh()
  s.money = 200
  for (const id of ['摇茶机', '装压盖', '封杯', '左盖仓', '封杯', '右盖仓'])
    act(s, id, 0)
  return s
}
function latte(n = 1) {
  return {
    ...cup(),
    tea: 220,
    milk: 130,
    sugar: 1,
    until: 90,
    label: { id: 1, n, qty: 2, drink: 'latte', sugar: 1, ice: false },
  }
}
test('压盖升级需空垫，有限库存按实扣盖，双放压盖读档后独立转摇茶或松夹', () => {
  const empty = fresh()
  empty.money = shakerPrice
  act(empty, '摇茶机', 0)
  assert.match(act(empty, '装压盖', 0), /需要/)
  empty.money = feedPrice
  empty.slots[11] = cup()
  assert.match(act(empty, '装压盖', 0), /腾空/)
  assert.equal(empty.money, feedPrice)
  const s = installed()
  assert.equal(s.money, 200 - shakerPrice - feedPrice)
  act(s, '装压盖', 0)
  assert.equal(s.money, 200 - shakerPrice - feedPrice)
  const snow = latte(2)
  Object.assign(snow, { sugar: 2, ice: true, iceAt: [0], topTea: 220 })
  Object.assign(snow.label, { drink: 'snow', sugar: 2, ice: true })
  s.hands = [latte(), snow]
  act(s, '双放11', 0)
  assert.deepEqual(s.shaker.feed, { 11: 4, 12: 4, finished: 0 })
  tick(s, 0.3)
  assert.equal(shakerHeight(s, 11), 0)
  assert.equal(s.slots[11].lid, false)
  assert.match(act(s, '双取11', 0), /松开/)
  assert.match(act(s, '打烊', 0), /松夹/)
  const t = restore(JSON.parse(JSON.stringify(s)))
  tick(s, pressSeconds - 0.3)
  assert.ok(s.slots[11].lid && s.slots[12].lid)
  assert.equal(s.shaker.jobs[12], undefined)
  assert.equal(s.shaker.jobs[11].done, 0)
  tick(s, 1.2)
  tick(t, pressSeconds - 0.3 + 1.2)
  assert.deepEqual(t.shaker, s.shaker)
  assert.deepEqual(t.slots, s.slots)
  assert.equal(t.shaker.feed.finished, 2)
  assert.equal(t.shaker.finished, 1)
  assert.equal(t.slots[11].shakes, 4)
  assert.equal(t.slots[12].topTea, 220)
  assert.ok(!t.slots[12].shakes)
})
test('空仓可在有杯时补盖，满仓不吃余盖，停机不打断已进机的杯子', () => {
  const s = installed()
  s.shaker.feed[11] = 0
  s.hands[0] = latte()
  assert.match(act(s, 11, 0), /空了/)
  act(s, '封杯', 0)
  act(s, '左盖仓', 0)
  assert.equal(s.shaker.feed[11], 4)
  assert.equal(s.hands[0], null)
  act(s, '压盖开关', 0)
  tick(s, 2)
  assert.equal(s.shaker.finished, 1)
  act(s, '封杯', 0)
  act(s, '左盖仓', 0)
  act(s, '左盖仓', 0)
  assert.equal(s.hands[0].count, 4)
  s.hands[1] = latte(2)
  act(s, 12, 1)
  assert.ok(!s.shaker.jobs[12])
  act(s, 12, 1)
  act(s, '封杯', 1)
  act(s, 12, 1)
  assert.ok(s.shaker.jobs[12])
  assert.equal(s.shaker.feed[12], 5)
})
test('不替错料、废签、过期、污染、少茶或缺标签的开口杯压盖', () => {
  for (const delta of [
    { sugar: 2 },
    { tainted: true },
    { until: 0 },
    { tea: 170 },
    { label: null },
    { label: { ...latte().label, void: true } },
  ]) {
    const s = installed()
    s.hands[0] = Object.assign(latte(), delta)
    act(s, 11, 0)
    tick(s, 2)
    assert.equal(s.slots[11].lid, false)
    assert.equal(s.shaker.feed[11], 5)
  }
})
test('搭档不能越过夹具分茶、取杯或抢装，脏手不能补盖，联机按实际距离补盖', () => {
  const s = room(installed())
  s.positions[0].x = 1.72
  s.hands[0] = latte()
  act(s, 11, 0)
  s.partner.hands[0] = { ...cup(), tea: 150 }
  s.partner.hands[1] = { tool: '杯盖', count: 5 }
  const use = (id, h) => command(s, 1, { id, h })
  s.positions[1].x = -2
  assert.match(use('左盖仓', 1), /太远/)
  s.positions[1].x = 1.72
  assert.match(use('分茶11', 0), /松开/)
  assert.match(use(11, 1), /夹具/)
  assert.match(use('左盖仓', 1), /松夹/)
  tick(s, 2)
  s.partner.dirty[1] = true
  assert.match(use('左盖仓', 1), /洗手/)
  s.partner.dirty[1] = false
  use('左盖仓', 1)
  assert.equal(s.partner.hands[1].count, 4)
  assert.equal(s.shaker.feed[11], 5)
})
test('跟单在压摇过程中等松夹，再拿回同一杯', () => {
  const s = installed()
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  Object.assign(s.book.queue[0], latte().label, { left: 2 })
  s.hands[0] = latte()
  const next = () => guide(s)
  assert.equal(next()[0], 11)
  act(s, 11, 0)
  assert.match(next()[1], /等夹具/)
  tick(s, 2)
  assert.equal(next()[0], 11)
})

test('同一对夹具十杯用完，空仓不锁杯，手动补盖仍可接摇，余盖跨日', () => {
  const s = installed()
  for (let n = 0; n < 5; n++) {
    s.hands = [latte(), latte(2)]
    act(s, '双放11', 0)
    tick(s, 1.61)
    act(s, '双取11', 1)
    assert.ok(s.hands.every((c) => c?.shakes === 4))
  }
  assert.deepEqual(s.shaker.feed, { 11: 0, 12: 0, finished: 10 })
  s.hands = [latte(), null]
  act(s, 11, 0)
  assert.ok(!s.shaker.jobs[11])
  act(s, '封杯', 0)
  act(s, 11, 0)
  assert.equal(s.hands[0].count, 4)
  tick(s, 2)
  assert.equal(s.shaker.finished, 11)
  act(s, '左盖仓', 0)
  act(s, 11, 1)
  act(s, '倒掉', 1)
  act(s, '清洗站', 1)
  act(s, '打烊', 0)
  act(s, '次日', 0)
  assert.equal(s.day, 2)
  assert.equal(s.shaker.feed[11], 4)
})

function queued() {
  const s = installed()
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  Object.assign(s.book.queue[0], latte().label, { left: 2 })
  s.printer.roll = []
  return s
}
const chain = (s) => guide(s, undefined, undefined, true)
test('同单两杯支持连单双放和双取，占用机位或杯签错料则不指向空格', () => {
  const s = queued()
  s.hands = [latte(), latte(2)]
  s.hands[1].sugar = 3
  assert.doesNotMatch(chain(s)[1], /空格/)
  s.hands[1].sugar = 1
  assert.match(chain(s)[1], /空格.*压盖/)
  act(s, '双放11', 0)
  assert.match(chain(s)[1], /等夹具/)
  tick(s, 2)
  assert.match(chain(s)[1], /空格.*取回/)
  act(s, '双取11', 0)
  assert.equal(chain(s)[0], '出餐')
  act(s, '出餐', 0)
  assert.equal(chain(s)[0], '出餐')
  act(s, '出餐', 1)
  assert.equal(s.served, 2)
})
test('连单空仓原位补五盖，其他单的台上杯不代启动，开关暂停时保留手工路线', () => {
  const s = queued()
  s.shaker.feed[11] = 0
  s.hands[0] = latte()
  act(s, 11, 0)
  assert.match(chain(s)[1], /取五盖/)
  act(s, '封杯', 0)
  assert.equal(chain(s)[0], '左盖仓')
  s.slots[11].label.id = 100
  assert.equal(chain(s)[0], '封杯')
  s.slots[11].label.id = 1
  act(s, '左盖仓', 0)
  assert.equal(s.shaker.feed[11], 4)
  assert.ok(s.shaker.jobs[11].press)
  act(s, '压盖开关', 0)
  s.hands[0] = latte(2)
  assert.match(chain(s)[1], /压紧杯盖/)
})
test('连单借机摇时间撑开空袋，夹具松开后再取第一杯', () => {
  const s = queued()
  s.book.queue[0].riderAt = 20
  s.hands[0] = latte()
  act(s, 11, 0)
  assert.equal(chain(s)[0], '打包袋')
  act(s, '打包袋', 0)
  assert.equal(chain(s)[0], '甲位')
  act(s, '甲位', 0)
  assert.match(chain(s)[1], /等夹具/)
  tick(s, 2)
  assert.equal(chain(s)[0], 11)
})

test('同单两杯在右排可双手手摇，错料或跨排不建议多拿', () => {
  const s = queued()
  delete s.shaker
  s.hands[0] = latte()
  s.slots[3] = latte(2)
  assert.equal(chain(s)[0], '封杯')
  s.slots[8] = s.slots[3]
  s.slots[3] = null
  s.slots[8].sugar = 3
  assert.equal(chain(s)[0], '封杯')
  s.slots[8].sugar = 1
  assert.equal(chain(s)[0], 8)
  act(s, 8, 1)
  assert.match(chain(s)[1], /^左键压紧/)
  act(s, '封杯', 0)
  assert.match(chain(s)[1], /^右键压紧/)
  act(s, '封杯', 1)
  assert.match(chain(s)[1], /Q 和 E/)
})
test('双头独立复核手封错杯与机封好杯，读档、暂停和过期都不误亮绿灯', () => {
  const s = installed()
  s.hands = [Object.assign(latte(), { lid: true, sugar: 0 }), latte(2)]
  act(s, '双放11', 0)
  tick(s, 0.3)
  const t = restore(JSON.parse(JSON.stringify(s)))
  act(t, '压盖开关', 0)
  tick(t, 2)
  assert.equal(shakerLight(t, 11), 'reject')
  assert.match(shakerHint(t, 11), /糖量不对/)
  assert.equal(shakerLight(t, 12), 'ready')
  assert.equal(t.shaker.feed[11], 5)
  assert.equal(t.shaker.feed[12], 4)
  t.slots[12].until = t.time
  assert.match(shakerHint(t, 12), /回收/)
})
test('敞口缺料不扣盖，暂停时让出配料位，重启后提示补料', () => {
  const s = installed()
  s.hands[0] = Object.assign(latte(), { milk: 0 })
  act(s, 11, 0)
  assert.equal(shakerLight(s, 11), 'reject')
  act(s, '压盖开关', 0)
  assert.equal(shakerLight(s, 11), 'idle')
  act(s, '压盖开关', 0)
  assert.match(shakerHint(s, 11), /鲜奶量不对/)
  assert.equal(s.shaker.feed[11], 5)
})

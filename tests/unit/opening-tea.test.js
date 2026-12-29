import { guide } from '../../src/guide.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, restore, tick } from '../../src/shop.js'
import { teaLitres } from '../../src/tea-stock.js'
import { staffAlert } from '../../src/staff.js'
import { openingLitres } from '../../src/opening-tea.js'
function prep(n = 5) {
  const s = fresh()
  s.money = 160
  s.book.office = { qty: n, take: n }
  for (const id of ['装备料屏', '请备料员', '店员备瓜', '烧水机']) act(s, id, 0)
  return s
}
const load = (s) => restore(JSON.parse(JSON.stringify(s)))
function until(s, p) {
  for (let i = 0; i < 500 && !p(); i++) tick(s, 0.1)
  assert.ok(p(), s.prepper.task)
}
test('首桶只按确认的预订，百杯先泡三升，缩成五杯后退干包再取两升', () => {
  let s = prep(100)
  const stock = teaLitres(s.leaves)
  assert.equal(openingLitres(s), 3)
  act(s, '开早首桶', 0)
  until(s, () => s.prepper.hands[0]?.litres === 3)
  act(s, '小叶接5', 0)
  s = load(s)
  until(s, () => s.brew)
  assert.equal(s.batch, 2000)
  assert.equal(teaLitres(s.leaves), stock - 2)
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  s = load(s)
  tick(s, 12)
  assert.equal(s.tea, 2000)
  assert.equal(s.ledger.flows.茶底, -200)
  assert.equal(s.prepper.liftOpening, undefined)
  assert.equal(s.prepper.firstLitres, 2)
})
test('不猜散单，未投茶时撤约、撤派或提前开门均退茶，已投后照常计时', () => {
  assert.equal(openingLitres(prep(1)), 0)
  for (const id of ['小叶接0', '开早首桶', '接单开关', '下架melon']) {
    const s = prep()
    const stock = teaLitres(s.leaves)
    act(s, '开早首桶', 0)
    until(s, () => s.prepper.hands[0]?.litres === 2)
    act(s, id, 0)
    tick(s, 20)
    assert.equal(s.ledger.flows.茶底, undefined, id)
    assert.equal(teaLitres(s.leaves), stock, id)
    assert.ok(!s.prepper.startTea)
  }
})
test('空架只提醒，右键授权叫货后亲自搬盒上架，提篮器接手，撤单不退已泡茶', () => {
  const s = prep()
  s.leaves.packets = 0
  act(s, '自动提篮', 0)
  act(s, '开早首桶', 0)
  tick(s, 10)
  assert.equal(s.leaves.eta, null)
  assert.match(staffAlert(s, s.prepper), /补茶包/)
  act(s, '店员管茶', 1)
  until(s, () => s.brew)
  assert.ok(s.prepper.teaShelved)
  act(s, '小叶接0', 0)
  tick(s, 12)
  assert.equal(s.tea, 2000)
  assert.equal(s.prepper.liftOpening, undefined)
  assert.equal(s.ledger.flows.茶底, -200)
})
test('老板先提篮后小禾不能重复提，也不接管老板下一锅', () => {
  const s = prep()
  act(s, '开早首桶', 0)
  until(s, () => s.brew)
  act(s, '请备料员', 0)
  tick(s, 9)
  assert.ok(s.steepedAt)
  act(s, '泡茶', 0)
  assert.equal(s.tea, 2000)
  assert.ok(!s.prepper.liftOpening)
  act(s, '请备料员', 0)
  tick(s, 10)
  assert.equal(s.ledger.flows.茶底, -200)
})
test('首桶派出后跟单带玩家并行备瓜，不抢茶包和提篮，员工休息能接手', () => {
  const s = prep()
  act(s, '开早首桶', 0)
  assert.equal(guide(s)[0], '取瓜')
  s.melon = 5
  s.fruitDates = Array(5).fill(200)
  until(s, () => s.prepper.hands[0]?.litres === 1)
  assert.match(guide(s)[1], /小禾/)
  until(s, () => s.steepedAt != null)
  assert.match(guide(s)[1], /小禾/)
  act(s, '请备料员', 0)
  assert.equal(guide(s)[0], '泡茶')
})

function service(n = 5) {
  const s = prep(n)
  for (const id of ['店员管茶', '接单开关', '接单开关', '开早首桶'])
    act(s, id, 0)
  assert.ok(s.prepper.handBrew)
  return s
}
test('营业手泡按未做签取茶，提篮途中读档、撤派后仍提完，茶渣只清一次', () => {
  let s = service()
  const initial = teaLitres(s.leaves)
  until(s, () => s.brew)
  assert.equal(s.prepper.refillLitres, 2)
  assert.equal(s.prepper.firstLitres, undefined)
  assert.match(act(s, '开早首桶', 0), /下一桶归你/)
  s = load(s)
  until(s, () => s.steepedAt != null)
  assert.ok(s.prepper.liftRefill)
  s = load(s)
  tick(s, 14)
  assert.equal(s.tea, 2000)
  assert.equal(teaLitres(s.leaves), initial - 2)
  assert.equal(s.ledger.flows.茶底, -200)
  assert.equal(s.prepper.teaWaste, 1)
  assert.equal(s.prepper.refillBatches, 1)
  assert.equal(s.prepper.liftRefill, undefined)
  assert.equal(s.prepper.handBrew, false)
})
test('有人先拿干茶或还有尾茶时不动手，途中客人取消就退回架上', () => {
  const s = service()
  const initial = teaLitres(s.leaves)
  act(s, '茶包', 0)
  tick(s, 10)
  assert.equal(s.prepper.hands[0], null)
  act(s, '茶包', 0)
  s.tea = 100
  s.teaDate = s.time + 90
  tick(s, 6)
  assert.equal(s.tea, 100)
  assert.equal(s.ledger.flows.茶底, undefined)
  s.tea = 0
  until(s, () => s.prepper.hands[0]?.litres === 2)
  s.book.queue[0].due = s.time + 0.01
  tick(s, 10)
  assert.equal(teaLitres(s.leaves), initial)
  assert.equal(s.prepper.hands[0], null)
  assert.equal(s.ledger.flows.茶底, undefined)
  assert.equal(s.ledger.missed, 5)
})
test('营业续泡无需预投仓，升级自动提篮后能脱手，装仓转交设备', () => {
  const s = service()
  act(s, '自动提篮', 0)
  until(s, () => s.brew)
  assert.ok(!s.prepper.liftRefill)
  tick(s, 12)
  assert.equal(s.tea, 2000)
  act(s, '装预投仓', 0)
  assert.ok(s.loader)
  assert.ok(!s.prepper.handBrew)
  assert.match(act(s, '开早首桶', 0), /预投仓/)
})
test('接手投茶后若员工停工，老板能提篮，员工复工不会碰下一批', () => {
  const s = service()
  until(s, () => s.brew)
  act(s, '请备料员', 0)
  tick(s, 9)
  assert.equal(guide(s)[0], '泡茶')
  act(s, '泡茶', 0)
  assert.equal(s.tea, 2000)
  assert.ok(!s.prepper.liftRefill)
  act(s, '请备料员', 0)
  tick(s, 10)
  assert.equal(s.prepper.refillBatches, 1)
})
test('水没开足能先取干茶，跟单不抢包。烧水机停补则退袋，恢复后再投', () => {
  const s = service(100)
  const stock = teaLitres(s.leaves)
  s.melon = 5
  s.fruitDates = Array(5).fill(200)
  assert.ok(!['小茶包', '茶包'].includes(guide(s)[0]))
  until(s, () => s.prepper.task === '续泡等水')
  assert.equal(s.prepper.hands[0].litres, 3)
  assert.ok(!s.brew)
  act(s, '补水开关', 0)
  tick(s, 3)
  assert.equal(teaLitres(s.leaves), stock)
  assert.ok(!s.brew)
  act(s, '补水开关', 0)
  until(s, () => s.brew)
  assert.equal(s.batch, 3000)
  assert.equal(s.ledger.flows.茶底, -300)
})

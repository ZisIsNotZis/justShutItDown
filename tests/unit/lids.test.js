import { lidHint } from '../../src/lids.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { cup } from '../../src/prep.js'
import { closingGuide } from '../../src/closing-guide.js'
const tea = () => ({ ...cup(), tea: 380 })
test('空茶杯、脏杯、过期杯、封好的杯和仍在放茶的杯子都不耗盖', () => {
  const s = fresh()
  s.clean.hands[0] = true
  assert.match(act(s, '封杯', 0), /洗手/)
  act(s, '清洗站', 0)
  act(s, '封杯', 0)
  s.open = true
  s.slots.splice(
    0,
    6,
    cup(),
    tea(),
    { ...tea(), tainted: true },
    { ...tea(), until: 0 },
    { ...tea(), lid: true },
    { ...tea(), stale: true },
  )
  for (let i = 0; i < 7; i++) act(s, i, 0)
  assert.equal(s.hands[0].count, 5)
  s.open = false
  act(s, 1, 0)
  const loaded = restore(structuredClone(s))
  assert.equal(loaded.hands[0].count, 4)
  assert.equal(closingGuide(loaded)[0], '封杯')
  assert.match(act(loaded, '打烊', 1), /剩盖/)
  act(loaded, '封杯', 0)
  assert.equal(loaded.hands[0], null)
})
test('同杯抢盖只扣一只，夹位封口启动摇茶，摇完后才可取走', () => {
  const s = room()
  s.money = 100
  act(s, '摇茶机', 0)
  s.slots[11] = { ...tea(), tea: 220, milk: 130 }
  const peer = (id) => command(s, 1, { id, h: 1 })
  peer('封杯')
  act(s, '封杯', 0)
  assert.match(peer(11), /夹杯/)
  assert.match(act(s, 11, 0), /夹具/)
  assert.equal(s.hands[0].count, 5)
  assert.equal(s.partner.hands[1].count, 4)
  tick(s, 1.1)
  act(s, 11, 1)
  assert.equal(s.hands[1].shakes, 4)
  for (let i = 3; i < 8; i++) {
    s.slots[i] = tea()
    act(s, i, 0)
    assert.ok(s.slots[i].lid)
  }
  assert.equal(s.hands[0], null)
})
test('半袋取两盖，扣完腾手，满袋不再拿，空手默认仍取五只', () => {
  let s = fresh()
  act(s, '打包袋', 0)
  for (let i = 3; i < 7; i++) {
    s.slots[i] = { ...tea(), lid: i < 5, label: { id: 1, n: i - 2 } }
    if (i < 5) act(s, i, 0)
  }
  act(s, '按袋取盖', 1)
  assert.equal(s.hands[1].count, 2)
  s = restore(structuredClone(s))
  for (let i = 5; i < 7; i++) {
    act(s, i, 1)
    act(s, i, 0)
  }
  assert.equal(s.hands[1], null)
  assert.equal(s.hands[0].cups.length, 4)
  assert.match(act(s, '按袋取盖', 1), /袋满/)
  act(s, '封杯', 1)
  assert.equal(s.hands[1].count, 5)
})
test('取袋装盖也要洗手，搭档搬走盖架后旧点击无效', () => {
  const s = room()
  s.positions[0].x = 0.2
  const take = () => command(s, 0, { id: '按袋取盖', h: 0, station: '右二' })
  s.clean.hands[0] = true
  assert.match(take(), /洗手/)
  s.clean.hands[0] = false
  const move = (id, slide) => command(s, 1, { id, move: true, h: 0, slide })
  move('封杯')
  assert.match(take(), /搬台/)
  move('右二', 1)
  move('右二')
  assert.match(take(), /挪过/)
  assert.equal(s.hands[0], null)
})
test('末袋按尚待交付杯数拿盖，取齐后腾手，不受其他订单和旧杯签总数影响', () => {
  for (const [qty, left] of [
    [2, 2],
    [99, 3],
    [100, 8],
  ]) {
    const s = fresh()
    act(s, '接单开关', 0)
    act(s, '接单开关', 0)
    const order = s.book.queue[0]
    Object.assign(order, { qty, left, admin: true })
    s.book.queue.unshift({ id: order.id + 1, qty: 1, left: 1 })
    act(s, '打包袋', 1)
    for (let i = 0; i < Math.min(4, left); i++)
      s.slots[3 + i] = {
        ...tea(),
        lid: i === 0,
        label: { id: order.id, n: qty - left + i + 1, qty },
      }
    act(s, 3, 1)
    const needed = Math.min(4, left) - 1
    assert.match(lidHint(s), new RegExp('Shift 取 ' + needed + ' 盖'))
    act(s, '按袋取盖', 0)
    assert.equal(s.hands[0].count, needed)
    for (let i = 0; i < needed; i++) {
      act(s, 4 + i, 0)
      act(s, 4 + i, 1)
    }
    assert.equal(s.hands[0], null)
    assert.match(act(s, '按袋取盖', 0), left < 4 ? /已装齐/ : /袋满/)
    assert.equal(s.hands[0], null)
    act(s, '封杯', 0)
    assert.equal(s.hands[0].count, 5)
  }
})
test('尾袋取齐后按实际取餐条件提示配管、补签或等客', () => {
  const s = fresh()
  const order = {
    id: 9,
    left: 2,
    qty: 2,
    riderAt: 0,
    straws: 2,
    sealRequired: true,
  }
  s.book.queue = [order]
  const bag = (s.hands[0] = {
    tool: '打包袋',
    cups: [1, 2].map((n) => ({ label: { id: 9, n } })),
  })
  assert.match(lidHint(s), /补 2 支吸管/)
  bag.straws = 2
  assert.match(act(s, '按袋取盖', 1), /压封签/)
  bag.sealed = true
  assert.match(lidHint(s), /等核袋/)
  delete order.riderAt
  order.pickupAt = s.time + 20
  assert.match(lidHint(s), /预订客还没到/)
  assert.equal(s.hands[1], null)
})

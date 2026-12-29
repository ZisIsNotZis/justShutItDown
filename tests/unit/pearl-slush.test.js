import { counter } from '../../tools/velvet-fixture.mjs'
import { finishPearls } from '../../src/simulate-prep.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import { act, tick, restore } from '../../src/shop.js'
import { pearlSlush } from '../../tools/pearl-velvet.mjs'
import { volume, recipe, errorFor } from '../../src/drinks.js'
import { guide } from '../../src/guide.js'
import { heldCupHints, receiverHint } from '../../src/held-cups.js'
import { cardText, quickReference } from '../../src/handbook.js'
import { iceTicket } from '../../src/ice-doser.js'
import { room, command } from '../../src/coop.js'

for (const seed of [6, 71])
  test('散客出签，三份冰入缸，趁转动铺珠，读档交付 ' + seed, () => {
    let s = pearlSlush(seed)
    const count = seed === 6 ? 1 : 2
    const o = s.book.queue[0]
    assert.equal(o.drink, 'pearlSlush')
    assert.equal(recipe(o).pearls, count)
    assert.equal(s.hands[0].tea, count === 1 ? 135 : 90)
    assert.equal(s.hands[0].ice, 3)
    const page = quickReference(s, '搅拌机')[0].key
    assert.equal(page, count === 1 ? 'pearlSlush' : 'doubleSlush')
    assert.match(JSON.stringify(cardText(page)), /三份冰/)
    assert.equal(guide(s)[0], '搅拌机')
    act(s, '搅拌机', 0)
    tick(s, 1)
    assert.equal(iceTicket(s, s.hands[0]), undefined)
    for (let n = count; n > 0; n--) {
      assert.equal(guide(s)[0], '珍珠锅')
      assert.match(heldCupHints(s).lines[0], new RegExp('还差珍珠 ' + n))
      act(s, '珍珠锅', 0)
      tick(s, 0.25)
    }
    act(s, 9, 0)
    assert.match(receiverHint(s, s.slots[9]), /等停稳/)
    s = restore(JSON.parse(JSON.stringify(s)))
    tick(s, 5)
    assert.match(receiverHint(s, s.slots[9]), /绿灯/)
    assert.equal(guide(s)[0], 9)
    act(s, 9, 0)
    act(s, '搅拌机', 0)
    tick(s, 1)
    assert.equal(volume(s.hands[0]), 470)
    assert.equal(s.hands[0].pearls, count)
    assert.equal(s.blender.contact, '果')
    assert.equal(s.kitchen.pot.left, 6 - count)
    assert.match(
      errorFor({ ...s.hands[0], lid: true }, o, s.hands[0].slushUntil),
      /化/,
    )
    act(s, '封杯', 0)
    act(s, '出餐', 0)
    assert.equal(s.ledger.flows.售茶, 1200 + count * 100)
    assert.equal(s.blender.register.hasSlush, true)
  })
test('搭档按签加冰会跳过冰沙接料杯，双珠底杯交接杯架自动接料', () => {
  const s = room(pearlSlush(71))
  act(s, '接杯架', 1)
  act(s, '搅拌机', 0)
  tick(s, 1)
  act(s, 8, 0)
  const use = (id) => command(s, 1, { id, h: 1 })
  use(8)
  assert.equal(iceTicket(s, s.partner.hands[1]), undefined)
  use('珍珠锅')
  tick(s, 0.3)
  use('珍珠锅')
  use('接杯架')
  tick(s, 6)
  assert.equal(s.blender.cup.pearls, 2)
  assert.equal(s.blender.cup.ice, 3)
  use('接杯架')
  use('封杯')
  use('出餐')
  assert.equal(s.served, 1)
})

for (const sprayer of [false, true])
  for (const stand of [false, true])
    test(
      '四杯珍珠冰沙右排暂存后按签接料，喷头' + sprayer + '，接杯架' + stand,
      () => {
        const s = counter()
        const use = (id, h = 0) => act(s, id, h)
        use('珍珠锅')
        for (let i = 0; i < 3; i++) {
          tick(s, 0.25)
          use('珍珠锅')
        }
        tick(s, 18)
        finishPearls(s)
        use('上架pearlSlush')
        s.money = 120
        if (sprayer) use('加装洗缸')
        if (stand) use('接杯架')
        s.book.people = {
          小区保安: {
            drink: 'pearlSlush',
            ice: true,
            sugar: 1,
            streak: 3,
            visits: 3,
            reservedFrom: 7,
            back: s.day,
          },
        }
        for (let id of ['接单开关', '接单开关', '打包袋', '甲位']) use(id)
        tick(s, 2)

        assert.equal(s.book.queue[0].qty, 4)
        const staged = []
        for (let i = 0; i < 230 && !s.served; i++) {
          const [id, line] = guide(s)
          if (
            id == null ||
            /等预订客|冲洗中|自动搅打中|等停机自动接杯|自动接料中/.test(line)
          ) {
            tick(s, 0.45)
            continue
          }
          const h = line.startsWith('右键') ? 1 : 0
          if ([10, 11, 12].includes(id) && s.hands[h])
            staged.push(s.hands[h].label.n)
          use(id, h)
          tick(s, s.open ? 135 / 80 : s.blender.flow ? 1 : 0.31)
        }
        assert.deepEqual(staged, [1, 2, 3])
        assert.equal(s.served, 4)
        assert.equal(s.kitchen.pot.left, 2)
        assert.equal(s.ice.bin, 0)
        assert.equal(s.ledger.flows.售茶, 5200)
        assert.equal(s.ledger.errors, 0)
        assert.equal(s.ledger.autoRinses ?? 0, sprayer ? 4 : 0)
      },
    )

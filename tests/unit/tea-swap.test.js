import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { guide } from '../../src/guide.js'
import { clipId } from '../../src/labels.js'
import { request, teaSwap } from '../../src/guests.js'
import { prepDemand } from '../../src/prep-screen.js'
import { cycleDaily } from '../../src/daily-limit.js'
import { liveAccount } from '../../src/live-account.js'

function visit(n = 3) {
  const s = fresh()
  s.book.locals = n
  for (const id of ['下架melon', '上架blackMilk', '上架blackPearl'])
    act(s, id, 0)
  s.book.remaining = { blackMilk: 1, blackPearl: 1, latte: 1, boba: 1 }
  s.book.milkLimit = 1
  s.book.pearlLimit = 2
  act(s, '接单开关', 0)
  tick(s, 30)
  act(s, '接单开关', 0)
  s.tea = 500
  s.teaDate = 200
  return s
}

for (const [n, drink, price, pearls] of [
  [3, 'latte', 900, 0],
  [4, 'boba', 1000, 1],
  [6, 'boba', 1100, 2],
]) {
  test('红茶未好换茉莉，读档沿新签制作和收款 · ' + price, () => {
    let s = visit(n)
    const { id, due, guest, ice, sugar, drink: old } = s.book.queue[0]
    const clip = clipId(s.printer.roll[0])
    assert.match(request(s, s.book.queue[0]), /换茉莉/)
    assert.equal(s.book.remaining[old], 0)
    assert.match(act(s, '换茶' + id, 0), /少收/)
    assert.equal(s.book.remaining[old], 1)
    assert.equal(s.book.remaining[drink], 0)
    assert.equal(s.book.milkLimit, 0)
    assert.equal(s.book.pearlLimit, 2 - pearls)
    assert.equal(prepDemand(s).black ?? 0, 0)
    assert.equal(prepDemand(s).tea, pearls === 2 ? 180 : 220)
    s = restore(JSON.parse(JSON.stringify(s)))
    tick(s, 0.3)
    assert.equal(s.book.queue[0].due, due)
    assert.match(act(s, clip, 0), /有变/)
    assert.equal(s.printer.roll.length, 1)
    const l = s.printer.roll[0]
    assert.deepEqual(
      [l.id, l.drink, l.ice, l.sugar, l.amended],
      [id, drink, ice, sugar, true],
    )
    assert.equal(liveAccount(s).changedTea, 1)
    assert.ok(!liveAccount(s).swapsSold)
    let last
    while (s.time < due && !s.served) {
      const [where, line] = guide(s)
      if (/等绿灯|等三格|盯住|浸泡中|冲洗中|等珍珠/.test(line)) tick(s, 0.12)
      else {
        last = act(s, where ?? '摇匀', +/右键|按住 E/.test(line))
        tick(s, 0.3)
      }
    }
    assert.equal(s.served, 1, last)
    assert.equal(liveAccount(s).swapsSold, 1)
    assert.equal(s.ledger.flows.售茶, price)
    assert.equal(s.book.people[guest].drink, drink)
    assert.match(s.book.reviews[0].reason, /少一块/)
  })
}
test('已取签、原汤够用、下架、限售和茉莉过期都撤回请求，确认不改旧单', () => {
  for (const change of [
    (s) => {
      act(s, '标签机', 0)
      act(s, '标签机', 0)
    },
    (s) => (s.blackPot = { ml: 250, until: 100 }),
    (s) => act(s, '下架latte', 0),
    (s) => (s.book.remaining.latte = 0),
    (s) => (s.teaDate = s.time),
    (s) => (s.tea = 219),
  ]) {
    const s = visit()
    change(s)
    assert.ok(!teaSwap(s, s.book.queue[0]))
    assert.match(act(s, '换茶1', 0), /有变/)
    assert.equal(s.book.queue[0].drink, 'blackMilk')
  }
})
test('限额重设后不退旧名额，两席只能由到窗者改一次，搭档先取签则保留红茶', () => {
  for (const take of [false, true]) {
    const s = room(visit())
    cycleDaily(s, 'blackMilk', 0)
    const swap = () => command(s, 0, { id: '换茶1', h: 0 })
    assert.match(swap(), /到窗口/)
    s.positions[0].x = 3.75
    s.positions[1].x = -1.7
    if (take) command(s, 1, { id: '标签机', h: 0 })
    else assert.match(swap(), /换茉莉/)
    assert.match(swap(), /有变/)
    assert.equal(s.book.remaining.blackMilk, 1)
    assert.equal(s.book.remaining.latte, take ? 1 : 0)
    assert.equal(s.book.queue[0].drink, take ? 'blackMilk' : 'latte')
  }
})

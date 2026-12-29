import { closingGuide } from '../../src/closing-guide.js'
import { fill, rindHint, binTask } from '../../src/waste.js'
import { command, room } from '../../src/coop.js'
import { slicePeriod, citrusIntent } from '../../src/citrus-prep.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { act, fresh, restore, tick } from '../../src/shop.js'
import { volume, ingredientError, canTopUp } from '../../src/drinks.js'
import { prepDemand } from '../../src/prep-screen.js'
import { guide } from '../../src/guide.js'
function order() {
  const s = fresh()
  s.book.locals = 2
  act(s, '下架melon', 0)
  act(s, '上架lemon', 0)
  act(s, '接单开关', 0)
  tick(s, 27)
  act(s, '接单开关', 0)
  assert.equal(s.book.queue[0].drink, 'lemon')
  return s
}
test('柠檬按包核算，冰块和两个落点都影响交付，读档保留进度', () => {
  let s = order()
  assert.equal(prepDemand(s).lemon, 1)
  for (const id of ['取杯', '标签机', '柠檬片', '柠檬片', '暴锤']) act(s, id, 0)
  assert.equal(s.ledger.flows.柠檬片, -120)
  assert.equal(s.hands[0].hits, 0)
  for (const id of ['加冰', '暴锤', '暴锤', '暴锤']) act(s, id, 0)
  s = restore(JSON.parse(JSON.stringify(s)))
  const c = s.hands[0]
  assert.equal(c.juice, 2)
  assert.equal(volume(c), 115)
  assert.match(ingredientError(c, c.label), /捶皮/)
  assert.ok(canTopUp(c, c.label))
  assert.ok(!canTopUp(c, { drink: 'melon' }))
  for (let i = 0; i < 3; i++) act(s, '捶皮', 0)
  assert.equal(c.zest, 2)
  assert.equal(c.hits, 4)
  assert.match(ingredientError(c, c.label), /茶量/)
  act(s, '倒掉', 0)
  assert.equal(s.ledger.wasteLemon, 1)
})
test('柠檬片装不下时不会扣钱，旧档默认不卖', () => {
  const s = fresh()
  delete s.book.off.lemon
  restore(s)
  assert.equal(s.book.off.lemon, true)
  act(s, '上架lemon', 0)
  act(s, '取杯', 0)
  s.hands[0].tea = 450
  act(s, '柠檬片', 0)
  assert.ok(!s.hands[0].lemon)
  assert.ok(!s.ledger.flows.柠檬片)
})
test('只按出杯提示可完成柠檬茶', () => {
  const s = order()
  for (let i = 0; i < 600 && !s.served; i++) {
    const [id, l] = guide(s)
    if (!/等绿灯|等三格|浸泡中|盯住|冲洗中|等奶糖出料/.test(l))
      act(s, id ?? '摇匀', /右键|按住 E/.test(l) ? 1 : 0)
    tick(s, 0.2)
  }
  assert.equal(s.ledger.flows.售茶, 800)
})

function slice(s) {
  for (let i = 0; i < 7; i++) {
    act(s, i ? '续切柠檬' : '切柠檬', 0)
    tick(s, slicePeriod)
  }
}
test('切片冷盘最多三颗，长按不会多买，按首刀到期顺序夹片且不更新保质期', () => {
  const s = order()
  const first = s.time
  for (let i = 0; i < 3; i++) slice(s)
  act(s, '续切柠檬', 0)
  act(s, '切柠檬', 0)
  assert.equal(s.citrus.ready.length, 3)
  assert.equal(s.ledger.flows.净柠檬, -240)
  act(s, '取杯', 1)
  act(s, '柠檬片', 1)
  act(s, '柠檬片', 1)
  assert.equal(s.hands[1].until, first + 240)
  assert.equal(s.citrus.ready.length, 2)
  assert.equal(s.ledger.flows.柠檬片, undefined)
  s.time = s.citrus.ready[0].until
  act(s, '取杯', 0)
  act(s, '柠檬片', 0)
  assert.ok(!s.hands[0].lemon)
  act(s, '倒掉', 0)
  act(s, '清洗站', 0)
  act(s, '切柠檬', 0)
  assert.equal(s.citrus.ready.length, 1)
  assert.equal(s.ledger.wasteLemon, 1)
  assert.equal(s.ledger.flows.净柠檬, -240)
})
test('切一半和已入盘都不能跨日出售，脏手不能操作', () => {
  const s = order()
  s.clean.hands[0] = true
  assert.match(act(s, '切柠檬', 0), /洗手/)
  s.clean.hands[0] = false
  slice(s)
  act(s, '切柠檬', 0)
  s.phase = 'closed'
  act(s, '次日', 0)
  act(s, '取杯', 1)
  act(s, '柠檬片', 1)
  assert.ok(!s.hands[1].lemon)
  act(s, '切柠檬', 0)
  assert.equal(s.ledger.wasteLemon, 2)
  assert.ok(s.clean.hands[0])
  assert.equal(s.citrus.ready.length, 0)
  assert.ok(!s.citrus.fruit)
})
test('两人共用一把刀，同一时刻不能重复落刀，远处不能续切', () => {
  const s = room(order())
  const press = (seat, id = '切柠檬') => command(s, seat, { id, h: 0 })
  press(0)
  assert.match(press(1, '续切柠檬'), /太远/)
  s.positions[1].x = -1.6
  press(1)
  assert.equal(s.citrus.fruit.n, 1)
  for (let i = 1; i < 7; i++) {
    tick(s, slicePeriod)
    press(i % 2, '续切柠檬')
  }
  tick(s, slicePeriod)
  press(1, '续切柠檬')
  assert.equal(s.ledger.flows.净柠檬, -80)
  assert.equal(s.citrus.ready.length, 1)
  assert.ok(!s.citrus.fruit)
})
test('满桶保留过期片，换袋后只清过期两颗，读档送后场不重复记损耗', () => {
  let s = order()
  slice(s)
  slice(s)
  slice(s)
  s.time = s.citrus.ready[1].until
  s.bin.tea = 11
  assert.match(act(s, '切柠檬', 0), /先扎袋/)
  assert.equal(s.citrus.ready.length, 3)
  assert.equal(fill(s.bin), 11)
  assert.equal(s.ledger.wasteLemon || 0, 0)
  assert.ok(!s.clean.hands[0])
  act(s, '扎袋', 1)
  act(s, '切柠檬', 0)
  assert.equal(s.citrus.ready.length, 1)
  assert.equal(s.bin.lemons, 2)
  assert.equal(fill(s.bin), 2)
  assert.equal(s.ledger.wasteLemon, 2)
  act(s, '厨余桶', 1)
  s.time += 151
  assert.match(rindHint(s), /废柠檬/)
  assert.ok(binTask(s))
  act(s, '扎袋', 0)
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.equal(s.hands[0].lemons, 2)
  assert.equal(rindHint(s), '')
  act(s, '厨余桶', 0)
  assert.equal(s.ledger.trash.lemons, 2)
  assert.equal(s.ledger.trash.tea, 11)
  assert.equal(s.ledger.wasteLemon, 2)
  assert.ok(!binTask(s))
})
test('撤盘只弃一整份和一颗半切，冲洗中读档可并行清运，留筐次日重洗', () => {
  let s = fresh()
  s.citrusStock = { place: 'rack', dayWashed: 1, through: 2, count: 4 }
  slice(s)
  act(s, '切柠檬', 0)
  assert.match(act(s, '打烊', 0), /撤盘冲洗/)
  s.bin.tea = 11
  assert.equal(closingGuide(s)[0], '扎袋')
  assert.match(act(s, '撤盘冲洗', 0), /先扎袋/)
  assert.equal(s.citrus.fruit.n, 1)
  for (const id of ['扎袋', '厨余桶', '清洗站']) act(s, id, 0)
  assert.equal(closingGuide(s)[0], '撤盘冲洗')
  act(s, '撤盘冲洗', 0)
  tick(s, 1)
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.match(act(s, '切柠檬', 1), /冲洗中/)
  assert.equal(s.citrusStock.count, 2)
  for (const id of ['扎袋', '厨余桶', '清洗站']) {
    assert.equal(closingGuide(s)[0], id)
    act(s, id, 0)
  }
  assert.match(act(s, '打烊', 0), /等刀盘/)
  tick(s, 2.1)
  assert.equal(closingGuide(s)[0], '打烊')
  act(s, '打烊', 0)
  assert.equal(s.phase, 'closed')
  assert.equal(s.ledger.wasteLemon, 2)
  assert.equal(s.ledger.trash.lemons, 2)
  act(s, '次日', 0)
  assert.equal(s.day, 2)
  assert.match(act(s, '切柠檬', 0), /隔夜重洗/)
  assert.equal(s.citrusStock.count, 2)
})
test('接单或欠单时保留切片，联机撤盘校验距离并且只记一次损耗', () => {
  const s = room(order())
  slice(s)
  assert.match(act(s, '撤盘冲洗', 0), /交齐/)
  s.book.queue = []
  s.book.accepting = true
  assert.match(act(s, '撤盘冲洗', 0), /停单/)
  s.book.accepting = false
  const rinse = (seat) => command(s, seat, { id: '撤盘冲洗', h: 0 })
  s.positions[1].x = 3
  assert.match(rinse(1), /太远/)
  s.positions[1].x = -1.25
  rinse(1)
  assert.match(rinse(0), /冲洗中/)
  assert.equal(s.bin.lemons, 1)
  assert.equal(s.ledger.wasteLemon, 1)
})
test('双席夹最后一份，迟到的夹子不自动拆包；急拆仍校验距离', () => {
  const s = room(order())
  slice(s)
  act(s, '取杯', 0)
  act(s, '取杯', 1)
  s.partner.hands[0] = s.hands[1]
  s.hands[1] = null
  const grab = { id: citrusIntent(s, false), h: 0 }
  const rush = { id: '急拆柠檬', h: 0 }
  assert.match(command(s, 1, rush), /太远/)
  s.positions[0].x = -1.65
  s.positions[1].x = -1
  assert.match(command(s, 0, grab), /自切七片/)
  assert.match(command(s, 1, grab), /没有扣款/)
  assert.equal(s.ledger.flows.柠檬片, undefined)
  assert.ok(!s.partner.hands[0].lemon)
  assert.match(command(s, 1, rush), /拆包/)
  assert.equal(s.ledger.flows.柠檬片, -120)
})
test('切片途中点夹子不误买，急单拆包保留半颗进度和期限', () => {
  const s = order()
  act(s, '切柠檬', 0)
  act(s, '取杯', 1)
  const first = { ...s.citrus.fruit }
  assert.match(act(s, citrusIntent(s, false), 1), /续切.*Shift/)
  assert.equal(s.ledger.flows.柠檬片, undefined)
  assert.match(act(s, citrusIntent(s, true), 1), /拆包/)
  assert.deepEqual(s.citrus.fruit, first)
})

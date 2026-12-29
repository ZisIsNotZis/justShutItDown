import { trackPlaces } from '../../src/occupancy.js'
import { handover } from '../../tools/mixed-sugar.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { act, fresh, tick } from '../../src/shop.js'
import { command, room } from '../../src/coop.js'
import { guide } from '../../src/guide.js'
import { packSave, unpackSave } from '../../src/saves.js'
import { prepareFive } from '../../src/simulate-prep.js'
import { rindWarning, linerHint, collectionHint } from '../../src/waste.js'

function shift() {
  const s = fresh()
  prepareFive(s)
  act(s, '请备料员', 0)
  return s
}

test('双手占用让小禾送一次厨余，暂停等复工，读档后先腾茶渣再清皮', () => {
  let s = shift()
  s.bin.tea = 11
  for (const h of [0, 1]) act(s, '取杯', h)
  const cups = structuredClone(s.hands)
  assert.match(act(s, '喊清运', 0), /这趟/)
  assert.match(act(s, '喊清运', 1), /听见/)
  act(s, 3, 0)
  act(s, '请备料员', 0)
  tick(s, 10)
  assert.equal(s.bin.tea, 11)

  act(s, '请备料员', 0)
  act(s, 3, 0)
  tick(s, 2)
  s = unpackSave(packSave(s))
  tick(s, 45)
  assert.deepEqual(s.ledger.trash, { bags: 2, tea: 11, peels: 1 })
  assert.deepEqual(s.hands, cups)
  assert.equal(s.prepper.collection, undefined)
  assert.deepEqual(s.prepper.dirty, [false, false])
  assert.ok(!s.prepper.autoClean)
  s.prep.rinds = 4
  tick(s, 20)
  assert.equal(s.prep.rinds, 4)
})
test('搭档抢先扎袋，喊话不追到新袋；玩家先清皮，指令跟到桶里', () => {
  const s = room(shift())
  const peer = (id) => command(s, 1, { id, h: 1 })
  peer('喊清运')
  act(s, '清果皮', 0)
  assert.deepEqual(s.prepper.collection, { rinds: false, bin: true })
  peer('扎袋')
  s.bin.tea = 1
  tick(s, 22)
  assert.equal(s.bin.tea, 1)
  assert.ok(!s.prepper.collection)
  assert.equal(s.partner.hands[1].peels, 1)
  assert.equal(s.prepper.trashBags, undefined)
})
test('跟单引导半切瓜腾满桶、清皮、送袋、洗手，回到砧板', () => {
  const s = fresh()
  s.boiler.on = true
  s.prep.rinds = 4
  s.bin.tea = 6
  s.prep.board = { cuts: 1, until: 200 }
  for (const target of [
    '扎袋',
    '厨余桶',
    '清洗站',
    '清果皮',
    '扎袋',
    '厨余桶',
    '清洗站',
  ]) {
    const [id, text] = guide(s)
    assert.equal(id, target, text)
    act(s, id, text.includes('右键') ? 1 : 0)
  }
  assert.equal(guide(s)[0], '切瓜')
  assert.deepEqual(s.ledger.trash, { bags: 2, peels: 4, tea: 6 })
})
test('洗手优先于重新开门，前台满桶湿茶包送后场，开阀时仍先关阀', () => {
  const s = fresh()
  s.served = 1
  s.leaves.spent = true
  s.bin.tea = 12
  act(s, '取茶渣', 1)
  assert.equal(guide(s)[0], '厨余桶')
  act(s, '厨余桶', 1)
  assert.equal(guide(s)[0], '清洗站')
  act(s, '清洗站', 1)
  assert.equal(guide(s)[0], '接单开关')
  s.prep.rinds = 1
  s.prep.rindAt = 0
  tick(s, rindWarning)
  s.open = true
  assert.equal(guide(s)[0], '茶阀')
  s.open = false
  assert.equal(guide(s)[0], '扎袋')
})

test('脏手碰敞口杯指向回收，拿封杯先寄放再洗手，保留成品', () => {
  for (const lid of [true, false]) {
    const s = fresh()
    act(s, '取杯', 0)
    if (lid) act(s, '封杯', 0)
    act(s, 4, 0)
    s.clean.hands[1] = true
    act(s, 4, 1)
    const [target, text] = guide(s)
    assert.match(text, /右键/)
    if (lid) assert.equal(typeof target, 'number')
    else assert.equal(target, '倒掉')
    act(s, target, 1)
    assert.equal(guide(s)[0], '清洗站')
    act(s, '清洗站', 1)
    assert.equal(s.clean.hands[1], false)
    if (lid) assert.ok(s.slots[target].lid)
    else assert.equal(s.ledger.cupWaste.empty, 1)
  }
})

test('清皮后搭档替小禾扎袋，人员不追着新投进来的茶渣跑', () => {
  const s = room(shift())
  act(s, '喊清运', 0)
  for (let n = 0; s.prep.rinds && n < 50; n++) tick(s, 0.1)
  assert.equal(s.bin.peels, 1)
  command(s, 1, { id: '扎袋', h: 0 })
  s.bin.tea = 1
  tick(s, 25)
  assert.equal(s.bin.tea, 1)
  assert.equal(s.prepper.dirty[0], false)
  assert.equal(s.prepper.collection, undefined)
  assert.equal(s.prepper.trashBags, undefined)
})
test('单独一份废柠檬也能喊小禾扎袋送后场', () => {
  const s = shift()
  s.prep.rinds = 0
  s.citrus = { ready: [{ n: 7, day: s.day, until: s.time }] }
  act(s, '切柠檬', 0)
  assert.equal(s.bin.lemons, 1)
  act(s, '喊清运', 1)
  tick(s, 45)
  assert.equal(s.ledger.trash.lemons, 1)
  assert.equal(s.ledger.trash.bags, 1)
  assert.equal(s.ledger.wasteLemon, 1)
  assert.equal(s.prepper.dirty[0], false)
})
test('只请阿满，临时清运过档，休息仍须送完袋洗手再打烊', () => {
  let s = fresh()
  act(s, '请店员', 0)
  s.prep.rinds = 3
  assert.match(act(s, '喊清运', 0), /阿满/)
  for (let i = 0; i < 130 && !s.staff.hands[0]; i++) tick(s, 0.1)
  assert.equal(s.staff.hands[0].tool, '厨余袋')
  assert.ok(s.staff.dirty[0])
  act(s, '请店员', 0)
  s = unpackSave(packSave(s))
  tick(s, 18)
  assert.equal(s.ledger.staffTrash, 1)
  assert.equal(s.ledger.trash.bags, 1)
  assert.deepEqual(s.staff.dirty, [false, false])
  assert.ok(!s.staff.active)
})
test('两人在岗默认小禾，搭档抢先扎袋后阿满不追新袋', () => {
  const s = fresh()
  s.money = 80
  act(s, '请店员', 0)
  act(s, '请备料员', 0)
  s.bin.tea = 1
  assert.match(act(s, '喊清运', 0), /小禾/)
  act(s, '扎袋', 0)
  act(s, '请备料员', 1)
  s.bin.tea = 1
  assert.match(act(s, '喊清运', 1), /阿满/)
  act(s, '扎袋', 1)
  s.bin.tea = 1
  tick(s, 15)
  assert.equal(s.bin.tea, 1)
  assert.ok(!s.staff.collection)
})
test('交完手里的奶茶再清运，洗手后才取下一杯', () => {
  const s = handover()
  act(s, '店员奶糖', 0)
  s.prep.rinds = 2
  for (let i = 0; i < 60 && !s.staff.hands.some(Boolean); i++) tick(s, 0.1)
  assert.ok(s.staff.hands.some((c) => c?.label))
  assert.match(act(s, '喊清运', 0), /手上的/)
  let handled = false
  for (let i = 0; i < 400 && s.staff.served < 2; i++) {
    tick(s, 0.1)
    if (s.staff.dirty.some(Boolean)) {
      handled = true
      assert.equal(s.staff.served, 1)
      assert.ok(!s.staff.hands.some((c) => c?.label))
    }
  }
  assert.ok(handled)
  assert.equal(s.ledger.staffTrash, 1)
  assert.equal(s.staff.served, 2)
})
test('再切一颗就要分袋，小禾趁空把瓜皮和茶渣合送，回来洗手', () => {
  const s = shift()
  s.bin.tea = 8
  assert.equal(linerHint(s), '')
  s.bin.tea++
  assert.match(linerHint(s), /两趟/)
  act(s, '店员清皮', 0)
  tick(s, 30)
  assert.deepEqual(s.ledger.trash, { bags: 1, tea: 9, peels: 1 })
  assert.equal(linerHint(s), '')
  assert.deepEqual(s.prepper.dirty, [false, false])
})
test('皮桶还剩一格就提醒，未派常清不擅自离岗，来不及合袋时提醒先扎袋', () => {
  const s = shift()
  s.prep.rinds = 3
  assert.match(linerHint(s), /皮桶就满/)
  tick(s, 15)
  assert.equal(s.prep.rinds, 3)
  s.bin.tea = 7
  assert.match(linerHint(s), /先扎袋/)
  act(s, '店员清皮', 0)
  tick(s, 8)
  assert.equal(s.prep.rinds, 3)
  assert.equal(s.bin.tea, 7)
})

test('小禾歇班时阿满只接剩下的皮，半路存档后各送各袋、各洗各手', () => {
  let s = shift()
  s.money = 100
  act(s, '请店员', 0)
  s.bin.tea = 11
  act(s, '喊清运', 0)
  for (let n = 0; n < 120 && !s.prepper.hands[0]; n++) tick(s, 0.1)
  const bag = s.prepper.hands[0]
  assert.equal(bag?.tool, '厨余袋')
  act(s, '请备料员', 0)
  assert.match(collectionHint(s), /G 让阿满接手/)
  assert.match(act(s, '喊清运', 0), /阿满.*剩下/)
  assert.equal(s.prepper.hands[0], bag)
  assert.deepEqual(s.staff.collection, { rinds: true, bin: false })
  s = unpackSave(packSave(s))
  tick(s, 45)
  assert.deepEqual(s.ledger.trash, { bags: 2, tea: 11, peels: 1 })
  for (const w of [s.staff, s.prepper])
    assert.deepEqual(w.dirty, [false, false])
})

test('阿满临时歇班，小禾常清能接走旧请求', () => {
  const s = shift()
  s.money = 100
  for (const id of [
    '请备料员',
    '请店员',
    '喊清运',
    '请店员',
    '请备料员',
    '店员清皮',
  ])
    act(s, id, 0)
  assert.ok(s.staff.collection)
  tick(s, 45)
  assert.equal(s.ledger.trash.peels, 1)
  assert.equal(s.ledger.staffTrash || 0, 0)
  assert.ok(!s.staff.collection)
})

test('双席旧指令不能改派清运或拿走同量新袋、新皮', () => {
  const s = room(shift())
  const guard = trackPlaces()
  s.bin.tea = 1
  const old = guard.snapshot(s)
  const send = (id, snap = old) => {
    const data = { id, h: 0, revision: snap[id] }
    return guard.apply(s, data, 1, () => command(s, 1, data))
  }
  act(s, '请备料员', 0)
  assert.match(send('喊清运'), /情况已变/)
  send('清果皮')
  assert.equal(s.prep.rinds, 0)
  send('扎袋')
  assert.equal(s.bin.tea, 0)
  s.bin.tea = 1
  s.prep.rinds = 1
  assert.match(send('扎袋'), /袋子已换/)
  assert.match(send('清果皮'), /皮桶已清/)
})

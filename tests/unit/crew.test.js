import { packSave, unpackSave } from '../../src/saves.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import { act, fresh, restore, tick } from '../../src/shop.js'
import { storedPortions } from '../../src/melon.js'
import { line } from '../../tools/sim/simulate-line.mjs'
import { clearance } from '../../src/aisle.js'

test('只请小禾也能洗切，暂停和读档不重收工资，现金不够不能再请阿满', () => {
  const s = fresh()
  for (const id of ['请备料员', '接单开关', '接单开关', '请备料员'])
    act(s, id, 0)
  tick(s, 2)
  assert.equal(s.supply.stock, 2)
  assert.equal(s.money, 6)
  act(s, '请店员', 0)
  assert.equal(s.staff, null)
  act(s, '请备料员', 0)
  tick(s, 1.2)
  assert.equal(s.prepper.hands[0]?.tool, '整瓜')
  const t = restore(JSON.parse(JSON.stringify(s)))
  tick(t, 11)
  assert.equal(t.melon, 5)
  assert.equal(t.supply.stock, 1)
  assert.equal(t.money, 1)
  assert.equal(t.prepper.fruitLoaded, 1)
  assert.equal(t.ledger.flows.工资, -2400)
})
test('阿满手里已有净瓜时换人，等上板再交接，只有一颗进砧板', () => {
  const s = fresh()
  s.money = 80
  for (const id of ['请店员', '店员备瓜', '接单开关', '接单开关']) act(s, id, 0)
  tick(s, 8.2)
  assert.equal(s.staff.hands[0]?.washed, true)
  act(s, '请备料员', 1)
  for (let i = 0; i < 120; i++) {
    tick(s, 0.1)
    assert.ok(
      Math.hypot(s.staff.x - s.prepper.x, s.staff.z - s.prepper.z) >=
        clearance - 1e-6,
    )
  }
  assert.equal(s.staff.fruitLoaded, 1)
  assert.equal(s.prepper.fruitLoaded, undefined)
  assert.equal(s.prep.finished, 1)
  assert.equal(s.supply.stock, 1)
  assert.equal(s.ledger.flows.工资, -4800)
})
test('小禾送瓜占盒和库存，归盒后能结算，隔天不自动续雇', () => {
  const s = fresh()
  s.layout.加瓜 = '后台'
  s.prep.catchDates = [90, 90, 90, 90, 90]
  act(s, '请备料员', 0)
  act(s, '店员补瓜', 0)
  tick(s, 2)
  assert.equal(s.prepper.hands[0]?.count, 5)
  assert.equal(storedPortions(s), 5)
  assert.match(act(s, '接瓜盒', 0), /端走/)
  assert.match(act(s, '打烊', 0), /小禾/)
  tick(s, 10)
  assert.equal(s.melon, 5)
  act(s, '打烊', 0)
  assert.equal(s.phase, 'closed')
  assert.deepEqual(s.history[0].prepper, { loaded: 0, moved: 5 })
  assert.equal(s.history[0].staffCups, null)
  act(s, '次日', 0)
  assert.equal(s.prepper, undefined)
  assert.equal(s.ledger.flows.工资, undefined)
})
test('双员工百杯从相同团单预收款出发，核对份数、工资、交付与现金', () => {
  const results = []
  for (const cutter of [false, true]) {
    const shifts = []
    for (const role of ['玩家', '阿满', '小禾']) {
      const specialist = role === '小禾'
      const { s, ...stats } = line({
        rolling: true,
        cutter,
        specialist,
        staffPrep: role !== '玩家',
        advance: true,
      })
      const d = s.history[0]
      assert.equal(d.cups, 100)
      assert.equal(d.wasteFruit, 0)
      assert.equal(d.flows.工资, specialist ? -4800 : -2400)
      assert.equal(d.advance.applied, d.advance.received)
      assert.equal(s.phase, 'closed')
      if (specialist) assert.equal(d.prepper.loaded, 20)
      shifts.push(s.money)
      results.push(
        [
          role,
          cutter,
          stats.seconds.toFixed(1),
          stats.actions,
          stats.walked.toFixed(1),
          stats.staffMetres.toFixed(1),
          stats.prepMetres?.toFixed(1),
          s.money,
        ].join(' '),
      )
    }
    assert.equal(shifts[0], shifts[1])
    assert.equal(shifts[0] - 24, shifts[2])
  }
  console.log(results)
})
test('双员工备份恢复两只独立时钟，缺失时钟的备份拒绝载入', () => {
  const s = fresh()
  s.money = 60
  act(s, '请备料员', 0)
  tick(s, 0.037)
  act(s, '请店员', 1)
  const t = unpackSave(packSave(s))
  tick(t, 0.08)
  assert.equal(t.staff.next, s.staff.next)
  assert.ok(t.prepper.next > s.prepper.next)
  delete s.prepper.next
  assert.throws(() => unpackSave(packSave(s)), /员工记录/)
})

function cleanupShift(tea = 0) {
  const s = fresh()
  s.prep.rinds = 4
  s.bin.tea = tea
  act(s, '请备料员', 0)
  act(s, '店员清皮', 0)
  return s
}
test('皮桶四颗，厨余已占五格，先另外送茶渣再回来，洗自己的手', () => {
  const s = cleanupShift(5)
  s.clean.hands[1] = true
  tick(s, 35)
  assert.deepEqual(s.ledger.trash, { tea: 5, peels: 4, bags: 2 })
  assert.equal(s.prepper.trashBags, 2)
  assert.deepEqual(s.clean.hands, [false, true])
  assert.deepEqual(s.prepper.dirty, [false, false])
})
test('后场堵住时提袋等人，暂停、读档仍送完洗手，不开下一袋', () => {
  let s = cleanupShift(4)
  tick(s, 10, { x: 3.25, z: 2.24 })
  assert.equal(s.prepper.hands[0]?.count, 12)
  assert.equal(s.prepper.task, '借过一下！')
  act(s, '请备料员', 0)
  s = restore(JSON.parse(JSON.stringify(s)))
  s.prep.rinds = 4
  tick(s, 20)
  assert.equal(s.prepper.dirty[0], false)
  assert.equal(s.prep.rinds, 4)
  assert.deepEqual(s.ledger.trash, { tea: 4, peels: 4, bags: 1 })
})
test('玩家抢先扎袋，小禾空手洗净，厨余只入账一次', () => {
  const s = cleanupShift()
  for (let i = 0; i < 60 && s.prep.rinds; i++) tick(s, 0.1)
  assert.equal(s.bin.peels, 4)
  act(s, '扎袋', 0)
  tick(s, 16)
  assert.equal(s.prepper.dirty[0], false)
  assert.equal(s.hands[0].count, 8)
  act(s, '厨余桶', 0)
  assert.deepEqual(s.ledger.trash, { tea: 0, peels: 4, bags: 1 })
})
test('小禾兼职清皮，百杯手切和机切都送完五袋，减少老板往返', () => {
  for (const cutter of [false, true]) {
    const config = { rolling: true, specialist: true, cutter }
    const manual = line(config)
    const delegated = line({ ...config, cleaner: true })
    assert.deepEqual(delegated.s.ledger.trash, { bags: 5, peels: 20, tea: 10 })
    assert.equal(delegated.s.ledger.prepper.bags, 5)
    assert.equal(delegated.s.ledger.prepper.wipes, 5)
    assert.equal(delegated.s.money, manual.s.money)
    assert.ok(delegated.walked < manual.walked - 60)
    assert.ok(delegated.prepMetres > manual.prepMetres + 60)
  }
})

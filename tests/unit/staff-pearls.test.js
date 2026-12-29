import { beforeOpening } from '../../tools/warm-boba-fixture.mjs'
import { guide } from '../../src/guide.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { examples, warmStudent } from '../../tools/pearl-lesson-fixture.mjs'
import { act, tick, restore } from '../../src/shop.js'
import { resetStations } from '../../src/simulate-prep.js'
import { canStage } from '../../src/staff.js'
import { room, command } from '../../src/coop.js'
import { pearlDeadline } from '../../src/drinks.js'
const reload = (s) => restore(JSON.parse(JSON.stringify(s)))
function teach(double = false) {
  const s = examples(double)
  act(s, '珍珠锅', 1)
  if (double) act(s, '珍珠锅', 1)
  act(s, '店员奶糖', 1)
  assert.ok(s.staff.portionDuty)
  return s
}
test('没学过不接杯，错茶、少一勺、脏手不能示范，学一勺不会两勺', () => {
  const s = examples(true)
  tick(s, 3)
  assert.ok(s.slots[9])
  act(s, '珍珠锅', 1)
  act(s, '店员奶糖', 1)
  assert.ok(!s.pearlLessons)
  act(s, '珍珠锅', 1)
  s.hands[1].tea = 50
  act(s, '店员奶糖', 1)
  assert.ok(!s.pearlLessons)
  s.hands[1].tea = 180
  s.clean.hands[1] = true
  act(s, '店员奶糖', 1)
  assert.ok(!s.pearlLessons)
  s.clean.hands[1] = false
  s.pearlLessons = teach().pearlLessons
  s.staff.portionDuty = true
  tick(s, 6)
  assert.ok(s.slots[9])
})
test('两杯只补缺口，独占勺，中途读档不重复扣锅', () => {
  for (const double of [false, true]) {
    let s = teach(double)
    act(s, '店员奶糖', 1)
    assert.deepEqual(s.ledger.portionLessons, [double ? 2 : 1])
    act(s, 8, 1)
    s.staff.assignment = 3
    for (
      let i = 0;
      i < 100 && !(s.staff.task === '舀珍珠' && s.staff.progress >= 3);
      i++
    )
      tick(s, 0.1)
    assert.equal(s.staff.task, '舀珍珠')
    assert.equal(s.staff.hands.filter(Boolean).length, 1)
    assert.ok(s.staff.back)
    const left = s.kitchen.pot.left
    act(s, '珍珠锅', 0)
    act(s, '清锅', 0)
    assert.equal(s.kitchen.pot.left, left)
    assert.equal(s.hands[0], null)
    s = reload(s)
    tick(s, 26)
    assert.equal(s.staff.served, 2)
    assert.equal(s.ledger.staffPearls, double ? 2 : 1)
    assert.equal(s.kitchen.pot.left, double ? 2 : 4)
  }
})
test('余量不足、玩家拿勺、收回分工都不引导交杯', () => {
  for (const block of [
    (s) => (s.kitchen.pot.left = 1),
    (s) => act(s, '珍珠锅', 0),
    (s) => act(s, '店员珍珠', 0),
  ]) {
    const s = teach(true)
    block(s)
    assert.equal(canStage(s, s.slots[9], s.book.queue[1]), false)
    tick(s, 7)
    assert.ok(s.slots[9])
    assert.ok(!s.ledger.staffPearls)
  }
})
test('闭店后保留学过的份量，按原班续聘', () => {
  let s = teach()
  act(s, 8, 1)
  tick(s, 26)
  if (s.book.accepting) act(s, '接单开关', 0)
  tick(s, 245)
  act(s, '清锅', 0)
  resetStations(s)
  act(s, '打烊', 0)
  assert.ok(s.history[0]?.roster.staff.portionDuty, s.msg)
  act(s, '次日', 0)
  s = reload(s)
  act(s, '请店员', 1)
  assert.equal(s.pearlLessons[1].day, 1)
  assert.ok(s.staff.portionDuty)
})
test('联机搭档先拿勺，阿满留杯等归还；轮到阿满时搭档不能再拿', () => {
  const s = room(teach())
  s.positions[1].x = 1.62
  const use = (id) => command(s, 1, { id, h: 0 })
  use('珍珠锅')
  assert.equal(s.partner.hands[0]?.tool, '珍珠勺')
  tick(s, 4)
  assert.ok(s.slots[9])
  s.positions[1].x = 0
  use('清洗站')
  assert.equal(s.partner.hands[0], null)
  for (
    let i = 0;
    i < 100 && !(s.staff.task === '舀珍珠' && s.staff.progress >= 3);
    i++
  )
    tick(s, 0.1)
  assert.equal(s.staff.task, '舀珍珠')
  s.positions[1].x = 1.62
  assert.match(use('珍珠锅'), /勺/)
  assert.equal(s.partner.hands[0], null)
  tick(s, 16)
  assert.equal(s.ledger.staffPearls, 1)
  assert.equal(s.kitchen.pot.left, 3)
})
test('茶能等到预约取件，锅里的珍珠不行，不能让员工先加', () => {
  const s = teach()
  const o = s.book.queue[1]
  s.staff.bagging = true
  o.pickupAt = pearlDeadline(s.kitchen.pot) + 3
  s.slots[9].until = o.pickupAt + 60
  assert.equal(canStage(s, s.slots[9], o), false)
  s.kitchen.pot.end += 30
  assert.equal(canStage(s, s.slots[9], o), true)
})
test('普通单右排交杯，撤掉珍珠分工后不再提示交半成品', () => {
  const s = teach()
  s.book.queue.shift()
  act(s, '接单开关', 0)
  act(s, 8, 1)
  act(s, 9, 0)
  assert.equal(guide(s)[0], 9)
  act(s, '店员珍珠', 1)
  assert.notEqual(guide(s)[0], 9)
})

test('锅空盒里有料，员工在高架取，舀到一半禁止洗盒、端走、读档重复出料', () => {
  let s = teach()
  act(s, '珍珠盒', 0)
  tick(s, 0.6)
  act(s, '清锅', 0)
  for (
    let i = 0;
    i < 120 && !(s.staff.target === '珍珠盒' && s.staff.progress >= 3);
    i++
  )
    tick(s, 0.1)
  assert.equal(s.staff.target, '珍珠盒')
  assert.equal(s.staff.x, 2.25)
  assert.match(act(s, '洗珍珠盒', 0), /收勺/)
  act(s, 8, 1)
  assert.match(act(s, '端珠盒', 0), /阿满正在用勺/)
  act(s, 8, 1)
  s = reload(s)
  tick(s, 20)
  assert.equal(s.staff.served, 1)
  assert.equal(s.ledger.staffTrayPearls, 1)
  assert.equal(s.kitchen.tray.left, 0)
  assert.equal(s.kitchen.pot.left, 0)
})
test('双份同锅分装可合用，异锅余一份时不抢杯', () => {
  for (const separate of [false, true]) {
    const s = teach(true)
    s.kitchen.pot.left = 2
    act(s, '珍珠盒', 0)
    tick(s, 0.6)
    if (separate) s.kitchen.pot.end += 1
    tick(s, 24)
    assert.equal(s.staff.served, separate ? 0 : 1)
    assert.equal(s.kitchen.tray.left, Number(separate))
    assert.equal(s.kitchen.pot.left, Number(separate))
    if (separate) assert.ok(s.slots[9])
  }
})
test('先用短期盒，预约来不及改选锅', () => {
  for (const late of [true, false]) {
    const s = teach()
    act(s, '珍珠盒', 0)
    tick(s, 0.6)
    s.kitchen.pot.end += 20
    if (late) {
      s.staff.bagging = true
      const o = s.book.queue[1]
      o.pickupAt = pearlDeadline(s.kitchen.tray) + 3
      s.slots[9].until = o.pickupAt + 60
      o.items[2].ice = s.slots[9].label.ice = false
    }
    tick(s, 12)
    assert.equal(s.kitchen.tray.left, Number(late))
    assert.equal(s.kitchen.pot.left, late ? 3 : 4)
  }
})
test('盒在搭档手上，即使他已洗勺，阿满也要等放回架上', () => {
  const s = room(teach())
  act(s, '珍珠盒', 0)
  tick(s, 0.6)
  act(s, '清锅', 0)
  const use = (id, h) => command(s, 1, { id, h })
  s.positions[1].x = 2.25
  use('端珠盒', 0)
  assert.equal(s.partner.hands[0]?.tool, '端珠盒')
  s.positions[1].x = 0
  use('清洗站', 1)
  assert.equal(s.partner.hands[1], null)
  tick(s, 4)
  assert.ok(s.slots[9])
  assert.equal(s.kitchen.tray.left, 1)
  s.positions[1].x = 2.25
  use('端珠盒', 0)
  tick(s, 19)
  assert.equal(s.ledger.staffTrayPearls, 1)
  assert.equal(s.staff.served, 1)
})
test('已舀一次的双份杯保留原锅信息，换锅后不再自动补旧杯', () => {
  const s = teach(true)
  act(s, 9, 0)
  act(s, '珍珠锅', 0)
  act(s, 9, 0)
  assert.equal(s.slots[9].pearlCatch.end, s.kitchen.pot.end)
  s.kitchen.pot.end += 1
  const saved = reload(s)
  tick(saved, 8)
  assert.equal(saved.slots[9].pearls, 1)
  assert.equal(saved.kitchen.pot.left, 3)
})
test('玩家跟单双份先找够量的同批来源，不从只剩一勺的旧盒起手', () => {
  const s = examples(true)
  s.book.queue.shift()
  act(s, '接单开关', 0)
  act(s, '鲜奶', 1)
  act(s, '糖泵', 1)
  act(s, '糖泵', 1)
  s.kitchen.tray = { stage: 'ready', left: 1, end: 20 }
  assert.equal(guide(s)[0], '珍珠锅')
  act(s, '珍珠锅', 1)
  assert.equal(guide(s)[0], '珍珠锅')
  act(s, '珍珠锅', 1)
  assert.equal(s.kitchen.tray.left, 1)
  assert.equal(s.hands[1].pearls, 2)
})
test('人手做双份能先收尾料，换锅补第二勺不延长首勺期限', () => {
  const s = examples(true)
  s.book.queue.shift()
  act(s, '接单开关', 0)
  act(s, '鲜奶', 1)
  act(s, '糖泵', 1)
  act(s, '糖泵', 1)
  s.kitchen.pot = { stage: 'ready', left: 1, end: s.time - 210 }
  const first = pearlDeadline(s.kitchen.pot)
  assert.equal(guide(s)[0], '珍珠锅')
  act(s, '珍珠锅', 1)
  assert.equal(s.kitchen.pot.stage, 'dirty')
  s.kitchen.pot = { stage: 'ready', left: 6, end: 26 }
  assert.equal(guide(s)[0], '珍珠锅')
  act(s, '珍珠锅', 1)
  assert.equal(s.hands[1].until, first)
  assert.equal(s.hands[1].pearls, 2)
})

test('一勺样杯迁移到珍珠西瓜鲜奶茶，等瓜捣透再接手，锤裂的不接', () => {
  const s = teach()
  const c = s.slots[9]
  c.label.drink = s.book.queue[1].items[2].drink = 'pearlPink'
  Object.assign(c, { fruit: true, hits: 3, tea: 105 })
  tick(s, 3)
  assert.equal(s.slots[9], c)
  assert.equal(s.kitchen.pot.left, 5)
  c.hits++
  const damaged = reload(s)
  damaged.slots[9].burstPearls = true
  damaged.slots[9].pearls = 1
  tick(damaged, 15)
  assert.ok(damaged.slots[9])
  assert.equal(damaged.staff.served, 0)
  tick(s, 15)
  assert.equal(s.staff.served, 1)
  assert.equal(c.shakes, 4)
  assert.equal(c.pearls, 1)
  assert.equal(s.kitchen.pot.left, 4)
})

test('冷杯课迁移到热饮，阀右取杯补珠，读档后归垫加热、接杯、交付', () => {
  for (const pre of [0, 1]) {
    let s = warmStudent()
    if (pre) act(s, '珍珠锅', 0)
    const before = s.kitchen.pot.left
    assert.equal(guide(s)[0], 2)
    act(s, 2, 0)
    assert.match(guide(s)[1], /阿满去补/)
    for (let i = 0; i < 120 && !s.ledger.staffPearls; i++) tick(s, 0.1)
    assert.ok(s.staff.warmPrep)
    assert.equal(s.staff.hands[1].pearls, pre + 1)
    s = reload(s)
    for (let i = 0; i < 120 && !s.slots[2]; i++) tick(s, 0.1)
    assert.equal(s.slots[2].pearls, 2)
    assert.equal(s.slots[2].lid, false)
    assert.equal(s.served, 0)
    assert.equal(s.kitchen.pot.left, before - 2 + pre)
    s = reload(s)
    tick(s, 18)
    assert.equal(s.staff.served, 1)
    assert.equal(s.ledger.flows.售茶, 700)
    assert.equal(s.ledger.staffPearls, 2 - pre)
    assert.equal(s.ledger.errors, 0)
  }
})

test('热饮示范必须真实舀足，没学、没派、错误茶量、缺料都留给店主', () => {
  const s = warmStudent()
  delete s.pearlLessons
  act(s, '珍珠锅', 0)
  act(s, '店员奶糖', 0)
  assert.ok(!s.pearlLessons)
  act(s, '珍珠锅', 0)
  act(s, '店员奶糖', 0)
  assert.ok(s.pearlLessons[2])
  for (const change of [
    (s) => delete s.pearlLessons,
    (s) => (s.staff.nearTap = false),
    (s) => (s.staff.portionDuty = false),
    (s) => delete s.wings,
    (s) => (s.hands[0].tea = 170),
    (s) => (s.hands[0].coolAt = s.time + 35),
    (s) => (s.kitchen.pot.left = 1),
  ]) {
    const w = warmStudent()
    change(w)
    act(w, 2, 0)
    tick(w, 12)
    assert.ok(w.slots[2])
    assert.ok(!w.ledger.staffPearls)
  }
})

test('中途撤派仍完成手中热饮，原垫被占不换杯，腾位后再加热', () => {
  const s = warmStudent()
  act(s, 2, 0)
  tick(s, 4)
  assert.ok(s.staff.warmPrep)
  act(s, '店员珍珠', 0)
  act(s, '取杯', 0)
  const other = s.hands[0]
  act(s, 2, 0)
  tick(s, 6)
  assert.equal(s.slots[2], other)
  assert.match(s.staff.task, /腾阀右/)
  assert.equal(guide(s)[0], 2)
  assert.match(guide(s)[1], /腾阀右热垫/)
  act(s, 2, 0)
  tick(s, 20)
  assert.equal(s.served, 1)
  assert.equal(s.ledger.staffPearls, 2)
  assert.equal(s.hands[0], other)
})

test('暖珠鲜奶茶单份和双份都先备奶糖茶，员工按签舀够后才在原垫旋杯', () => {
  for (const double of [false, true]) {
    const s = beforeOpening(double)
    const use = (id) => act(s, id, 0)
    s.money = 150
    s.pearlLessons = teach(double).pearlLessons
    for (const id of [
      '双热垫',
      '请店员',
      '店员珍珠',
      '阀旁接杯',
      '上架warmBoba',
      '接单开关',
      '限售warmBoba',
    ])
      use(id)
    tick(s, 27)
    use('接单开关')
    use('取杯')
    use('标签机')
    assert.equal(guide(s)[0], '鲜奶')
    act(s, '鲜奶', 1)
    use('鲜奶')
    use('糖泵')
    if (!double) use('糖泵')
    use(1)
    use('茶阀')
    tick(s, (double ? 150 : 195) / 80)
    use('茶阀')
    use(1)
    assert.equal(guide(s)[0], 2)
    const cup = s.hands[0]
    use(2)
    tick(s, 30)
    assert.equal(cup.heatMix, 1)
    assert.equal(s.staff.served, 1)
    assert.equal(s.ledger.staffWarmLoads, 1)
    assert.equal(s.ledger.staffPearls, double ? 2 : 1)
    assert.equal(s.ledger.flows.售茶, double ? 1200 : 1100)
  }
})

test('热垫升温前就会过期的料不接，短期盒让给能赶上的冷杯', () => {
  const s = warmStudent()
  const pot = s.kitchen.pot
  const tray = (s.kitchen.tray = { ...pot, left: 2 })
  tray.end -= pearlDeadline(tray) - s.time - 4
  const old = s.hands[0].until
  s.hands[0].until = s.time + 4
  act(s, 2, 0)
  tick(s, 1)
  assert.notEqual(s.staff.task, '接杯')
  s.slots[2].until = old
  tick(s, 1)
  assert.equal(s.staff.task, '接杯')
  tick(s, 20)
  assert.equal(tray.left, 2)
  assert.equal(pot.left, 4)
  assert.equal(s.served, 1)
})

test('阿满端着热饮去后场时双份只剩一勺，归垫不虚报完成', () => {
  const s = warmStudent()
  s.kitchen.pot.left = 2
  act(s, 2, 0)
  for (let i = 0; i < 60 && !s.staff.warmPrep; i++) tick(s, 0.1)
  assert.ok(s.staff.warmPrep)
  act(s, '取杯', 0)
  act(s, '珍珠锅', 0)
  assert.equal(s.hands[0].pearls, 1)
  tick(s, 12)
  assert.equal(s.kitchen.pot.left, 1)
  assert.equal(s.slots[2]?.tea, 320)
  assert.ok(!s.slots[2].pearls)
  assert.ok(!s.ledger.staffWarmLoads)
  assert.ok(!s.ledger.staffPearls)
  assert.ok(!s.staff.warmPrep)
})

test('十二杯冷热混单连续接力，阿满回程期间能贴下一杯，不堵热垫', async () => {
  const { warmRelay } = await import('../../tools/sim/simulate-warm-relay.mjs')
  for (const pace of [0.3, 0.5, 0.7]) {
    for (const milk of [false, true]) {
      const base = warmRelay(milk, false, pace)
      const relay = warmRelay(milk, true, pace)
      assert.equal(base.served, 12)
      assert.equal(relay.served, 12)
      assert.ok(relay.loads && relay.parallel)
      assert.ok(relay.actions < base.actions)
    }
  }
})

test('最后一勺后空手开第二锅，只为已打印的同单需求抢时间', async () => {
  const { warmRelay } = await import('../../tools/sim/simulate-warm-relay.mjs')
  let snapshot
  const run = warmRelay(true, true, 0.3, (s, id, line) => {
    if (!snapshot && id === '珍珠锅' && line.includes('下一签'))
      snapshot = structuredClone(s)
  })
  assert.equal(run.served, 12)
  assert.ok(snapshot.hands.some((c) => c?.pearls === 2))
  const hint = (s) => guide(s, undefined, undefined, true, true)[1]
  assert.match(hint(snapshot), /右键.*先开锅/)
  for (const change of [
    (s) => (s.dry.count = 0),
    (s) => (s.boiler.litres = 0),
    (s) => (s.boiler.on = false),
    (s) => s.printer.roll.forEach((l) => (l.at = s.time + 10)),
  ]) {
    const s = structuredClone(snapshot)
    change(s)
    assert.doesNotMatch(hint(s), /下一签/)
  }
})

test('尾签在手且阿满有积杯就分头封袋，留足排上珍珠并避让同袋位', async () => {
  const { warmRelay } = await import('../../tools/sim/simulate-warm-relay.mjs')
  let scoop, bag, packed
  const result = warmRelay(true, true, 0.3, (s, id, line) => {
    if (s.hands[0]?.label?.n !== 12) return
    if (id === '珍珠锅') scoop ??= structuredClone(s)
    if (line.includes('阿满正在甲位放袋')) bag ??= structuredClone(s)
    if (line.includes('把封杯装进甲位')) packed = true
  })
  assert.equal(result.served, 12)
  assert.ok(packed)
  const hint = (s) => guide(s, undefined, undefined, true, true)
  assert.equal(hint(scoop)[0], '珍珠锅')
  assert.ok(Number.isInteger(guide(scoop)[0]))
  for (const change of [
    (s) => (s.kitchen.pot.left = 1),
    (s) => Object.assign(s.staff, { task: '舀珍珠', progress: 0.2 }),
    (s) => (s.book.queue[0].pickupAt = s.time + 10),
  ]) {
    const s = structuredClone(scoop)
    change(s)
    assert.notEqual(hint(s)[0], '珍珠锅')
  }
  assert.equal(hint(bag)[0], null)
  bag.staff.target = '乙位'
  assert.equal(hint(bag)[0], '打包袋')
})

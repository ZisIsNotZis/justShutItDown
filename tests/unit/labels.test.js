import { heatWater } from '../../src/simulate-prep.js'
import { prepareFive } from '../../src/simulate-prep.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { act, fresh, tick, restore } from '../../src/shop.js'
import { morning } from '../../src/orders.js'
import { install } from '../../src/labels.js'
function hundred() {
  const s = fresh()
  s.book.queue = []
  s.book.visits = 5
  s.book.contracts = 2
  install(s)
  morning(s)
  act(s, '接单开关', 0)
  return s
}
function check(s) {
  const outstanding = s.printer.roll
    .concat(
      ...[...s.slots, ...s.hands, ...Object.values(s.bays)].map(
        (item) =>
          item?.cups?.map((c) => c.label) ??
          item?.strip ??
          (item?.label ? [item.label] : []),
      ),
    )
    .filter((l) => !l.void)
  assert.equal(
    new Set(outstanding.map((l) => l.id + '-' + l.n)).size,
    outstanding.length,
  )
  assert.equal(
    outstanding.length,
    s.book.queue.reduce((n, o) => n + o.left, 0),
  )
}
test('未出纸无法撕签，半条存档恢复后分配不重号', () => {
  let s = hundred()
  act(s, '标签机', 0)
  assert.equal(s.hands[0], null)
  tick(s, 0.35)
  act(s, '标签机', 0)
  assert.equal(s.hands[0].count, 2)
  act(s, '取杯', 1)
  act(s, 3, 1)
  act(s, 3, 0)
  act(s, 3, 0)
  assert.equal(s.hands[0].count, 1)
  s = restore(JSON.parse(JSON.stringify(s)))
  check(s)
  act(s, '标签机', 0)
  tick(s, 16)
  assert.equal(s.printer.roll.length, 99)
  assert.equal(s.printer.roll[0].n, 2)
  check(s)
})
test('作废标签留在手里和杯上，揭签不会复活订单', () => {
  const s = hundred()
  tick(s, 1)
  act(s, '标签机', 0)
  act(s, '取杯', 1)
  act(s, 3, 1)
  act(s, 3, 0)
  tick(s, 2900)
  assert.ok(s.slots[3].label.void)
  assert.ok(s.hands[0].strip.every((l) => l.void))
  check(s)
  act(s, '标签机', 0)
  act(s, 3, 1)
  act(s, '标签机', 1)
  assert.equal(s.printer.roll.length, 0)
  assert.equal(s.hands[0], null)
  assert.equal(s.hands[1].label, undefined)
})
test('未贴签不能收款，揭下、误丢后按原杯号补印', () => {
  const s = fresh()
  act(s, '接单开关', 0)
  tick(s, 1)
  s.hands[1] = { tea: 300, ice: true, fruit: true, hits: 4, lid: true }
  act(s, '出餐', 1)
  assert.equal(s.money, 30)
  act(s, '标签机', 1)
  act(s, '标签机', 1)
  check(s)
  tick(s, 0.2)
  act(s, '标签机', 1)
  act(s, '倒掉', 1)
  check(s)
  assert.equal(s.printer.roll[0].n, 1)
})
function runHundred(
  preorder,
  packed = false,
  mechanize = false,
  overlap = false,
  prepDuringBrew = false,
  pitcher = false,
  staffTea = false,
) {
  const count = mechanize === '计件联动'
  const linked = count || mechanize === '联动'
  let staged = 0,
    deliveries = 0
  let s = hundred()
  if (staffTea) {
    s.money += 108
    for (const id of [
      '自动提篮',
      '装预投仓',
      '请备料员',
      '店员备瓜',
      '店员管茶',
    ])
      act(s, id, 0)
  }
  if (staffTea === '补架') act(s, '店员管茶', 1)
  heatWater(s)
  const numbers = []
  for (let batch = 0; batch < 20; batch++) {
    if (batch === 8 && staffTea !== '补架') act(s, '订茶', 0)
    if (batch === 10 && staffTea !== '补架') {
      act(s, '收茶', 0)
      act(s, '茶包', 0)
    }
    if (staffTea) {
      for (let k = 0; k < 200 && !s.tea; k++) tick(s, 0.1)
      assert.ok(
        s.tea,
        '断茶第' +
          batch +
          '排 ' +
          JSON.stringify([s.prepper, s.loader, s.leaves]),
      )
    } else if (!s.tea) {
      act(s, '茶包', 0)
      act(s, '泡茶', 0)
      if (!prepDuringBrew) {
        tick(s, 8)
        act(s, '泡茶', 0)
      }
    }
    if (preorder === 'bulk') {
      if ([1, 7, 13].includes(batch)) {
        act(s, '订三箱', 0)
        assert.equal(s.supply.crates, 3)
      }
    } else if (preorder && batch % 2 === 1 && batch < 19) act(s, '订瓜', 0)
    if (s.clean.rod && s.time + 40 >= s.clean.rodUntil) {
      act(s, '捣棒', 0)
      act(s, '清洗站', 0)
    }
    if (count && batch === 5) {
      const result = act(s, '计件器', 0)
      assert.ok(s.counterInstalled, result)
    }
    if (mechanize && batch === 4) {
      act(s, '五杯锤', 0)
      assert.ok(s.press)
    }
    if (s.press?.dirtyUntil && s.time + 20 >= s.press.dirtyUntil)
      act(s, '洗锤头', 0)
    if (pitcher && batch === 2) {
      act(s, '大口阀', 0)
      assert.ok(s.jug)
    }
    // The last cup may sit across batches until the next four-cup bag fills.
    if (s.jug && s.jug.dock.until < s.time + (mechanize && pitcher ? 65 : 25)) {
      act(s, '壶座', 0)
      act(s, '清洗站', 0)
      tick(s, 2.4)
      act(s, '取净壶', 0)
      act(s, '壶座', 0)
    }
    const jugStart = s.time
    if (s.jug && pitcher === '并行') {
      act(s, '大口阀', 0)
      assert.ok(s.jug.running)
    }
    prepareFive(s)
    act(s, '五连杯', 0)
    act(s, '瓜盆', 1)
    for (let i = 3; i < 8; i++) {
      act(s, i, 0)
      act(s, i, 1)
    }
    act(s, '瓜盆', 1)
    act(s, '标签机', 0)
    if (s.jug && pitcher === '并行') {
      const wait = 6 - (s.time - jugStart)
      assert.ok(wait >= 0)
      tick(s, wait)
      if (s.jug.running) act(s, '大口阀', 1)
    }
    if (!s.press) act(s, '捣棒', 1)
    for (let i = 3; i < 8; i++) {
      act(s, i, 0)
      numbers.push(s.slots[i].label.n)
      if (!s.press && (!overlap || i === 3))
        for (let j = 0; j < 4; j++) {
          act(s, i, 1)
          tick(s, 0.24)
        }
    }
    if (linked && batch === 8) {
      act(s, '联动泵', 0)
      assert.ok(s.press.pump)
    }
    if (s.press?.pump) {
      act(s, '联动泵', 1)
      tick(s, 15.06)
      assert.equal(s.press.filled, 5)
      assert.equal(s.press.stage, 'idle')
    } else if (s.press) {
      act(s, '五杯锤', 1)
      tick(s, 1.53)
      assert.equal(s.slots[3].hits, 4)
    } else act(s, '捣棒', 1)
    if (prepDuringBrew && !s.tea) {
      tick(s, s.brew)
      act(s, '泡茶', 0)
      assert.equal(s.tea, 3000)
    }
    if (!staffTea && s.leaves.spent) {
      act(s, '取茶渣', 0)
      act(s, '倒掉', 0)
      act(s, '清洗站', 0)
    }
    if (s.jug && !s.press?.pump) {
      if (pitcher !== '并行') {
        act(s, '大口阀', 0)
        tick(s, 6)
        if (s.jug.running) act(s, '大口阀', 0)
      }
      act(s, '壶座', 0)
      assert.ok(
        Math.abs(s.hands[0]?.tea - 1500) < 1e-6,
        '第 ' +
          batch +
          ' 批 ' +
          JSON.stringify([s.jug, s.hands, s.tea, s.spill]),
      )
      for (let i = 3; i < 8; i++) {
        while (s.press?.next != null && s.press.index <= i)
          tick(s, s.press.next - s.time + 1e-7)
        for (let n = 0; n < 13; n++) {
          const dt = n === 12 ? 0.05 : 0.1
          tick(s, dt)
          act(s, '分茶' + i, 0, dt)
        }
        assert.ok(Math.abs(s.slots[i].tea - 300) < 1e-6)
      }
      act(s, '壶座', 0)
    }
    if (batch === 9) s = restore(JSON.parse(JSON.stringify(s)))
    for (let i = 3; i < 8; i++) {
      if (s.jug) act(s, i, 1)
      else {
        act(s, i, 0)
        act(s, 1, 0)
        act(s, '茶阀', 0)
        if (overlap && !s.press && i < 7) {
          act(s, '捣棒', 1)
          for (let j = 0; j < 4; j++) {
            act(s, i + 1, 1)
            tick(s, 0.24)
          }
          act(s, '捣棒', 1)
          tick(s, 3.75 - 4 * 0.24)
        } else tick(s, 3.75)
        act(s, '茶阀', 0)
        act(s, 1, 1)
      }
      if (!s.ice.bin) {
        act(s, '制冰机', 0)
        act(s, '加冰', 0)
      }
      act(s, '加冰', 1)
      act(s, '封杯', 1)
      if (packed) {
        act(s, 8 + staged++, 1)
        if (staged === 4) {
          act(s, '打包袋', 1)
          for (let pad = 8; pad < 12; pad++) {
            act(s, pad, 1)
            check(s)
          }
          if (packed === '取餐台') {
            const key = deliveries % 2 ? '乙位' : '甲位'
            assert.equal(s.bays[key], null)
            act(s, key, 1)
            assert.equal(s.bays[key].cups.length, 4)
          } else act(s, '窗口', 1)
          deliveries++
          staged = 0
        }
      } else {
        act(s, '出餐', 1)
        deliveries++
      }
      check(s)
    }
  }
  assert.deepEqual(
    numbers,
    Array.from({ length: 100 }, (_, i) => i + 1),
  )
  if (packed === '取餐台') {
    // The per-cup tap spends 15 s filling the last bag, so the prior
    // pickup is already settled. Pitcher batches place both bags together.
    if (pitcher) {
      assert.equal(s.served, 92)
      tick(s, 3)
    }
    assert.equal(s.served, 96)
    tick(s, 3)
    assert.equal(s.ledger.groups[1].bags, 25)
    assert.equal(s.ledger.groups[1].paid, 100)
    assert.ok(Object.values(s.bays).every((b) => !b))
  }
  assert.equal(s.served, 100)
  assert.equal(s.book.contracts, 3)
  assert.equal(s.tea + s.spill + s.melon, 0)
  assert.equal(s.ledger.spilled, 0)
  assert.equal(s.supply.received, 9)
  assert.equal(s.ledger.flows.订瓜, -7200)
  assert.equal(s.supply.eta, null)
  assert.equal(deliveries, packed ? 25 : 100)
  assert.equal(
    s.money,
    (packed ? 581.75 : 588) -
      (mechanize ? 88 : 0) -
      (pitcher ? 28 : 0) -
      (linked ? 68 : 0) -
      (count ? 18 : 0),
  )
  if (count) {
    const log = s.ledger.machineLog
    assert.deepEqual(log.rows.五杯锤, { touched: 75, sold: 75 })
    assert.deepEqual(log.rows.联动泵, { touched: 60, sold: 60 })
    assert.equal(log.sold, 75)
  }
  if (staffTea) {
    if (staffTea === '补架') {
      assert.equal(s.prepper.teaShelved, 15)
      assert.equal(s.leaves.eta, null)
      assert.equal(s.leaves.dockBags, undefined)
    } else assert.ok(s.prepper.walked < 150)
    assert.equal(s.prepper.teaLoaded, 30)
    assert.equal(s.prepper.teaWaste, 10)
    assert.equal(s.ledger.trash.tea, 10)
    assert.equal(s.ledger.preloaded.batches, 10)
    assert.equal(s.leaves.packets, 0)
    assert.ok(!s.loader.packet)
    console.log(
      '小禾管茶，百杯装仓升数、送渣次数、走动米数、结清时刻',
      s.prepper.teaLoaded,
      s.prepper.teaWaste,
      s.prepper.walked,
      s.time,
    )
  }
  if (mechanize) assert.equal(s.press.count, 320)
  if (packed) assert.equal(s.ledger.flows.打包袋, -625)
  return s.time
}
test('百杯同工序只改变采购时机，九箱提前订货可覆盖配送时间', () => {
  const late = runHundred(false)
  const early = runHundred(true)
  assert.ok(Math.abs(late - early - 162) < 1e-6)
  console.log(
    '模拟时钟（秒） 缺货后订',
    late.toFixed(1),
    '提前订',
    early.toFixed(1),
  )
})

test('百杯分二十五袋，跨批次暂存、读档，封袋前逐杯查签，袋费共六元二角五分', () => {
  runHundred(true, true)
})

test('从三十元开局，用前四批收入购买五杯锤，余十六批边接茶边锤', () => {
  const manual = runHundred(true, true)
  const sequentialStart = runHundred(true, true, true)
  const machine = runHundred(true, true, true, true)
  assert.ok(machine < sequentialStart)
  console.log('前四批串行再换机', sequentialStart.toFixed(2))
  const skilled = runHundred(true, true, false, true)
  assert.ok(skilled < machine)
  console.log('手捣并行', skilled.toFixed(2))
  console.log('先捣后接', manual.toFixed(2), '边捣边接', machine.toFixed(2))
  assert.ok(machine < manual)
})

test('百杯同样先捣后接，浸泡时切瓜捣瓜，手工提篮不必守着茶桶', () => {
  const serial = runHundred(true, true)
  const parallel = runHundred(true, true, false, false, true)
  assert.ok(parallel < serial)
  console.log(
    '浸泡时备瓜',
    parallel.toFixed(2),
    '节省等待',
    (serial - parallel).toFixed(2),
  )
})
test('两种并行策略共用同一段浸泡时间，不能把各自的节时相加', () => {
  const base = runHundred(true, true)
  const prep = runHundred(true, true, false, false, true)
  const pour = runHundred(true, true, false, true)
  const both = runHundred(true, true, false, true, true)
  const assisted = runHundred(true, true, true, true, true)
  assert.ok(both < Math.min(prep, pour))
  assert.ok(base - both < base - prep + (base - pour))
  console.log(
    '浸泡备瓜兼放茶捣瓜',
    both.toFixed(2),
    '换机',
    assisted.toFixed(2),
  )
})

test('百杯前十杯回款买壶，余九十杯分十八壶，对照先捣后接和洗瓜时接壶', () => {
  const base = runHundred(true, true)
  const serial = runHundred(true, true, false, false, false, '串行')
  const overlap = runHundred(true, true, false, false, false, '并行')
  console.log('百杯逐杯/整壶/洗瓜接壶', base, serial, overlap)
  assert.ok(overlap < serial && serial < base)
})

test('冷机百杯、分壶接茶和两位交替收袋，末两袋依次结清', () => {
  const direct = runHundred(true, true, false, false, false, '并行')
  const staged = runHundred(true, '取餐台', false, false, false, '并行')
  console.log('百杯当面递袋/甲乙位分批', direct.toFixed(2), staged.toFixed(2))
  assert.ok(Math.abs(staged - direct - 6) < 1e-6)
})

test('百杯三次整批预订和九次单箱预订均搬九箱，同价同等待', () => {
  assert.equal(runHundred('bulk', true), runHundred(true, true))
})

test('百杯用回款接通泵，后十二壶从壶座直供六十杯', () => {
  const hand = runHundred('bulk', true, true, false, false, '并行')
  const pump = runHundred('bulk', true, '联动', false, false, '并行')
  console.log('五杯锤手分与联动全等回位', hand.toFixed(2), pump.toFixed(2))
})

test('小禾管茶百杯，真人补一次茶盒，逐杯接满交齐二十五袋', () => {
  const manual = runHundred(true, '取餐台')
  const staff = runHundred(true, '取餐台', false, false, false, false, true)
  console.log('同单逐杯手动管茶与小禾管茶', manual, staff)
})

test('小禾管茶并订茶补架，百杯只补一盒，取餐台交齐', () => {
  runHundred(true, '取餐台', false, false, false, false, '补架')
})

test('百杯团单中途安装，前五排不补记，最后六十杯锤泵接力不重复算交付', () => {
  runHundred('bulk', true, '计件联动', false, false, '并行')
})

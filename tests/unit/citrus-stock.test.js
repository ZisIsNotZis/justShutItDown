import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fresh, tick, act, restore } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { tasks } from '../../src/hygiene.js'
import { closingGuide } from '../../src/closing-guide.js'
import { guide } from '../../src/guide.js'
import { carryFruit } from '../../src/staff-fruit.js'
import { deliveryTime, rinseTime } from '../../src/citrus-stock.js'
import { slicePeriod } from '../../src/citrus-prep.js'
function order() {
  const s = fresh()
  act(s, '上架lemon', 0)
  act(s, '收柠檬', 0)
  return s
}
function stock() {
  const s = order()
  tick(s, deliveryTime)
  act(s, '收柠檬', 0)
  act(s, '洗瓜', 0)
  tick(s, rinseTime)
  act(s, '洗瓜', 0)
  act(s, '柠檬架', 0)
  return s
}
function next(s) {
  s.phase = 'closed'
  act(s, '次日', 0)
}
test('一筐四颗逐颗入刀，装杯只付一次筐价，余量耗尽才回到单颗净果', () => {
  const s = stock()
  assert.equal(s.citrusStock.place, 'rack')
  for (let i = 0; i < 4; i++) {
    act(s, '切柠檬', 0)
    assert.equal(s.citrusStock?.count ?? 0, 3 - i)
    for (let j = 1; j < 7; j++) {
      tick(s, slicePeriod)
      act(s, '续切柠檬', 1)
    }
    act(s, '取杯', 0)
    act(s, '柠檬片', 0)
    assert.ok(s.hands[0].lemon)
    act(s, '倒掉', 0)
    act(s, '清洗站', 0)
    tick(s, slicePeriod)
  }
  assert.equal(s.ledger.flows.整筐柠檬, -200)
  assert.equal(s.ledger.flows.净柠檬, undefined)
  assert.equal(s.ledger.flows.柠檬片, undefined)
  act(s, '切柠檬', 0)
  assert.equal(s.ledger.flows.净柠檬, -80)
})
test('在途不能重订，次日到货，隔夜净果必须重洗，第三天退货记损耗', () => {
  const s = order()
  act(s, '收柠檬', 1)
  assert.equal(s.ledger.flows.整筐柠檬, -200)
  assert.equal(s.hands[1], null)
  next(s)
  act(s, '收柠檬', 0)
  assert.equal(s.hands[0].count, 4)
  assert.match(act(s, '切柠檬', 0), /冲洗/)
  act(s, '洗瓜', 0)
  tick(s, rinseTime)
  act(s, '洗瓜', 0)
  act(s, '柠檬架', 0)
  next(s)
  act(s, '切柠檬', 0)
  assert.equal(s.citrusStock.count, 4)
  act(s, '柠檬架', 0)
  assert.match(act(s, '洗瓜', 0), /过期/)
  act(s, '收柠檬', 0)
  assert.equal(s.ledger.wasteLemon, 4)
  assert.ok(!s.citrusStock)
  assert.ok(s.clean.hands[0])
  const a = stock()
  next(a)
  act(a, '切柠檬', 0)
  assert.equal(a.citrusStock.count, 4)
  act(a, '柠檬架', 0)
  act(a, '洗瓜', 0)
  tick(a, rinseTime)
  act(a, '洗瓜', 0)
  act(a, '柠檬架', 0)
  act(a, '切柠檬', 0)
  assert.equal(a.citrusStock.count, 3)
})
test('冲洗中读档保留占位，真人和员工不能让瓜穿过柠檬，关店需取筐', () => {
  let s = order()
  tick(s, deliveryTime)
  act(s, '收柠檬', 0)
  act(s, '洗瓜', 0)
  tick(s, 1)
  s = restore(JSON.parse(JSON.stringify(s)))
  act(s, '取瓜', 1)
  assert.ok(tasks(s).some((x) => x.includes('柠檬筐')))
  assert.equal(closingGuide(s)[0], '洗瓜')
  assert.match(act(s, '洗瓜', 0), /冲洗中/)
  assert.match(act(s, '洗瓜', 1), /柠檬筐/)
  assert.notEqual(carryFruit(s, s.hands[1])[1], '洗瓜')
  assert.equal(s.prep.sink, null)
  tick(s, 1.5)
  assert.equal(guide(s)[0], '洗瓜')
  act(s, '洗瓜', 0)
  act(s, '洗瓜', 1)
  assert.ok(s.prep.sink)
  assert.equal(s.hands[0].tool, '柠檬筐')
  act(s, '收柠檬', 0)
  act(s, '收柠檬', 0)
  assert.match(act(s, '洗瓜', 0), /西瓜/)
  assert.equal(s.hands[0].count, 4)
})
test('联机共用一筐，远处提货、同时抢筐、隔空装架均不能复制或吞掉库存', () => {
  const s = room(order())
  tick(s, deliveryTime)
  const press = (seat, id) => command(s, seat, { id, h: 0 })
  assert.match(press(1, '收柠檬'), /太远/)
  s.positions[0].x = -3.85
  s.positions[1].x = -3.42
  press(1, '收柠檬')
  press(0, '收柠檬')
  assert.equal(s.hands[0], null)
  assert.equal(s.partner.hands[0].count, 4)
  press(1, '洗瓜')
  tick(s, rinseTime)
  press(0, '洗瓜')
  press(1, '洗瓜')
  assert.equal(s.partner.hands[0], null)
  assert.equal(s.hands[0].count, 4)
  assert.match(press(0, '柠檬架'), /太远/)
  s.positions[0].x = -2
  press(0, '柠檬架')
  assert.equal(s.citrusStock.count, 4)
  assert.equal(s.hands[0], null)
  assert.equal(s.ledger.flows.整筐柠檬, -200)
})
test('后门留给补筐，旧筐不覆盖新货，过期退前筐保留后筐原日期', () => {
  const s = stock()
  next(s)
  act(s, '收柠檬', 0)
  const second = { ...s.citrusReserve }
  act(s, '柠檬架', 0)
  assert.match(act(s, '收柠檬', 0), /后门留给补筐/)
  assert.match(act(s, '柠檬架', 0), /仍要重洗/)
  act(s, '切柠檬', 0)
  assert.equal(s.citrusStock.count, 4)
  act(s, '柠檬架', 0)
  assert.equal(s.hands[0].count, 4)
  act(s, '洗瓜', 0)
  tick(s, rinseTime)
  act(s, '洗瓜', 0)
  act(s, '柠檬架', 0)
  next(s)
  act(s, '柠檬架', 0)
  act(s, '收柠檬', 0)
  assert.deepEqual(s.citrusStock, second)
  assert.equal(s.citrusReserve, undefined)
  assert.equal(s.ledger.wasteLemon, 4)
  act(s, '收柠檬', 1)
  assert.equal(s.hands[1].through, s.day)
})
test('压头只取启动时三份，读档中途夹走不再补切，逐份保留首刀日期', () => {
  let s = stock()
  const first = s.time
  act(s, '装电切', 0)
  act(s, '电切满盘', 1)
  assert.match(act(s, '柠檬架', 0), /停机/)
  assert.match(act(s, '撤盘冲洗', 0), /停机/)
  act(s, '切柠檬', 0)
  assert.equal(s.citrus.fruit.n, 1)
  const fast = restore(JSON.parse(JSON.stringify(s)))
  tick(fast, 5)
  tick(s, 1.5)
  s = restore(JSON.parse(JSON.stringify(s)))
  act(s, '取杯', 0)
  act(s, '柠檬片', 0)
  for (let i = 0; i < 35; i++) tick(s, 0.1)
  assert.equal(s.hands[0].until, first + 240)
  assert.deepEqual(s.citrus.ready, fast.citrus.ready.slice(1))
  assert.equal(s.citrus.ready.length, 2)
  assert.ok(Math.abs(s.citrus.ready[1].until - first - 242.52) < 1e-7)
  assert.equal(s.citrusStock.count, 1)
  assert.equal(s.citrus.motor, undefined)
  assert.equal(s.ledger.flows.设备, -2400)
  assert.equal(s.ledger.flows.净柠檬, undefined)
})
test('电切临停留半颗，手切接续，缺果不停扣钱，冲洗过夜压头保留', () => {
  const s = stock()
  s.citrusStock.count = 1
  act(s, '装电切', 0)
  act(s, '电切满盘', 0)
  tick(s, 0.45)
  act(s, '停电切', 0)
  tick(s, 2)
  assert.equal(s.citrus.fruit.n, 3)
  act(s, '续切柠檬', 0)
  assert.equal(s.citrus.fruit.n, 4)
  act(s, '电切满盘', 0)
  tick(s, 2)
  assert.equal(s.citrus.ready.length, 1)
  assert.match(act(s, '电切满盘', 0), /不代买/)
  assert.equal(s.ledger.flows.净柠檬, undefined)
  act(s, '撤盘冲洗', 0)
  tick(s, 4)
  assert.ok(!s.citrus)
  next(s)
  assert.ok(s.sliceMotor)
})
test('两席重复安装启动不重扣，远处不能停，过期冷盘先停刀再清盘', () => {
  const s = room(stock())
  const press = (seat, id) => command(s, seat, { id, h: 0 })
  s.money = 50
  s.positions[0].x = -1.9
  press(0, '装电切')
  press(0, '电切一颗')
  assert.match(press(1, '停电切'), /太远/)
  s.positions[1].x = -1.2
  press(1, '装电切')
  press(1, '电切满盘')
  assert.equal(s.ledger.flows.设备, -2400)
  tick(s, 2)
  assert.equal(s.citrusStock.count, 3)
  assert.equal(s.ledger.motorLoads, 1)
  s.citrus.ready[0].until = s.time + 0.32
  press(1, '电切满盘')
  tick(s, 5)
  assert.equal(s.citrus.motor, undefined)
  assert.equal(s.citrus.fruit.n, 2)
  assert.equal(s.ledger.motorLoads, 1)
  press(0, '切柠檬')
  assert.equal(s.ledger.wasteLemon, 1)
  assert.equal(s.citrus.fruit.n, 2)
  assert.match(press(0, '电切一颗'), /洗手/)
})
test('压头先入盘再夹杯，计件只追踪安装后完工并实际装杯的份数', () => {
  const s = stock()
  s.money = 50
  act(s, '装电切', 0)
  act(s, '电切满盘', 0)
  tick(s, 1.2)
  act(s, '计件器', 0)
  tick(s, 4)
  const row = s.ledger.machineLog.rows.电动压头
  assert.equal(row.touched, 0)
  for (const h of [0, 1]) {
    act(s, '取杯', h)
    act(s, '柠檬片', h)
    assert.equal(row.touched, h)
  }
  assert.equal(s.ledger.motorLoads, 3)
  assert.equal(s.citrus.ready.length, 1)
})

test('次日开早连续跟单先处理已付的后门筐或隔夜前筐，不替店主重复订货', () => {
  for (let s of [stock(), order()]) {
    act(s, '打烊', 0)
    act(s, '次日', 0)
    act(s, '烧水机', 0)
    const place = s.citrusStock.place
    assert.notEqual(
      guide(s, undefined, null, true, false)[0],
      place === 'dock' ? '收柠檬' : '柠檬架',
    )
    for (const id of [
      place === 'dock' ? '收柠檬' : '柠檬架',
      '洗瓜',
      null,
      '洗瓜',
      '柠檬架',
    ]) {
      const [key] = guide(s, undefined, null, true)
      assert.equal(key, id)
      if (id) act(s, id, 0)
      else tick(s, rinseTime)
      s = restore(structuredClone(s))
    }
    assert.equal(s.citrusStock.dayWashed, s.day)
    assert.equal(s.citrusStock.place, 'rack')
    assert.equal(s.ledger.flows.整筐柠檬, undefined)
  }
})

test('后门有补筐，收尾引导用干净右手从池里取回原筐，直接放回前架', () => {
  const s = stock()
  act(s, '收柠檬', 0)
  act(s, '柠檬架', 1)
  act(s, '洗瓜', 1)
  tick(s, rinseTime)
  s.clean.hands[0] = true
  for (const id of ['洗瓜', '柠檬架']) {
    const [target, text] = closingGuide(s)
    assert.equal(target, id)
    assert.match(text, /^右键/)
    act(s, target, 1)
  }
  assert.equal(s.citrusStock.place, 'rack')
  assert.equal(s.citrusReserve.count, 4)
  assert.ok(!tasks(s).some(x => x.includes('柠檬筐')))
})

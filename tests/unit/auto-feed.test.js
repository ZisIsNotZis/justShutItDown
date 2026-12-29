import { jugHint, jugSignal } from '../../src/jug.js'
import { fillRowStep, washBeforeRow } from '../../src/stage-guide.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { act, fresh, restore, tick } from '../../src/shop.js'
import { command, room } from '../../src/coop.js'
import { guide } from '../../src/guide.js'
import { heatWater, resetStations } from '../../src/simulate-prep.js'
function ready(ml = 300) {
  const s = fresh()
  s.money = 200
  act(s, '备茶桶', 0)
  heatWater(s)
  s.tea = ml
  s.teaDate = 150
  act(s, '茶包', 0)
  act(s, '备茶桶', 0)
  tick(s, 8)
  act(s, '备茶桶', 0)
  return s
}
test('双席装阀只扣一次，停用后空桶不启动，恢复后关开关也不截断管内茶', () => {
  const s = room(ready(0))
  for (const seat of [0, 1]) command(s, seat, { id: '空桶自补', h: 0 })
  assert.equal(s.ledger.flows.设备, -9600)
  assert.ok(s.autoFeed)
  act(s, '停用自补', 1)
  tick(s, 1)
  assert.equal(s.tea, 0)
  act(s, '开启自补', 1)
  tick(s, 0.5)
  assert.equal(s.tea, 500)
  act(s, '停用自补', 1)
  tick(s, 3)
  assert.equal(s.tea, 3000)
  assert.equal(s.ledger.autoTea, 3000)
  assert.equal(s.autoFeed, false)
})
for (const [tap, amount, seconds] of [
  ['茶阀', 300, 3.75],
  ['小流量', 48, 2],
  ['大口阀', 500, 2],
]) {
  test(tap + '用尽主桶后自动接续，长短帧、读档、余量与期限一致', () => {
    for (const step of [10, 0.05]) {
      let s = ready(amount)
      const deadline = s.reserve.teaDate
      act(s, '空桶自补', 0)
      if (tap === '大口阀') act(s, tap, 0)
      else {
        act(s, '取杯', 0)
        act(s, 1, 0)
      }
      act(s, tap, 0)
      const end = s.time + seconds + 1.25
      while (s.time < end - 1e-7) tick(s, Math.min(step, end - s.time))
      assert.ok(Math.abs(s.tea - 1250) < 1e-6)
      assert.equal(s.tea + s.reserve.tea, 3000)
      assert.equal((s.slots[1] ?? s.jug.dock).tea, amount)
      assert.equal((s.slots[1] ?? s.jug.dock).until, 150)
      assert.equal(s.ledger.wasteTea, 0)
      assert.match(act(s, '茶阀', 0), /开阀/)
      assert.equal(s.open, true)
      act(s, '茶阀', 0)
      s = restore(JSON.parse(JSON.stringify(s)))
      tick(s, 2)
      assert.equal(s.tea, 3000)
      assert.equal(s.teaDate, deadline)
      assert.equal(s.ledger.autoTea, 3000)
      assert.equal(s.open, false)
    }
  })
}
test('主桶有尾茶、备桶临期或主桶浸泡时不自动弃茶或覆盖', () => {
  const s = ready(1)
  act(s, '空桶自补', 0)
  tick(s, 5)
  assert.equal(s.tea, 1)
  s.tea = 0
  s.brew = 2
  tick(s, 2)
  assert.equal(s.tea, 0)
  assert.equal(s.reserve.tea, 3000)
  s.reserve.teaDate = s.time + 3
  tick(s, 1)
  assert.equal(s.reserve.tea, 3000)
  s.steepedAt = null
  tick(s, 5)
  assert.equal(s.tea, 0)
  assert.equal(s.ledger.autoTea, undefined)
})
test('已有备茶，H 引导下放，闭店单独记自动下放量，次日保留阀', () => {
  const s = ready(0)
  act(s, '烧水机', 0)
  assert.equal(guide(s)[0], '备茶下放')
  act(s, '空桶自补', 0)
  tick(s, 3)
  act(s, '备桶取渣', 0)
  act(s, '倒掉', 0)
  resetStations(s)
  tick(s, 4)
  act(s, '打烊', 0)
  assert.equal(s.history[0].autoTea, 3000)
  assert.equal(s.history[0].wasteTea, 3000)
  act(s, '次日', 0)
  assert.equal(s.autoFeed, true)
  assert.equal(s.reserve.tea, 0)
})
function shift(mode, waitForTank = false) {
  const s = fresh()
  s.money = 200
  s.book.visits = 3
  s.melon = 5
  s.fruitDates = Array(5).fill(240)
  s.tea = 300
  s.teaDate = 150
  if (mode !== 'single') act(s, '备茶桶', 0)
  if (mode === 'auto') act(s, '空桶自补', 0)
  heatWater(s)
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  tick(s, 1)
  const trail = []
  for (let i = 0; i < 600 && s.book.queue.length; i++) {
    const [id, line] = guide(s)
    if (waitForTank && s.reserve?.flow && id === '茶阀' && !s.open) {
      tick(s, 0.12)
      continue
    }
    if (/等绿灯|等三格|盯住|浸泡中|冲洗中|等备茶|等滤篮|等纸签/.test(line)) {
      tick(s, 0.12)
      continue
    }
    const result = act(s, id, /右键/.test(line) ? 1 : 0)
    trail.push([id, result])
    tick(s, 0.3)
  }
  assert.equal(s.served, 5, JSON.stringify(trail.slice(-4)))
  assert.equal(s.ledger.flows.茶底, -200)
  assert.equal(s.ledger.errors, 0)
  assert.equal(s.ledger.spilled, 0)
  return {
    time: s.time - s.ledger.opened,
    actions: trail.length,
    transfers: trail.filter(([id]) => id === '备茶下放').length,
    auto: s.ledger.autoTea,
  }
}
test('五杯单先备后接，三条跟单路线同量同价，机械下放省一次操作', () => {
  const single = shift('single'),
    manual = shift('manual'),
    auto = shift('auto')
  console.log({ single, manual, auto })
  assert.equal(manual.transfers, 1)
  assert.equal(auto.transfers, 0)
  assert.equal(auto.auto, 2000)
  assert.equal(auto.actions, manual.actions - 1)
})

test('同样五杯同样动作，首股入桶就开阀和守到下放完对照', () => {
  for (const mode of ['manual', 'auto']) {
    const early = shift(mode)
    const waited = shift(mode, true)
    console.log(mode, early.time, waited.time)
    assert.equal(early.actions, waited.actions)
    assert.ok(early.time < waited.time)
  }
})
for (const [tap, rate] of [
  ['茶阀', 80],
  ['小流量', 24],
  ['大口阀', 250],
]) {
  test(tap + '在下放中取茶，长短帧和读档不回填已接走的茶', () => {
    for (const dt of [4, 0.037]) {
      let s = ready(0)
      if (tap === '大口阀') act(s, tap, 0)
      else {
        act(s, '取杯', 0)
        act(s, 1, 0)
      }
      act(s, '备茶下放', 0)
      assert.match(act(s, tap, 0), /等首股/)
      tick(s, 0.01)
      const until = s.teaDate
      act(s, tap, 0)
      const end = s.time + 4
      let loaded = false
      while (s.time < end - 1e-8) {
        tick(s, Math.min(dt, end - s.time))
        const receiver = tap === '大口阀' ? s.jug.dock : s.slots[1]
        assert.ok(Math.abs(s.tea + s.reserve.tea + receiver.tea - 3000) < 1e-6)
        assert.equal(receiver.until, until)
        if (!loaded && s.reserve.flow) {
          s = restore(JSON.parse(JSON.stringify(s)))
          loaded = true
        }
      }
      assert.ok(Math.abs(s.tea - (3000 - rate * 4)) < 1e-6)
      assert.equal(s.ledger.spilled, 0)
    }
  })
}
test('主桶进茶时阀下无杯也照样流失，关阀不关高位管', () => {
  const s = ready(0)
  act(s, '备茶下放', 0)
  tick(s, 0.2)
  act(s, '茶阀', 0)
  tick(s, 1)
  act(s, '茶阀', 0)
  assert.equal(s.ledger.spilled, 80)
  assert.equal(s.tea + s.reserve.tea, 2920)
  tick(s, 2)
  assert.equal(s.tea, 2920)
})
test('定量阀在下放中补足六十毫升自停，沿用杯内较早的期限', () => {
  const s = ready(0)
  act(s, '定量阀', 0)
  act(s, '取杯', 0)
  act(s, 1, 0)
  s.slots[1].tea = 240
  s.slots[1].until = 95
  act(s, '备茶下放', 0)
  tick(s, 0.1)
  act(s, '茶阀', 0)
  tick(s, 1)
  assert.equal(s.open, false)
  assert.ok(s.reserve.flow)
  assert.equal(s.slots[1].tea, 300)
  assert.equal(s.slots[1].until, 95)
  assert.equal(s.tea + s.reserve.tea, 2940)
  tick(s, 2)
  assert.equal(s.tea, 2940)
})

function splitRow() {
  const s = ready(420)
  s.money = 500
  for (const id of ['定量阀', '空桶自补', '五杯锤', '大口阀', '联动泵'])
    act(s, id, 0)
  return s
}
test('散客营业先等一排杯，备桶未就绪、来不及下放或空壶余期太短均不跨批备壶', () => {
  const s = splitRow()
  s.book.accepting = true
  assert.equal(fillRowStep(s), undefined)
  assert.match(fillRowStep(s, true)[1], /主桶尾茶/)
  s.book.accepting = false
  s.melon = 4
  assert.equal(fillRowStep(s), undefined)
  s.melon = 5
  assert.equal(fillRowStep(s)[0], '大口阀')
  act(s, '停用自补', 0)
  assert.equal(fillRowStep(s, true), undefined)
  act(s, '开启自补', 0)
  const v = s.reserve
  v.tea = 1079
  assert.equal(fillRowStep(s, true), undefined)
  v.tea = 1080
  v.teaDate = s.time + 36
  assert.equal(fillRowStep(s, true), undefined)
  v.teaDate += 5
  assert.equal(fillRowStep(s, true)[0], '大口阀')
  s.jug.dock.until = s.time + 33
  assert.ok(washBeforeRow(s, s.jug.dock))
  assert.equal(fillRowStep(s, true), undefined)
})
test('主桶见底后跨席续壶，已下放的茶不受关闭自补影响，跨档保留两批较早期限', () => {
  for (const earlier of ['main', 'reserve']) {
    let s = room(splitRow())
    if (earlier === 'reserve') s.reserve.teaDate = 100
    const expiry = Math.min(s.teaDate, s.reserve.teaDate)
    const use = (seat) => command(s, seat, { id: '大口阀', h: 0 })
    use(0)
    tick(s, 1.68)
    assert.equal(s.jug.running, false)
    assert.equal(jugSignal(s), 'dry')
    assert.match(fillRowStep(s, true)[1], /等备茶/)
    tick(s, 0.2)
    act(s, '停用自补', 0)
    s = restore(JSON.parse(JSON.stringify(s)))
    assert.equal(jugSignal(s), 'resume')
    assert.match(jugHint(s), /还差 1080 ml/)
    assert.equal(fillRowStep(s, true)[0], '大口阀')
    use(1)
    tick(s, 5)
    assert.equal(jugSignal(s), undefined)
    assert.equal(s.jug.dock.tea, 1500)
    assert.equal(s.jug.dock.until, expiry)
    assert.ok(Math.abs(s.tea - 1920) < 1e-6)
    assert.equal(s.ledger.spilled, 0)
  }
})
test('手关、取壶、旧茶到期与缺茶停阀分开显示', () => {
  const s = splitRow()
  act(s, '大口阀', 0)
  tick(s, 0.5)
  act(s, '大口阀', 0)
  assert.equal(jugSignal(s), undefined)
  act(s, '大口阀', 0)
  tick(s, 2)
  assert.equal(jugSignal(s), 'resume')
  s.jug.dock.until = s.time
  assert.equal(jugSignal(s), 'expired')
  act(s, '壶座', 0)
  assert.equal(jugSignal(s), undefined)
  assert.equal(s.jug.interrupted, undefined)
})

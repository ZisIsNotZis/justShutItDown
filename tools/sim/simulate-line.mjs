import { fill } from '../../src/waste.js'
import { teaLitres } from '../../src/tea-stock.js'
import assert from 'node:assert/strict'
import { earned } from './simulate-office.mjs'
import { operator } from './simulate-operator.mjs'
import { moveStation, fruitDocked } from '../../src/layout.js'
import { pads } from '../../src/prep.js'
import { chopInterval, washSeconds } from '../../src/melon.js'
export function line({
  film = false,
  badge = false,
  physical = !!film,
  openFirst = false,
  rolling = false,
  byStock = false,
  keepOpen = false,
  reach = 0,
  rowFill = false,
  rowAuto = rowFill,
  scaled = rowAuto,
  portion = false,
  stripSweep = false,
  receiving = false,
  fruitRoute = 'counter',
  earlyBag = false,
  specialist = false,
  cleaner = false,
  advance = specialist,
  staffPrep = specialist,
  earlyCrates = false,
  assist = false,
  cutter = false,
  refill = true,
  pair = true,
  stand = 1.54,
  observe,
  opener = false,
  maker = false,
  iceLimit = 0,
  stopMakerAtBatch = null,
  s = earned(),
} = {}) {
  const continuing = s.phase === 'service'
  const baseline = s.served
  const { wait, move, use, seq, until, stats } = operator(
    s,
    stand,
    observe,
    reach,
    false,
    physical,
  )
  let waited = 0
  if (openFirst) {
    assert.ok(!continuing)
    seq('接单开关', '接单开关')
    const order = s.book.queue[0]
    assert.equal(order.qty, 100)
    if (advance) use('收备料款' + order.id)
    if (!s.supply.stock && s.supply.eta === null) use('订瓜')
    if (!s.leaves.packets && s.leaves.eta == null) use('订茶')
  }
  assert.ok(['counter', 'tray', 'swap'].includes(fruitRoute))
  const drawer = fruitRoute !== 'counter'
  if (drawer && fruitDocked(s)) {
    moveStation(s, '加瓜')
    moveStation(s, '后台')
    assert.ok(!fruitDocked(s))
  }
  const availableFruit = () => (drawer ? s.prep.catchDates.length : s.melon)
  seq(
    ...(!s.boiler.on ? ['烧水机'] : []),
    ...(!s.press ? ['五杯锤'] : []),
    ...(!s.jug ? ['大口阀'] : []),
    ...(!s.auto ? ['定量阀'] : []),
    ...(!s.press?.pump ? ['联动泵'] : []),
    ...(badge && !s.monitor ? ['动线屏'] : []),
    '请店员',
  )
  use('店员装袋', earlyBag ? 1 : 0)
  if (film) {
    if (pair) seq('接杯区域', '接杯区域', '接杯区域')
  } else {
    use('接杯区域')
    if (pair) use('接杯区域')
  }
  if (refill) use('店员补冰', refill === 'forecast' ? 1 : 0)
  if (!continuing && !openFirst) seq('接单开关', '接单开关')
  assert.ok(s.auto && s.press.pump)
  const start = openFirst ? 0 : s.time
  const initial = openFirst ? { walked: 0, blocked: 0, actions: 0 } : stats()
  if (advance && !openFirst) {
    use('收备料款' + s.book.queue[0].id)
    assert.ok(s.ledger.advance)
  }
  if (film) {
    seq('摇茶机', '装压盖', '改装封膜')
    for (const bin of ['左盖仓', '右盖仓']) {
      use('压盖开关', 1)
      use(bin, 1)
    }
    assert.equal(s.shaker.feed[12], 25)
    if (film === 'relay') use('接杯区域')
  }
  if (maker) {
    use('台上制冰')
    assert.ok(s.maker?.on)
    for (let n = iceLimit; n > 0;) {
      use(n >= 10 ? '制冰加十' : '制冰加一')
      n -= n >= 10 ? 10 : 1
    }
  }
  if (scaled) {
    if (s.jug.setting == null) use('定量壶嘴')
    if (!s.jug.scales) use('读签秤')
    assert.ok(s.jug.scales)
  }
  if (rowFill !== !!s.press.rowFill) use('整排自启', 1)
  if (!!s.press.rowAuto !== rowAuto) use('整排自启')
  assert.equal(!!s.press.rowAuto, rowAuto)
  if (specialist) use('请备料员')
  else if (staffPrep) use('店员备瓜')
  if (portion) use('店员分瓜')
  if (receiving) use('店员备瓜', 1)
  if (cleaner) use('店员清皮')
  for (let b = 0; b < 20; b++) {
    if (maker && b === stopMakerAtBatch) use('台上制冰')
    if (opener && (b === 4 || b === 12)) {
      if (b === 4) use('撑袋架')
      seq('整摞袋', '撑袋架')
      if (s.hands[0]) use('整摞袋')
      assert.equal(s.opener.left, 10)
    }
    if (byStock) {
      // The next three-litre brew may fall one or two bags short after
      // yesterday's small packets. A partial box may still occupy the dock.
      if (s.leaves.eta === null && teaLitres(s.leaves) < 6 && b < 18)
        use('订茶')
    } else if (b === 8) use('订茶')
    if (
      (byStock ? b % 2 === 0 && teaLitres(s.leaves) < 3 : b === 10) ||
      (b === 0 && (continuing || openFirst) && s.leaves.eta != null)
    ) {
      until(() => s.leaves.eta === 0, 19)
      seq('收茶', '茶包')
      if (s.hands[0]) use('收茶')
    }
    if (b % 2 === 0) {
      until(() => s.boiler.litres >= 3, 7)
      seq('茶包', '泡茶')
      if (!receiving && earlyCrates && b > 0 && !s.supply.stock && s.supply.eta === 0)
        seq('收货', '取瓜')
      until(() => s.steepedAt != null, 10)
      seq('泡茶', '取茶渣', '倒掉', '清洗站')
      assert.equal(s.tea, 3000)
      if (s.leaves.dockBags) {
        seq('收茶', '茶包')
        if (s.hands[0]) use('收茶')
      }
    }
    if (!cleaner && s.prep.rinds === 4)
      seq('清果皮', '扎袋', '厨余桶', '清洗站')
    if (
      (byStock ? s.supply.stock === 1 && s.supply.eta == null : b % 2 === 1) &&
      b < 19
    )
      use('订瓜')
    if (
      !receiving && !s.supply.stock &&
      (!staffPrep || (b > 0 && b % 2 === 0 && s.supply.eta !== null))
    ) {
      if (byStock || staffPrep || openFirst) until(() => s.supply.eta === 0, 19)
      seq('收货', '取瓜')
    }
    if (cutter && b === 4) {
      use('切配机')
      assert.ok(s.prep.cutter?.on)
    }
    const help =
      assist &&
      staffPrep &&
      s.melon < 5 &&
      !s.prep.sink &&
      !s.prep.board &&
      !s.staff.hands.some((c) => c?.tool === '整瓜') &&
      s.supply.stock &&
      s.staff.hands.some(Boolean)
    if (!staffPrep || help) {
      seq('取瓜', '洗瓜')
      wait(washSeconds + 0.01)
      seq('洗瓜', '切瓜')
      if (!s.prep.cutter?.on)
        for (let j = 0; j < 7; j++) {
          wait(chopInterval - 0.14)
          use('切瓜')
        }
    }
    until(() => s.press.stage === 'idle')
    if (s.press.dirtyUntil && s.press.dirtyUntil < s.time + 65) use('洗锤头')
    if (s.jug.dock.until < s.time + 135) {
      seq('壶座', '清洗站')
      wait(2.41)
      seq('取净壶', '壶座')
    }
    if (!portion && !rowFill) use('大口阀')
    if (!rolling) {
      move(-2.16, Math.max(stand, 1.72))
      const at = s.time
      until(() => !s.slots.slice(3, 8).some(Boolean))
      waited += s.time - at
    }
    use('五连杯')
    if (stripSweep) {
      assert.ok(portion)
      use('标签机', 1)
      assert.equal(s.hands[1]?.count, 5)
    }
    if (staffPrep && !portion) {
      if (availableFruit() < 5) {
        const at = s.time
        move(-2.16, Math.max(stand, 1.72))
        until(() => availableFruit() >= 5)
        waited += s.time - at
      }
    } else if (!portion) {
      if (s.prep.cutter?.on) until(() => !s.prep.board, 3)
      assert.equal(availableFruit(), 5, '瓜批次 ' + b)
    }
    if (!portion && fruitRoute !== 'tray') use('瓜盆', 1)
    if (drawer && !portion) use('接瓜盒', 1)
    if (!portion) assert.equal(s.hands[1]?.count, 5)
    for (let i = 3; i <= 7; i++) {
      if (rolling) {
        move(pads[i][0], Math.max(stand, 1.72))
        const at = s.time
        until(() => !s.slots[i])
        waited += s.time - at
      }
      if (stripSweep) assert.match(use('排签' + i), /^贴好/)
      else if (portion) use(i)
      else assert.equal(use('补位' + i), '鲜瓜一份')
    }
    if (!portion) use(fruitRoute === 'tray' ? '接瓜盒' : '瓜盆', 1)
    if (!stripSweep) {
      use('标签机')
      for (let i = 3; i <= 7; i++) use(i)
    }
    if (portion) {
      if (!rowFill) use('大口阀')
      until(() => s.slots.slice(3, 8).every((c) => c?.fruit))
    }
    if (rowAuto) until(() => s.press.linked, 10)
    else {
      until(() => !s.jug.running, 7)
      assert.ok(Math.abs(s.jug.dock.tea - 1500) < 1e-7)
      use('联动泵')
    }
    assert.ok(s.press.linked)
    if (film) {
      if (
        !s.shaker.feed.film.spare &&
        s.ledger.filmRolls < 4 &&
        !s.staff.hands.some((c) => c?.tool === '卷膜')
      ) {
        use('压盖开关', 1)
        use('压盖开关', 1)
      }
      if (film === 'relay') continue
      if (s.ice.bin < 5) {
        until(() => s.ice.reserve >= 5 || s.ice.bin >= 5)
        if (s.ice.bin < 5) seq('制冰机', '加冰')
      }
      for (const i of [3, 5, 7]) {
        const two = i !== 7
        until(() => s.slots[i + Number(two)]?.tea >= 300 - 1e-7)
        use(two ? '双取' + i : i)
        assert.ok(s.hands[0]?.tea)
        use('加冰')
        if (two) use('加冰', 1)
        assert.ok(s.hands[0].ice)
        move(0.6, 1.85)
        until(() =>
          two ? !s.slots[11] && !s.slots[12] : !s.slots[b % 2 ? 12 : 11],
        )
        use(two ? '双放11' : b % 2 ? 12 : 11)
        assert.ok(!s.hands[0])
      }
    }
  }
  move(-3)
  until(() => s.served === baseline + 100)
  const seconds = s.time - start
  const work = {
    staffMetres: s.staff.walked,
    ...(s.prepper ? { prepMetres: s.prepper.walked } : {}),
    seconds,
    walked: stats().walked - initial.walked,
    blocked: stats().blocked - initial.blocked,
    waited,
    actions: stats().actions - initial.actions,
  }
  if (cleaner) {
    move(0, 1.74)
    until(() => !s.prep.rinds && !s.prepper.dirty[0], 30)
  } else seq('清果皮', '扎袋', '厨余桶', '清洗站')
  if (s.clean.tip === 'dirty') seq('糖泵', '洗糖嘴')
  seq('撤冰清洗', '洗锤头', '烧水机', '壶座', '清洗站')
  wait(2.41)
  seq('取净壶', '壶座')
  if (s.prepper?.autoClean && !s.book.accepting) {
    move(0, 1.84)
    until(() => !s.clean.board && !s.clean.bench && !s.prepper.hands[0] && !s.prepper.dirty[0], 45)
  } else {
    seq('抹布')
    for (const [id, key] of [
      ['切瓜', 'board'],
      ['暴锤', 'bench'],
    ]) {
      for (let i = 0; i < 12 && s.clean[key]; i++) use(id)
    }
    seq('抹布')
    if (s.clean.hands[0]) use('清洗站')
  }
  if (keepOpen) {
    move(0, 1.54)
    return { s, ...work, walked: stats().walked }
  }
  if (fill(s.bin)) seq('扎袋', '厨余桶', '清洗站')
  const result = use('打烊')
  assert.equal(s.phase, 'closed', result)
  return { s, ...work }
}

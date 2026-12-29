import { basketAlert } from '../../src/brew.js'
import { teaPlanNote } from '../../src/tea-plan.js'
import { room, command } from '../../src/coop.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, operate, tick, restore } from '../../src/shop.js'
import { guide } from '../../src/guide.js'
import { tasks } from '../../src/hygiene.js'
import { closingGuide } from '../../src/closing-guide.js'
import { blackStage, blackHint, blackGuide } from '../../src/black-tea.js'
import { ingredientError } from '../../src/drinks.js'
import { teaDemandMl } from '../../src/tea-plan.js'
import { batchPlan } from '../../src/prep-screen.js'
import { trackPlaces } from '../../src/occupancy.js'
import { decant } from '../../src/decant.js'
import { scanLabel } from '../../src/valve-sensor.js'
import { cup } from '../../src/prep.js'

const reload = (s) => restore(JSON.parse(JSON.stringify(s)))
function start() {
  const s = fresh()
  act(s, '烧水机', 0)
  act(s, '红茶包', 1)
  assert.match(act(s, '泡红茶', 1), /热水/)
  assert.equal(s.money, 30)
  assert.equal(s.hands[1].tool, '红茶包')
  tick(s, 2)
  act(s, '泡红茶', 1)
  assert.equal(s.money, 28)
  assert.equal(s.redStock.count, 3)
  assert.equal(s.ledger.water, 1)
  return s
}
function ready() {
  const s = start()
  tick(s, 12)
  act(s, '泡红茶', 1)
  return s
}
const base = (drink) => ({
  ...cup(),
  label: { id: 1, n: 1, drink, sugar: 0, ice: false },
})

test('红壶与主桶分用热水，晚提不延寿，过期洗壶弃茶只算一次，茶渣和手都要处理', () => {
  let s = start()
  assert.equal(blackStage(s), '浸泡中')
  assert.match(act(s, '泡红茶', 0), /提篮/)
  tick(s, 16)
  s = reload(s)
  assert.equal(blackStage(s), '提篮')
  act(s, '泡红茶', 1)
  assert.equal(s.blackPot.until, 254)
  tick(s, 236)
  assert.equal(blackStage(s), '过期')
  assert.ok(tasks(s).includes('清洗红壶'))
  assert.equal(closingGuide(s)[0], '烧水机')
  act(s, '烧水机', 0)
  assert.equal(closingGuide(s)[0], '洗红壶')
  act(s, '洗红壶', 0)
  act(s, '洗红壶', 1)
  assert.equal(s.hands[0].tool, '湿茶包')
  assert.equal(s.ledger.wasteTea, 1000)
  assert.equal(s.ledger.teaLoss.drainedExpired, 1000)
  assert.equal(blackStage(s), '洗壶中')
  act(s, '倒掉', 0)
  assert.ok(s.clean.hands[0])
  tick(s, 4)
  assert.equal(blackStage(s), '空壶')
  assert.match(act(s, '红茶包', 0), /洗手/)
})
test('泡苦后不能出杯，空架叫货、到货和拆封分别生效，退包不收费', () => {
  let s = start()
  tick(s, 19)
  assert.equal(blackStage(s), '泡苦')
  act(s, '洗红壶', 0)
  assert.equal(s.ledger.teaLoss.bitter, 1000)
  s.redStock.count = 1
  act(s, '红茶包', 1)
  act(s, '倒掉', 0)
  act(s, '清洗站', 0)
  act(s, '红茶包', 0)
  assert.equal(s.redStock.eta, null)
  act(s, '红茶包', 1)
  assert.equal(s.redStock.count, 1)
  s.redStock.count = 0
  act(s, '红茶包', 1)
  tick(s, 10)
  s = reload(s)
  assert.equal(s.redStock.eta, 8)
  tick(s, 8)
  assert.equal(s.redStock.count, 0)
  act(s, '红茶包', 1)
  assert.equal(s.redStock.count, 4)
  assert.equal(s.money, 28)
})
test('两杯轮用红茶出口，出料途中读档，壶中与杯中批次期限相同，旧洗壶点击不能倒掉新余量', () => {
  let s = ready()
  const t = trackPlaces(),
    snap = t.snapshot(s)
  s.hands = [base('blackMilk'), base('blackPearl')]
  operate(s, '接红茶', 0)
  operate(s, '接红茶', 1)
  assert.equal(s.blackPot.ml, 550)
  assert.match(
    t.changed(s, { id: '洗红壶', revision: snap.洗红壶 }),
    /状态已变/,
  )
  tick(s, 0.34)
  assert.equal(s.hands[0].tea, 100)
  assert.equal(s.hands[1].tea, 0)
  s = reload(s)
  tick(s, 2)
  assert.deepEqual(
    s.hands.map((c) => c.tea),
    [250, 200],
  )
  for (const c of s.hands) {
    assert.equal(c.dose, undefined)
    assert.equal(c.until, s.blackPot.until)
    assert.ok(c.black)
  }
  assert.equal(s.tea, 0)
})
test('纯茶分杯随茶底，贴签不能把茉莉改成红茶，混茶也退杯', () => {
  const s = ready()
  s.hands[0] = base('blackMilk')
  act(s, '接红茶', 0)
  s.slots[3] = cup()
  decant(s, 0, 3, 0.1)
  assert.ok(s.slots[3].black)
  s.slots[4] = { ...cup(), tea: 10 }
  tick(s, 0.2)
  decant(s, 0, 4, 0.1)
  assert.match(ingredientError(s.slots[4], { drink: 'blackMilk' }), /串味/)
  assert.match(
    ingredientError({ ...cup(), tea: 250 }, { drink: 'blackMilk' }),
    /茉莉/,
  )
  assert.match(ingredientError(s.hands[0], { drink: 'latte' }), /红茶/)
})
for (const [drink, n, price, ml] of [
  ['blackMilk', 3, 1000, 250],
  ['blackPearl', 4, 1100, 200],
  ['blackPearl', 6, 1200, 155],
]) {
  test(drink + ml + ' 从上架、来客、泡茶、按签到收款，主桶零需求', () => {
    const s = fresh()
    assert.ok(s.book.off[drink])
    s.book.locals = n
    s.book.off.melon = true
    act(s, '上架' + drink, 0)
    act(s, '接单开关', 0)
    tick(s, 27)
    act(s, '接单开关', 0)
    assert.equal(s.book.queue[0].drink, drink)
    assert.equal(teaDemandMl(s), 0)
    assert.equal(
      batchPlan({ black: ml, tea: 0, pearls: 0, milk: 130 }).water,
      1,
    )
    let saw = false
    for (let i = 0; i < 130 && !s.served; i++) {
      let [id, line] = guide(s)
      if (!id && line.includes('摇匀')) id = '摇匀'
      assert.notEqual(id, '茶阀')
      if (id === '接红茶') {
        assert.match(scanLabel(s, s.hands[0]), /红茶/)
        saw = true
      }
      if (id != null) act(s, id, line.includes('右键') ? 1 : 0)
      tick(s, id == null ? 1 : 0.35)
    }
    assert.ok(saw)
    assert.equal(s.served, 1)
    assert.equal(s.ledger.flows.售茶, price)
    assert.equal(s.blackPot.ml, 1000 - ml)
    assert.equal(s.ledger.flows.红茶滤包, -200)
    assert.equal(s.leaves.packets, 5)
  })
}

test('同量茉莉冒充红茶会退杯，回收补签，原单不收款', () => {
  const s = fresh()
  s.book.locals = 3
  s.book.off.melon = true
  act(s, '上架blackMilk', 0)
  act(s, '接单开关', 0)
  tick(s, 27)
  act(s, '接单开关', 0)
  act(s, '取杯', 0)
  act(s, '标签机', 0)
  Object.assign(s.hands[0], {
    tea: 250,
    milk: 130,
    sugar: 1,
    ice: true,
    lid: true,
    shakes: 4,
    until: 120,
  })
  assert.match(act(s, '出餐', 0), /退杯.*茉莉/)
  assert.equal(s.hands[0].tainted, '退杯')
  assert.equal(s.served, 0)
  assert.equal(s.ledger.flows.售茶, undefined)
  act(s, '倒掉', 0)
  assert.equal(s.printer.roll.at(-1)?.drink, 'blackMilk')
})
test('收班指引清掉湿包，寄售干茶次日仍有三包，红壶和出料时钟归零', () => {
  let s = ready()
  s.book.off.melon = true
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  const trail = []
  for (let i = 0; i < 20 && s.phase !== 'closed'; i++) {
    const [id, line] = closingGuide(s)
    trail.push(id)
    if (id) act(s, id, line.includes('右键') ? 1 : 0)
    tick(s, 1)
  }
  assert.equal(s.phase, 'closed', JSON.stringify(trail))
  assert.ok(trail.includes('厨余桶'))
  s = reload(s)
  assert.equal(s.history[0].blackWaste, 1000)
  assert.equal(s.history[0].wasteTea, 1000)
  act(s, '次日', 0)
  assert.equal(s.day, 2)
  assert.equal(s.redStock.count, 3)
  assert.equal(s.book.off.blackMilk, true)
  assert.equal(blackStage(s), '空壶')
  assert.equal(s.ledger.wasteTea, 0)
})

test('同一壶按两种签分别量取，尾量不足不混入下一批', () => {
  const s = ready()
  for (const drink of ['blackMilk', 'blackPearl', 'blackPearl', 'blackPearl']) {
    s.hands[0] = base(drink)
    act(s, '接红茶', 0)
  }
  assert.equal(s.blackPot.ml, 150)
  s.hands[0] = base('blackPearl')
  assert.match(act(s, '接红茶', 0), /尾茶不够/)
  assert.equal(s.hands[0].tea, 0)
  act(s, '洗红壶', 1)
  assert.equal(s.ledger.blackWaste, 150)
})

test('红壶不占主桶，阿满接手右排继续加奶压糖封杯摇匀交付', () => {
  const s = fresh()
  s.money = 100
  s.book.locals = 3
  s.book.off.melon = true
  for (const key of [
    '上架blackMilk',
    '请店员',
    '店员奶糖',
    '烧水机',
    '接单开关',
  ])
    act(s, key, key === '店员奶糖' ? 1 : 0)
  tick(s, 5)
  act(s, '红茶包', 0)
  act(s, '泡红茶', 0)
  tick(s, 12)
  act(s, '泡红茶', 0)
  tick(s, 10)
  act(s, '接单开关', 0)
  for (const key of ['取杯', '标签机', '接红茶', 8]) act(s, key, 0)
  tick(s, 18)
  assert.equal(s.staff.served, 1)
  assert.equal(s.ledger.flows.售茶, 1000)
  assert.equal(s.tea, 0)
  assert.equal(s.blackPot.ml, 750)
})

test('旧班次补建茶架，夜间送达的寄售包仍需亲手验收', () => {
  const old = fresh()
  delete old.redStock
  let s = reload(old)
  assert.equal(s.redStock.count, 4)
  s.redStock.count = 0
  act(s, '红茶包', 0)
  act(s, '打烊', 0)
  assert.equal(s.phase, 'closed')
  assert.equal(s.redStock.eta, 18)
  s = reload(s)
  act(s, '次日', 0)
  assert.deepEqual(s.redStock, { count: 0, eta: 0 })
  const before = s.money
  act(s, '红茶包', 0)
  assert.deepEqual(s.redStock, { count: 4, eta: null })
  assert.equal(s.money, before)
})

test('两名店员共用最后一包与一只壶嘴，不能重复订货或超卖尾茶', () => {
  const s = room(ready())
  Object.assign(s.positions[0], { x: -2.4, z: 2 })
  Object.assign(s.positions[1], { x: -1.7, z: 2 })
  const use = (seat, id) => command(s, seat, { id, h: 0 })
  s.redStock.count = 1
  assert.match(use(1, '红茶包'), /壶盖/)
  assert.match(use(0, '红茶包'), /最后一包/)
  assert.equal(s.redStock.eta, null)
  use(1, '红茶包')
  s.blackPot.ml = 450
  s.hands[0] = base('blackMilk')
  s.partner.hands[0] = base('blackPearl')
  use(1, '接红茶')
  use(0, '接红茶')
  assert.equal(s.blackPot.ml, 0)
  assert.match(use(1, '洗红壶'), /出料|出完/)
  tick(s, 0.34)
  assert.equal(s.partner.hands[0].tea, 100)
  assert.equal(s.hands[0].tea, 0)
  tick(s, 2)
  assert.equal(s.hands[0].tea, 250)
  assert.equal(s.partner.hands[0].tea, 200)
})

test('红壶在取件临界点提示换批，早取杯仍能用原茶', () => {
  const s = ready()
  s.hands[0] = base('blackMilk')
  s.book.queue.push({ id: 1, riderAt: s.blackPot.until - 3 })
  const step = () => blackGuide(s, 1, 0, { tea: 250 }, () => '右手')
  assert.match(blackHint(s, '接红茶'), /骑手.*另泡红茶/)
  assert.equal(step()[0], '洗红壶')
  assert.equal(s.blackPot.ml, 1000)
  s.book.queue[0].riderAt = s.time + 300
  assert.match(step()[1], /先做早取/)
  s.book.queue[0].riderAt = s.blackPot.until - 4
  assert.equal(step(), null)
  assert.match(blackHint(s, '接红茶'), /可|持签杯/)
})

test('三篮按真实截止时刻排序，同显一秒时也先救更急的一壶', () => {
  const s = start()
  tick(s, 18.5)
  s.steepedAt = s.time - 39.2
  s.reserve = {
    steepedAt: s.time - 39.7,
    leaves: { spent: false, rinse: 0 },
    tea: 0,
    brew: 0,
    flow: 0,
  }
  assert.equal(basketAlert(s), '备桶 1 秒 · 红壶 1 秒 · 主桶 1 秒')
  assert.equal(guide(s)[0], '备茶桶')
  tick(s, 0.35)
  assert.equal(guide(s)[0], '泡红茶')
  act(s, '泡红茶', 0)
  assert.equal(guide(s)[0], '泡茶')
  assert.equal(basketAlert(s), '主桶 1 秒')
})

test('合算分开扣两种茶，预占壶嘴和读档不重扣，错底、串茶与过期要重做', () => {
  let s = ready()
  s.phase = 'service'
  s.prepPage = 'gross'
  s.book.queue = [
    {
      id: 1,
      due: 300,
      qty: 2,
      left: 2,
      items: [{ drink: 'blackMilk' }, { drink: 'melon' }],
    },
    { id: 2, due: 300, qty: 1, left: 1, drink: 'blackPearl' },
  ]
  const note = () => teaPlanNote(s)[0]
  assert.match(note(), /茉莉 300 ml · 红茶 450 ml/)
  s.hands[0] = base('blackMilk')
  operate(s, '接红茶', 0)
  assert.match(note(), /红茶 200 ml/)
  s = reload(s)
  assert.match(note(), /红茶 200 ml/)
  tick(s, 1)
  const c = s.hands[0]
  c.mixedTea = true
  assert.match(note(), /红茶 450 ml/)
  delete c.mixedTea
  c.black = false
  assert.match(note(), /红茶 450 ml/)
  c.black = true
  c.until = s.time
  assert.match(note(), /红茶 450 ml/)
})

test('刚丢完渣的左手还脏，提示用空着的干净右手提篮', () => {
  const s = start()
  tick(s, 12)
  s.clean.hands[0] = true
  const [id, hint] = guide(s)
  assert.equal(id, '泡红茶')
  assert.match(hint, /右键/)
  act(s, id, 1)
  assert.equal(blackStage(s), '可接茶')
  assert.equal(s.clean.hands[0], true)
})

test('九杯交替，主动用签杯接尾茶省一包和一升水。正常定量仍按整杯换壶', () => {
  for (const recover of [false, true]) {
    let s = ready()
    for (const drink of [...Array(4).fill(['blackMilk', 'blackPearl']).flat(), 'blackPearl']) {
      s.hands[0] = base(drink)
      const need = drink === 'blackMilk' ? 250 : 200
      if (s.blackPot.ml < need) {
        const old = s.blackPot.until
        if (recover) {
          assert.match(blackHint(s, '接红茶'), /下壶补 150/)
          assert.match(operate(s, '接红尾茶', 0), /接尾茶 100/)
          tick(s, 0.24)
          assert.equal(s.hands[0].tea, 50)
          s = reload(s)
          tick(s, 1)
          assert.equal(s.hands[0].tea, 100)
        }
        act(s,'洗红壶',1)
        act(s,'倒掉',1)
        act(s,'清洗站',1)
        tick(s,4)
        act(s,'红茶包',1)
        act(s,'泡红茶',1)
        tick(s,12)
        act(s,'泡红茶',1)
        if (recover) assert.equal(s.hands[0].until,old)
      }
      const until = s.hands[0].until || s.blackPot.until
      operate(s,'接红茶',0)
      tick(s,1)
      assert.equal(s.hands[0].tea,need)
      assert.equal(s.hands[0].until,until)
    }
    assert.equal(s.ledger.water,recover ? 2 : 3)
    assert.equal(s.ledger.flows.红茶滤包,recover ? -400 : -600)
    assert.equal(s.blackPot.ml + s.ledger.blackWaste,recover ? 0 : 1000)
    assert.equal(s.ledger.redTailMl || 0,recover ? 100 : 0)
  }
})
test('尾茶不能抢搭档已接走的量，够一杯、余期不足、预计取件过期不动库存', () => {
  const s = room(ready())
  s.hands[0] = base('blackMilk')
  s.partner.hands[0] = base('blackPearl')
  Object.assign(s.positions[0], { x: -2.4, z: 2 })
  Object.assign(s.positions[1], { x: -1.7, z: 2 })
  const pour = (seat) => command(s, seat, { id: '接红尾茶', h: 0 })
  assert.match(pour(0), /够一杯/)
  s.blackPot.ml = 150
  const until = s.blackPot.until
  s.blackPot.until = s.time + 16
  assert.match(pour(0), /余期/)
  s.blackPot.until = until
  s.book.queue.push({ id: 1, pickupAt: until + 5, left: 1, qty: 1, due: until + 60 })
  assert.match(pour(0), /预订客最快 245 秒取，余期 240 秒/)
  s.book.queue = [{id:1,due:s.time+15}]
  assert.match(pour(0),/撤单/)
  s.book.queue = []
  assert.equal(s.blackPot.ml,150)
  assert.match(pour(1), /接尾茶 150/)
  pour(0)
  assert.equal(s.hands[0].dose,undefined)
  assert.equal(s.blackPot.ml,0)
  tick(s,1)
  assert.equal(s.partner.hands[0].tea,150)
  assert.equal(s.ledger.redTailMl,150)
})

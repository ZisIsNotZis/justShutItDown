import { closeReply } from '../../src/close-call.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, restore, act } from '../../src/shop.js'
import { liveAccount } from '../../src/live-account.js'
import { packaging, showPackaging } from '../../src/packaging.js'
import { room } from '../../src/coop.js'

const reload = (s) => restore(JSON.parse(JSON.stringify(s)))
const use = (s, ...ids) => ids.forEach((id) => act(s, id, 0))

test('三包在途与单包混价，隔夜拿五只退三只，剩余成本可追溯', () => {
  let s = fresh()
  use(s, '整包杯', '取杯', '订杯')
  const a = liveAccount(s)
  assert.equal(a.packaging.paid, 870)
  assert.equal(a.packaging.expense, 0)
  assert.equal(a.packaging.cups.left, 40)
  use(s, '打烊', '次日', '五连杯')
  assert.equal(packaging(s).cups.left, 40)
  use(s, 3, 4)
  assert.equal(packaging(s).cups.used, 0)
  s.slots[3].tea = s.slots[4].tea = 300
  s = reload(s)
  use(s, '五连杯')
  assert.deepEqual(packaging(s).cups, {
    start: 40,
    left: 38,
    used: 2,
    bought: 0,
    value: 827,
    paid: 0,
    expense: 43,
  })
  assert.equal(s.ledger.flows.杯材, undefined)
  assert.equal(s.history[0].packaging.cups.value, 870)
  assert.equal(s.history[0].net, a.net)
  assert.equal(s.history[0].packaging.change, 870)
  use(s, 3, '倒掉', 4, '倒掉')
  for (const h of [0, 1]) act(s, '清洗站', h)
  use(s, '打烊')
  assert.equal(s.day, 2)
  assert.match(closeReply(s, 2)[1], /¥0.43 是以前付过的/)
})
test('预付袋隔夜、拆摞挂架不计耗用；现金和库存调整分列，旧账不推断', () => {
  let s = fresh()
  use(s, '撑袋架', '订袋', '打烊', '次日', '收袋')
  assert.equal(packaging(s).bags.left, 20)
  use(s, '撑袋架', '打烊')
  const lines = []
  const report = () =>
    showPackaging(
      s.history,
      s.history.reduce((n, d) => n + d.net, 0),
      () => {},
      (...args) => lines.push(args),
    )
  report()
  assert.ok(lines.some(([k, v]) => k === '期末余货' && v === '¥3.00'))
  assert.equal(s.history[0].packaging.expense, 0)
  delete s.history[1].packaging
  lines.length = 0
  report()
  assert.equal(lines.length, 0)
})
test('双人持包与可退杯摞不算用掉，旧档整包缺成本到清空后重启', () => {
  const s = room()
  use(s, '整包杯')
  s.partner.hands[1] = s.hands[0]
  s.hands[0] = null
  assert.equal(packaging(s).expense, 0)
  const t = fresh()
  t.cupStock = 10
  delete t.ledger.openingPack
  assert.equal(packaging(reload(t)), undefined)
  use(t, '打烊', '次日')
  assert.equal(packaging(t).partial, true)
  t.cupStock = 0
  use(t, '打烊', '次日', '整包杯')
  assert.equal(packaging(t).cups.value, 240)
})

test('散杯余摞原价可退，拆出的两只与整件混价，跨日揭签归架不重复入库', () => {
  let s = fresh()
  use(s, '订杯', '五连杯', 3, 4)
  const a = liveAccount(s).packaging
  assert.equal(a.cups.refundable, 3)
  assert.equal(a.cups.left, 35)
  assert.equal(a.cups.value, 780)
  assert.equal(a.cups.expense, 0)
  const rows = []
  showPackaging([liveAccount(s)], 0, () => {}, (...r) => rows.push(r))
  assert.ok(rows.some(([k,v]) => k === '余杯中可退 3 只' && v === '¥0.90'))
  s = reload(s)
  use(s, '五连杯')
  s.slots[3].label = { void: true, id: 10 }
  s.slots[4].tea = 120
  assert.equal(packaging(s).cups.value, 668)
  use(s, '打烊', '次日', 3, '标签机', '取杯')
  assert.equal(s.cupStock, 1)
  assert.equal(packaging(s).cups.start, 31)
  assert.equal(packaging(s).cups.value, 668)
  assert.equal(packaging(s).expense, 0)
  use(s, '取杯', '倒掉')
  assert.equal(packaging(s).cups.used, 1)
  assert.equal(packaging(s).expense, 22)
  assert.equal(s.ledger.flows.杯材, undefined)
})

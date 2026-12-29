import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { liveAccount, showLiveAccount } from '../../src/live-account.js'
import { sixthMorning } from '../../tools/red-regular.mjs'
import { showMilkFlow, showMilkLoss } from '../../src/milk-loss.js'
import { week } from '../../src/week.js'

function text(account, render) {
  const lines = []
  const write = (k, v) => lines.push(k + ' ' + v)
  render(account, write, write)
  return lines.join('\n')
}

test('一盒经奶壶、杯口和柜底分三处报废，读档和试算不重记', () => {
  let s = fresh()
  for (const id of ['鲜奶', '定量奶壶', '鲜奶', '鲜奶', '鲜奶']) act(s, id, 0)
  act(s, '取杯', 1)
  act(s, 8, 1)
  act(s, 8, 0)
  assert.equal(s.ledger.wasteMilk, 0)
  act(s, '清洗站', 0)
  const snapshot = liveAccount(s)
  s = restore(JSON.parse(JSON.stringify(s)))
  tick(s, 3)
  act(s, 8, 1)
  act(s, '倒掉', 1)
  act(s, '洗手池', 1)
  assert.match(text(snapshot, showLiveAccount), /已取未结（账推） 130 ml/)
  assert.deepEqual(snapshot.milkLoss, { jug: 260 })
  assert.match(
    text(snapshot, showLiveAccount),
    /已弃鲜奶 260 ml[\s\S]*另弃开封奶 390 ml/,
  )
  const now = liveAccount(s)
  assert.equal(now.wasteMilk, 390)
  assert.deepEqual(now.milkLoss, { jug: 260, cup: 130 })
  assert.equal(now.halfLeft, undefined)
  act(s, '打烊', 0)
  const d = s.history[0]
  assert.equal(d.net, now.net)
  assert.deepEqual(d.milkLoss, { jug: 260, cup: 130, closing: 390 })
  assert.equal(d.halfLeft, 1)
  assert.equal(d.wasteMilk, 780)
  act(s, '次日', 0)
  assert.equal(s.ledger.milkLoss, undefined)
  assert.equal(s.history[0].wasteMilk, 780)
})

test('周账混有旧档只保留已知手动撤奶，未分项量不猜原因或大盒数量', () => {
  const history = [
    {
      day: 3,
      flows: {},
      wasteMilk: 780,
      milkLoss: { closing: 390, drained: 390 },
      milkLots: { drainedMl: 390 },
    },
    { day: 2, flows: {}, wasteMilk: 650, milkLots: { drainedMl: 130 } },
    { day: 1, flows: {}, wasteMilk: 130 },
  ]
  const d = week(history).current
  assert.equal(d.wasteMilk, 1560)
  assert.deepEqual(d.milkLoss, { closing: 390, drained: 520 })
  const summary = text(d, showMilkLoss)
  assert.match(summary, /未分项弃奶 650 ml/)
  assert.match(summary, /手动撤奶 520 ml/)
  assert.doesNotMatch(summary, /盒大奶/)
})

const flowText = (d) => text(d, (day, add, line) => showMilkFlow(day, line))
test('五天复购到九杯团单，按实际交杯核奶，旧日缺流水不猜', () => {
  const { history } = sixthMorning()
  assert.deepEqual(history[0].milkFlow, { opened: 1560, sent: 1170 })
  const rows = flowText(week(history).current)
  assert.match(rows, /4680 \/ 2210 ml/)
  assert.match(rows, /开封后报废 2470 ml/)
  assert.doesNotMatch(rows, /账差/)
  delete history[1].milkFlow
  assert.equal(flowText(week(history).current), '')
  const s = fresh()
  delete s.ledger.milkFlow
  assert.equal(restore(s).ledger.milkFlow.partial, true)
})
test('整盒离柜和过期不混入开封损耗，两天相反账差不得抵消', () => {
  const d = {
    milkFlow: { opened: 390, sent: 130 },
    milkLoss: { warm: 780, expired: 390, closing: 260 },
    wasteMilk: 1430,
  }
  assert.match(flowText(d), /开封后报废 260 ml$/)
  const days = [1420, 1440].map(wasteMilk => ({ ...d, wasteMilk }))
  assert.match(flowText({ days }), /账差.*20 ml/)
})

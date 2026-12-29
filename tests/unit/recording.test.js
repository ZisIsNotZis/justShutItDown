import test from 'node:test'
import assert from 'node:assert/strict'
import { recordingMorning, studio } from '../../tools/sim/simulate-studio.mjs'
import { tomorrow } from '../../tools/red-regular.mjs'
import { act, tick, restore } from '../../src/shop.js'
import { prepDemand } from '../../src/prep-screen.js'
import { trackPlaces } from '../../src/occupancy.js'
const start = recordingMorning()
test('第五天四轮广播剧，同一存档四种分工、四种站位、三档节奏，不预支第五天的收入', () => {
  assert.equal(start.money, 52.23)
  assert.equal(start.redStock.count, 0)
  assert.equal(prepDemand(start).redPots, 4)
  for (const route of [
    [],
    ['双热垫'],
    ['请店员', '店员装袋'],
    ['请备料员', '店员备瓜'],
  ]) {
    for (const reach of [0, 0.35, 0.7, 1])
      for (const delay of [0.3, 1, 1.5]) {
        const s = structuredClone(start)
        for (const id of route) act(s, id, 0)
        let loaded = false
        const r = studio(
          s,
          reach,
          delay,
          (state) => {
            if (!loaded && state.prepper?.hands[0]?.tool === '湿茶包') {
              Object.assign(state, restore(JSON.parse(JSON.stringify(state))))
              loaded = true
            }
          },
          false,
          !!s.prepper,
        )
        assert.equal(
          r.served,
          12,
          JSON.stringify([route, reach, delay, r.log.slice(-3)]),
        )
        assert.equal(s.ledger.flows.售茶, 10800)
        assert.equal(s.ledger.flows.红茶滤包, -800)
        assert.equal(s.blackPot.ml, 0)
        if (s.prepper) {
          assert.ok(loaded)
          assert.equal(s.prepper.redBrews, 4)
          assert.equal(s.prepper.redLifts, 4)
          assert.equal(s.prepper.redOrder, undefined)
        }
        if (reach === 0.35 && delay === 1) {
          const next = tomorrow(s)
          assert.equal(next.day, 6)
          const report = next.history.find((d) => d.day === 5)
          assert.equal(report.flows.赌约奖金, 2000)
          assert.equal(
            report.flows.工资 ?? 0,
            route[0]?.startsWith('请') ? -2400 : 0,
          )
          assert.equal(
            report.flows.设备 ?? 0,
            route[0] === '双热垫' ? -3800 : 0,
          )
          assert.equal(
            Math.round(next.money * 100),
            5223 + Object.values(report.flows).reduce((a, b) => a + b, 0),
          )
          if (route.includes('请备料员'))
            assert.equal(report.prepper.redLifts, 4)
        }
      }
  }
})
function shift() {
  const s = structuredClone(start)
  for (const id of ['请备料员', '店员备瓜', '接单开关', '接单开关', '店员红壶'])
    act(s, id, 0)
  return s
}
test('多人派工看单号与预算，换单或重复包不能沿用上一份授权', () => {
  const s = shift()
  const places = trackPlaces()
  const prior = places.snapshot(s)
  const packet = { id: '店员红壶', revision: prior.店员红壶 }
  assert.match(act(s, '店员红壶', 0), /最多 4 壶/)
  assert.match(places.changed(s, packet), /状态已变/)
  act(s, '店员红壶', 1)
  act(s, '店员红壶', 0)
  const snap = places.snapshot(s)
  s.book.queue[0].id++
  assert.match(
    places.changed(s, { ...packet, revision: snap.店员红壶 }),
    /状态已变/,
  )
})
test('撤单就停，壶有尾茶绝不自动倒掉', () => {
  const s = shift()
  act(s, '店员红壶', 0)
  s.blackPot = { ml: 35, ready: 0, until: 240 }
  tick(s, 3)
  assert.equal(s.blackPot.ml, 35)
  s.blackPot.ml = 0
  s.book.queue = []
  tick(s, 2)
  assert.equal(s.prepper.redOrder, undefined)
  assert.equal(s.ledger.blackBrews, undefined)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { guide } from '../../src/guide.js'
import { prepDemand } from '../../src/prep-screen.js'
for (const key of ['blackLemon', 'hotBlackLemon'])
  test(key + ' 跟单从空壶到交付', () => {
    let s = fresh()
    s.book.locals = 2
    act(s, '下架melon', 0)
    act(s, '上架' + key, 0)
    act(s, '接单开关', 0)
    tick(s, 27)
    act(s, '接单开关', 0)
    assert.equal(s.book.queue[0].drink, key)
    assert.equal(prepDemand(s).black, key === 'blackLemon' ? 300 : 350)
    const seen = []
    for (let i = 0; i < 700 && !s.served; i++) {
      const [id, l] = guide(s)
      if (seen.at(-1) !== l) seen.push(l)
      if (!/等绿灯|等三格|浸泡中|盯住|冲洗中|等奶糖出料/.test(l))
        act(s, id ?? '摇匀', /右键|按住 E/.test(l) ? 1 : 0)
      tick(s, 0.2)
      if (i === 32) s = restore(JSON.parse(JSON.stringify(s)))
    }
    assert.equal(s.served, 1, seen.slice(-14).join(' / '))
    assert.equal(s.ledger.flows.售茶, 900)
    assert.equal(s.ledger.flows.柠檬片, -120)
    assert.equal(s.ledger.flows.红茶滤包, -200)
  })

import { serveRed } from '../../tools/red-regular.mjs'
test('连买三天带来录音棚三杯，冷热共用一壶', () => {
  const s = studioMorning()
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  assert.equal(s.book.queue[0].event, '隔壁录音棚')
  assert.equal(prepDemand(s).redPots, 1)
  serveRed(s, 3)
  assert.equal(s.ledger.blackBrews, 1)
  assert.equal(s.blackPot.ml, 0)
  assert.equal(s.ledger.flows.售茶, 2700)
})

import { studioMorning, studio } from '../../tools/sim/simulate-studio.mjs'
test('单热垫双手换杯，四种走位和六档动作间隔都不拆盖，复现中途读档', () => {
  const start = studioMorning()
  for (const reach of [0, 0.35, 0.7, 1])
    for (const delay of [0.15, 0.3, 0.5, 0.7, 1, 1.5]) {
      let swapped = false
      const s = structuredClone(start)
      const result = studio(s, reach, delay, (state) => {
        if (!swapped && state.hands.every((c) => c?.black)) {
          Object.assign(state, restore(JSON.parse(JSON.stringify(state))))
          swapped = true
          assert.equal(guide(state)[0], 1)
        }
      })
      assert.ok(swapped)
      assert.equal(result.served, 3)
      assert.equal(s.ledger.flows.售茶, 2700)
      assert.equal(result.log.filter((row) => row[1] === '揭盖').length, 0)
      assert.equal(s.blackPot.ml, 0)
    }
})

test('下一杯用尽尾茶，手里有足量就换垫，壶里差一毫升不提前抢签', () => {
  let checked = false
  studio(studioMorning(), 0.35, 1.5, (s) => {
    if (!checked && s.slots[1]?.black && s.hands.every((c) => !c)) {
      const clone = structuredClone(s)
      clone.blackPot.ml = 349
      assert.notEqual(guide(clone)[0], '取杯')
      checked = true
    }
    if (
      s.slots[1]?.infused === 4 &&
      s.hands[0]?.tea === 350 &&
      !s.hands[0].dose
    ) {
      const clone = structuredClone(s)
      clone.blackPot.ml = 0
      assert.match(guide(clone)[1], /空手取绿灯杯/)
      checked = 'empty'
    }
  })
  assert.equal(checked, 'empty')
})

test('走到工位中心再操作，先做完一杯再取杯的对照组要抽两杯复温', () => {
  const morning = studioMorning()
  const serial = studio(structuredClone(morning), 0, 1.5, undefined, true)
  const relay = studio(morning, 0, 1.5)
  assert.equal(serial.served, 3)
  assert.equal(relay.served, 3)
  assert.equal(serial.log.filter((row) => row[1] === '揭盖').length, 2)
  assert.ok(relay.time < serial.time && relay.walked < serial.walked)
})

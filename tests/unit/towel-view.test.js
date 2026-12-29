import test from 'node:test'
import assert from 'node:assert/strict'
import { Group } from 'three'
import { fresh, act, tick } from '../../src/shop.js'
import { wipeContact } from '../../src/cleaning-view.js'
import { colorTowel, towelModel } from '../../src/towel-view.js'

test('折布实物逐次浸湿，保持同一网格，换布后恢复原色', () => {
  const rag = towelModel(new Group())
  const attr = rag.geometry.attributes.color
  const initial = attr.array.slice()
  let before = Infinity
  for (let n = 0; n <= 12; n++) {
    colorTowel(rag, n)
    const energy = attr.array.reduce((a, b) => a + b, 0)
    assert.ok(energy < before, '第 ' + n + ' 擦')
    before = energy
    const v = attr.version
    colorTowel(rag, n)
    assert.equal(attr.version, v)
  }
  colorTowel(rag, 0)
  assert.deepEqual(attr.array, initial)
})

test('点按松开仍能看见这一擦，持续擦不复位，跨面转腕，空擦和湿透不续播', () => {
  const s = fresh()
  Object.assign(s.clean, { bench: 2, sensorSmear: 2 })
  act(s, '抹布', 0)
  const item = s.hands[0]
  act(s, '切瓜', 0)
  assert.equal(wipeContact(item, s.time), undefined)
  act(s, '暴锤', 0)
  tick(s, 0.14)
  act(s, '暴锤', 0)
  const hit = wipeContact(item, s.time)
  assert.equal(hit.reach, 1)
  assert.equal(hit.vertical, false)
  assert.ok(Math.abs(hit.x + 1.1) <= 0.106)
  s.clean.cloth = 11
  act(s, '杯签感应', 0)
  tick(s, 0.12)
  assert.equal(wipeContact(item, s.time).vertical, true)
  act(s, '杯签感应', 0)
  tick(s, 0.21)
  assert.equal(wipeContact(item, s.time), undefined)
  assert.equal(s.clean.sensorSmear, 1)
  act(s, '清洗站', 0)
  assert.ok(!item.stroke)
})

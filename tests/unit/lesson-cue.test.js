import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh } from '../../src/shop.js'
import { lessonCue } from '../../src/lesson-cue.js'
import { stationLesson } from '../../src/lessons.js'
import { lookup } from '../../src/counter-help.js'
test('找不到工位时按带做查课，收起后按准星，等待时不猜另一台机器', () => {
  const s = fresh()
  const find = (step) => lessonCue(s, step, '鲜奶').station
  assert.equal(stationLesson(find(['收货', '拿瓜箱'])).id, 'wash')
  assert.equal(stationLesson(find([1, '放杯'])).id, 'tap')
  assert.equal(stationLesson(find(null)).id, 'mixing')
  assert.equal(find([null, '等搭档搬箱']), undefined)
  assert.equal(find([null, '等珍珠焖好，再提篮']), '珍珠锅')
  assert.equal(find(['摇匀', '按住 Q']), '鲜奶')
})
test('设备危险优先查课，提示同时保留其他倒计时', () => {
  const s = fresh()
  const get = () => lessonCue(s, ['切瓜', '左键切瓜'], '切瓜')
  s.kitchen.pot = { stage: 'boiling', end: s.time + 4, stirs: 1 }
  assert.equal(get().station, '珍珠锅')
  s.open = true
  assert.equal(get().station, '茶阀')
  assert.match(get().text, /快关红阀.*珍珠还差2下/)
  s.open = false
  s.kitchen.pot.stirs = 3
  s.jug = { running: true, dock: { tea: 300 } }
  assert.equal(get().station, '分茶壶')
  assert.match(lookup(get().station)[0].detail, /下层阀/)
})
test('超量杯按已显示的补救动作选说明，不把混料倒回桶', () => {
  const help = (step) => lookup(lessonCue(fresh(), step).station)[0].detail
  assert.match(help(['取杯', '右键另拿空杯分走余茶，原签留着']), /细倒/)
  assert.match(
    help(['倒掉', '已混料，茶超过 310 ml 上限 · 补印签']),
    /不能倒回/,
  )
})

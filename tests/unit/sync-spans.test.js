import { test } from 'node:test'
import assert from 'node:assert/strict'
import { encoder, receiver } from '../../src/sync.js'

function labels() {
  return Array.from({ length: 200 }, (_, n) => ({
    n,
    id: n < 100 ? 1 : 2,
    note: '西瓜🍉 "去冰"\\双份\n珍珠',
    at: n * 0.16,
  }))
}

test('两百张签分席取走、撕回、补打、跳帧和重连，只按最后一次实际下发的内容还原', () => {
  const s = {
    printer: { until: 10, roll: labels() },
    book: { queue: labels() },
  }
  const view = {}
  let send = encoder(true, true)
  const receive = receiver()
  function step() {
    const packet = send(s, 1, '上工')
    receive(view, JSON.parse(packet))
    assert.deepEqual(view, s)
    return packet
  }
  const size = step().length
  const old = view.printer.roll
  s.printer.roll.shift()
  const torn = step()
  assert.ok(torn.length < 150 && JSON.parse(torn).edits.printer)
  assert.equal(old.length, 200)
  assert.equal(send(s, 1, '上工'), null)
  view.printer.roll.reverse()
  view.book.queue[1].note = '本地显示'
  const batch = s.printer.roll.splice(39, 5)
  s.book.queue[4].note = '西瓜🍊 "去冰"\\双份\n珍珠'
  s.printer.roll.unshift(...batch)
  s.printer.roll.push(...labels().slice(20, 40))
  step()
  s.printer.roll.splice(3, 200)
  step()
  delete s.printer
  step()
  s.printer = { roll: labels() }
  step()
  send = encoder(true, true)
  assert.ok(step().length >= size - 30)
  s.printer.roll.pop()
  step()
})

test('未协商时仍发原字段，双方可独立升级，旧版静止帧不误发', () => {
  for (const [compact, spans] of [
    [false, true],
    [true, false],
    [true, true],
  ]) {
    const send = encoder(compact, spans)
    const receive = receiver()
    const s = { book: { queue: labels() } },
      view = {}
    receive(view, JSON.parse(send(s, 0, '休息')))
    s.book.queue[0].n++
    const f = JSON.parse(send(s, 0, '休息'))
    assert.equal(!!f.edits, compact && spans)
    receive(view, f)
    assert.deepEqual(view, s)
    assert.equal(send(s, 0, '休息'), null)
  }
})

test('百杯卷同时双贴和补打，动画消失或打印时钟变化不会重发余签', () => {
  const send = encoder(true, true),
    receive = receiver(),
    view = {}
  const s = { printer: { until: 32, roll: labels() } }
  receive(view, JSON.parse(send(s, 0, '上工')))
  for (const animate of [true, false]) {
    if (animate) {
      s.printer.roll.splice(0, 2)
      s.printer.pair = { day: 1, numbers: [1, 2], at: 33 }
    } else {
      delete s.printer.pair
      s.printer.until = 37
      s.printer.roll.push({ n: 1, at: 37 })
    }
    const packet = send(s, 0, '上工')
    assert.ok(packet.length < 220 && JSON.parse(packet).edits.printer)
    receive(view, JSON.parse(packet))
    assert.deepEqual(view, s)
  }
})

test('账本满三十天后连跳两天只寄新账，若同日旧账有修订则完整替换', () => {
  const world = {
    history: Array.from({ length: 30 }, (_, i) => ({ day: 30 - i, cups: 100 })),
  }
  const send = encoder(true, true),
    receive = receiver(),
    view = {}
  function step() {
    const data = JSON.parse(send(world, 1, '上工'))
    receive(view, data)
    assert.deepEqual(view, world)
    return data
  }
  step()
  view.history[0].cups = 0
  world.history.unshift({ day: 32 }, { day: 31 })
  world.history.length = 30
  assert.deepEqual(step().edits.history, [28, [{ day: 32 }, { day: 31 }]])
  world.history.unshift({ day: 33 })
  world.history[20].cups = 99
  assert.deepEqual(step().patch.history, world.history)
})

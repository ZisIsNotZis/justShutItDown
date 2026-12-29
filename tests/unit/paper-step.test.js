import { test } from 'node:test'
import assert from 'node:assert/strict'
import { paperStep } from '../../src/paper-step.js'

test('店主、搭档、两名员工各自踩皱脚下纸带，出纸口和远处不动', () => {
  for (let seat = 0; seat < 4; seat++) {
    const paper = paperStep(240)
    const pos = {
      getX: () => -0.112,
      getZ: (i) => (i - 2) * 0.035,
      getY: () => 0.02,
    }
    const people = []
    const walk = (x, offset = 1, length = 20) => {
      people[seat] = x == null ? null : { x, z: 0.28 }
      return paper.walk(pos, length, offset, 1, 20, ...people)
    }
    assert.equal(walk(0), false)
    assert.equal(walk(0.9), false)
    assert.equal(walk(1), true)
    assert.ok(paper.drag[18] > 0.06 && paper.lift[17] > 0)
    assert.equal(paper.drag[10], 0)
    assert.equal(paper.drag[12], 0)
    assert.equal(walk(1), false)
    assert.equal(walk(null), false)
    assert.equal(walk(1.1), false)
    walk(1.1, 1, 17)
    assert.equal(paper.drag[18], 0)
    assert.ok(paper.drag[17] > 0)
    assert.equal(walk(1.1, 0), true)
    assert.ok(paper.drag.every((d) => !d))
  }
})

import { encoder, merge } from '../../src/sync.js'
import { restore, tick } from '../../src/shop.js'
import { rush } from '../../tools/sim/simulate-party.mjs'
import { paperBend } from '../../src/paper-step.js'

test('百杯房间由搭档踩出褶皱，两席同步、读档续走、撕完撤销，移动不重发整卷', () => {
  let s = rush()
  const clients = [{}, {}]
  const encoders = [encoder(true), encoder(true)]
  function send() {
    return clients.map((client, i) => {
      const frame = JSON.parse(encoders[i](s, i, '上工'))
      merge(client, frame)
      assert.deepEqual(client.paperCreases, s.paperCreases)
      return frame
    })
  }
  const { cx, z } = paperBend(17)
  const walk = (x) => tick(s, 0.05, [], true, { x: 3, z }, { x, z })
  walk(cx - 0.15)
  send()
  walk(cx)
  assert.ok(s.paperCreases[17])
  for (const frame of send()) assert.ok(!frame.patch.printer)
  walk(cx + 0.05)
  for (const frame of send()) {
    assert.ok(frame.updates.paperCreases)
    assert.ok(!frame.patch.printer)
  }
  const saved = JSON.parse(JSON.stringify(s))
  s = restore(structuredClone(saved))
  walk(cx - 0.1)
  assert.deepEqual(s.paperCreases, saved.paperCreases)
  walk(cx - 0.2)
  assert.notDeepEqual(s.paperCreases, saved.paperCreases)
  send()
  s.printer.roll.length = 12
  walk(cx)
  assert.ok(!s.paperCreases?.[17])
  send()
  s.printer.roll.length = 0
  walk(cx)
  assert.equal(s.paperCreases, undefined)
  send()
})

import { walkPaper, trayBend } from '../../src/paper-step.js'
import { printerTravel } from '../../src/layout.js'
import { stepped } from '../../src/paper-marks.js'
test('长卷跨两次扩容，原有折痕不丢，脚下第 257 道折痕随出纸换签，读档不串号', () => {
  let s = rush()
  const ticket = s.printer.roll[0]
  const add = (n) => {
    while (s.printer.roll.length < n)
      s.printer.roll.push({
        ...ticket,
        id: 998,
        n: s.printer.roll.length + 1,
        at: s.time,
      })
  }
  const foot = (k, dx = 0) => {
    const { cx, z } = paperBend(k)
    walkPaper(s, { x: cx + dx, z })
  }
  add(240)
  foot(17, -0.1)
  foot(17)
  const crease = s.paperCreases[17]
  assert.ok(crease)
  add(241)
  foot(17)
  add(500)
  foot(257, -0.1)
  assert.equal(s.paperCreases[17], crease)
  foot(257)
  assert.ok(s.paperCreases[257])
  assert.ok(stepped(s, s.printer.roll[243]))
  s = restore(JSON.parse(JSON.stringify(s)))
  foot(257)
  assert.ok(s.paperCreases[257])
  assert.ok(stepped(s, s.printer.roll[243]))
  add(510)
  foot(257)
  foot(257, 0.03)
  assert.ok(stepped(s, s.printer.roll[253]))
})
test('千张连续进纸时两档均在店内，折盒顶层低于出纸口', () => {
  for (let k = 0; k <= 1000; k += 0.25) {
    const { cx, y, z } = paperBend(k)
    assert.ok(cx + printerTravel + 0.112 + 0.095 < 4.2 && cx - 0.207 > -3)
    assert.ok(y > 0 && z > 0.56 && z < 2.55)
    assert.ok(trayBend(k, 1000).y <= 1.453)
  }
})

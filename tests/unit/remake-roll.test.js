import { room, command } from '../../src/coop.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, restore } from '../../src/shop.js'
import { clipId, clips, enqueue, nextLabel } from '../../src/labels.js'
import { remakeRoll } from '../../tools/remake-roll.mjs'

test('百杯印到二十号时补一号，急印保留纸头和总工时，普通机排尾', () => {
  const a = remakeRoll(false),
    b = remakeRoll(true)
  assert.deepEqual(a.printer.roll.slice(0, 19), b.printer.roll.slice(0, 19))
  assert.equal(b.printer.roll[18].n, 20)
  assert.equal(b.printer.roll[19].n, 1)
  assert.equal(a.printer.roll.at(-1).n, 1)
  assert.equal(a.printer.until, b.printer.until)
  assert.equal(b.printer.until.toFixed(2), '16.16')
  assert.equal(b.printer.roll[19].at.toFixed(2), '3.36')
  assert.equal(new Set(b.printer.roll.map((l) => l.n)).size, 100)
  tick(b, 0.25)
  assert.equal(nextLabel(b).n, 2)
  tick(b, 0.02)
  assert.equal(nextLabel(b).n, 1)
})

test('先到期的另一单仍排在退杯补签前，已开印的不动', () => {
  const s = remakeRoll(true)
  const short = {
    id: 2,
    qty: 1,
    left: 1,
    drink: 'melon',
    ice: true,
    due: s.time + 20,
  }
  s.book.queue.unshift(short)
  enqueue(s, short)
  assert.deepEqual(
    s.printer.roll.slice(18, 21).map((l) => [l.id, l.n]),
    [
      [1, 20],
      [2, 1],
      [1, 1],
    ],
  )
})

test('旧存档未标退杯，恢复后同款分夹，搭档迟到的原签请求不撕补签', () => {
  const old = remakeRoll(false)
  delete old.printer.roll.at(-1).remake
  old.rushPrinter = true
  const s = restore(JSON.parse(JSON.stringify(old)))
  assert.equal(s.printer.roll[19].n, 1)
  tick(s, 15)
  const [plain, redo] = clips(s)
  assert.deepEqual([plain.count, redo.count], [99, 1])
  const paired = room(structuredClone(s))
  paired.positions[0].x = -2.7
  assert.match(
    command(paired, 0, { id: '选签1/1', h: 0, clipRemake: false }),
    /有变/,
  )
  assert.match(
    command(paired, 0, { id: '选签1/1', h: 0, clipRemake: true }),
    /补签/,
  )
  act(s, clipId(redo.first), 1)
  assert.deepEqual(
    s.hands[1].strip.map((l) => l.n),
    [1],
  )
  act(s, clipId(plain.first), 0)
  assert.deepEqual(
    s.hands[0].strip.map((l) => l.n),
    [2, 3, 4, 5, 6],
  )
  act(s, '标签机', 1)
  assert.equal(clips(s)[0].first.remake, true)
})

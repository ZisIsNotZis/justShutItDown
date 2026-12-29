import { shareDairy } from '../../src/staff.js'
import { guide } from '../../src/guide.js'
import assert from 'node:assert/strict'
import { runFestival } from './simulate-festival.mjs'
import { act } from '../../src/shop.js'
import { moveStation } from '../../src/layout.js'
import { writeFileSync } from 'node:fs'
const base = runFestival().s
for (const id of ['次日', '接校庆', '动线屏', '当班手环']) act(base, id, 0)
const results = []
let learned
const modes = [
  'far',
  'near',
  'staff',
  'both',
  'tap',
  'prep',
  'full',
  'warm',
  'help',
]
for (const mode of modes) {
  const s = structuredClone(base)
  const crew = !['far', 'near'].includes(mode)
  const near = !['far', 'staff'].includes(mode)
  if (near) moveStation(s, '标签机')
  if (crew) for (const id of ['请店员', '店员装袋', '店员补冰']) act(s, id, 0)
  const teach = ['full', 'warm', 'help'].includes(mode)
  if (teach || mode === 'tap' || mode === 'prep') {
    for (const id of ['阀旁接杯', '临期先递']) act(s, id, 0)
    if (teach) act(s, '店员奶糖', 1)
    if (mode !== 'tap')
      for (const id of [
        '请备料员',
        '店员备瓜',
        '店员收奶',
        '店员订奶',
        '店员干珠',
        '店员煮珠',
      ])
        act(s, id, 0)
  }
  // Counterfactual replay. Transfer only demonstrated portion sizes.
  if (mode === 'warm' || mode === 'help') {
    s.pearlLessons = structuredClone(learned)
    act(s, '店员珍珠', 0)
    assert.ok(s.staff.portionDuty)
  }
  const counts = {}
  const { work } = runFestival(s, true, 1, false, 'manual', {
    physical: true,
    finishCrew: crew,
    pipeline: crew,
    teach,
    help: mode === 'help',
    onHelp(state, id) {
      assert.equal(guide(state, undefined, undefined, true)[0], id)
      if (id === '珍珠锅' && !counts[id]) {
        const copy = structuredClone(state)
        const hint = () => shareDairy(copy, copy.hands[0], copy.book.queue[0])
        assert.equal(hint(), id)
        const left = copy.kitchen.pot.left
        copy.kitchen.pot.left = 2
        assert.equal(hint(), undefined)
        copy.kitchen.pot.left = left
        copy.staff.task = '舀珍珠'
        copy.staff.progress = 0.1
        assert.equal(hint(), undefined)
      }
      counts[id] = (counts[id] ?? 0) + 1
    },
  })
  if (mode === 'full') {
    learned = s.pearlLessons
    assert.deepEqual(Object.keys(learned), ['1', '2'])
  }
  if (mode === 'help') {
    assert.ok(counts.鲜奶 && counts.糖泵 && counts.珍珠锅)
    console.log('连续跟单分担', counts)
  }
  const a = s.bands[0].current
  assert.equal(s.served, 100)
  assert.equal(s.book.reviews[0].kind, '好评')
  assert.equal(Boolean(s.printerNear), near)
  assert.ok(Math.abs(a.metres - work.walked) < 0.001)
  if (process.argv[2])
    writeFileSync(process.argv[2] + '-' + mode + '.json', JSON.stringify(a))
  results.push({
    mode,
    店主米: Math.round(a.metres),
    空手米: Math.round(a.distances[0]),
    阿满米: Math.round(s.monitor.current.metres),
    小禾米: Math.round(s.ledger.prepMotion?.metres ?? 0),
    等单秒: s.book.reviews[0].wait,
    经营差额元: s.history[0].net / 100,
  })
}
console.table(results)

import test from 'node:test'
import assert from 'node:assert/strict'
import { shift } from '../../tools/sim/simulate-mixed.mjs'
test('从第五天冷机到收摊，十三杯混单用同样的茶和瓜比较四种交接', () => {
  const rows = []
  for (const stand of [1.54, 1.72])
    for (const dual of [false, true]) {
      const group = ['single', 'batch', 'overlap', 'rolling'].map((route) =>
        shift({ stand, dual, route }),
      )
      rows.push(...group)
      const [single, batch, overlap, rolling] = group
      assert.ok(rolling.seconds < single.seconds)
      assert.ok(batch.walk < single.walk)
      assert.ok(
        rolling.valveWait < overlap.valveWait &&
          overlap.valveWait < batch.valveWait,
      )
    }
  console.table(rows)
})
test('混单同路线对照，手投和两种派茶都能接一升，不堵后台', () => {
  const rows = []
  for (const stand of [1.54, 1.72])
    for (const dual of [false, true])
      for (const route of ['single', 'batch', 'overlap', 'rolling'])
        for (const [reserve, queue] of [
          ['manual', false],
          ['crew', false],
          ['crew', true],
        ]) {
          const d = shift({ stand, dual, route, queue, reserve })
          if (reserve === 'crew') assert.equal(d.reserve, 1)
          assert.equal(d.feed, 1000)
          rows.push({ ...d, mode: reserve })
        }
  console.table(rows)
})

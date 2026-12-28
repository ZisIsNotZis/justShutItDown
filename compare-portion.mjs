import { earned } from './simulate-office.mjs'
import { line } from './simulate-line.mjs'
import assert from 'node:assert/strict'

const start = earned()
const rows = []
const stripSweep = process.argv.includes('--strip')
const comparePump = stripSweep || process.argv.includes('--pump')
for (const mode of comparePump ? ['manual', 'pump', 'fill'] : ['manual'])
  for (const reach of [0, 0.2, 0.38])
    for (const fruitRoute of ['counter', 'tray'])
      for (const portion of stripSweep ? [true] : [false, true]) {
        const rowAuto = mode !== 'manual'
        const rowFill = mode === 'fill'
        const s = structuredClone(start)
        const { seconds, walked, actions, prepMetres, staffMetres } = line({
          s,
          scaled: comparePump,
          stripSweep,
          rowAuto,
          rowFill,
          portion,
          fruitRoute,
          reach,
          specialist: true,
          receiving: true,
          physical: true,
          stand: 1.8,
          rolling: true,
          cleaner: true,
          openFirst: true,
        })
        const d = s.history[0]
        assert.equal(s.served, 100)
        assert.equal(d.autoRows || 0, rowAuto ? 20 : 0)
        assert.equal(d.rowDraws || 0, rowFill ? 20 : 0)
        assert.equal(d.pumpFills, 100)
        assert.equal(d.staffFruitCups || 0, portion ? 100 : 0)
        assert.equal(Object.values(d.groups)[0].bags, 25)
        assert.equal(d.flows.打包袋, -625)
        assert.equal(d.errors, 0)
        assert.equal(d.wasteFruit, 0)
        rows.push({
          ...(comparePump ? { mode } : {}),
          reach,
          fruitRoute,
          portion,
          seconds,
          walked,
          actions,
          prepMetres,
          staffMetres,
          net: d.net / 100,
        })
      }
console.log(JSON.stringify(rows, null, 2))

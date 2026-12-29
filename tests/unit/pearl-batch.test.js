import test from 'node:test'
import assert from 'node:assert/strict'
import { runDouble } from '../../tools/sim/simulate-pearl-batch.mjs'
for (const first of [false, true])
  for (const dt of [0.25, 0.31, 0.4, 0.55]) {
    test(
      '双珠四杯，' + (first ? '整锅起手' : '空锅起手') + '，动作间隔 ' + dt,
      () => {
        for (const stock of [0, 1, 2, 6])
          for (const stand of [false, true])
            for (const spray of [false, true]) {
              const options = { first, dt, stock, stand, spray }
              const { s, margin, saved, pots, transferred } = runDouble(options)
              assert.deepEqual(
                [s.served, s.ledger.flows.售茶, s.ledger.errors, s.ice.bin],
                [4, 5600, 0, 0],
                JSON.stringify(options),
              )
              assert.ok(saved && margin >= 0)
              assert.deepEqual(pots, first ? [3] : [3, 6])
              assert.equal(transferred, first ? 2 : 3)
              assert.equal(s.kitchen.pot.left + s.kitchen.tray.left, 1)
            }
      },
    )
  }

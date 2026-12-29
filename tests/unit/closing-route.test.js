import test from 'node:test'
import assert from 'node:assert/strict'
import { closeRoute, stations } from '../../tools/sim/simulate-closing-route.mjs'

test('首杯后换五种布局和五种站距，清皮分工都能收班，店主少走路且台面擦净', () => {
  for (const layout of stations) {
    for (const reach of [0, .25, .45, .6, .75]) {
      const alone = closeRoute(layout, false, reach)
      const shared = closeRoute(layout, true, reach)
      assert.ok(shared.metres < alone.metres)
      assert.ok(shared.actions < alone.actions)
      assert.ok(shared.staffMetres > 0)
      assert.equal(shared.wipes, 9)
      assert.ok(shared.seconds > 0 && alone.seconds > 0)
    }
  }
})

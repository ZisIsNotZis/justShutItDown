import test from 'node:test'
import assert from 'node:assert/strict'
import { runIceRoute, stagedIceRoute } from '../../tools/sim/simulate-twin-route.mjs'
import { guide } from '../../src/guide.js'
import { strokeTime } from '../../src/blender.js'

test('四杯冰沙三种路线均交付，按键省十次，快速操作时绕行反而更晚装好', () => {
  for (const t of [0.12, 0.24, 0.4]) {
    const [front, back, pair] = ['前台', '后机', '双口'].map((m) =>
      runIceRoute(m, t),
    )
    assert.equal(front.actions - pair.actions, 10)
    assert.equal(back.metres, pair.metres)
    assert.ok(pair.metres > front.metres)
    assert.ok(pair.margin > 0 && front.margin > 0 && back.margin > 0)
    if (t === 0.12) assert.ok(front.placed < pair.placed)
    if (t === 0.4) assert.ok(front.pickup > pair.pickup)
  }
})
for (const front of [false, true])
  test('跟单双手接力，冲洗时取下一对 · ' + (front ? '前台' : '后机'), () => {
    const { s, wait, use } = stagedIceRoute('双口')
    if (front) use('装双口', 1)
    for (let i = 0; i < 150 && !s.served; i++) {
      const [id, text] = guide(s)
      if (id == null || /自动搅打中|冲洗中|自动合盖|等接杯/.test(text)) {
        wait(0.25)
        continue
      }
      const h = text.startsWith('右键') ? 1 : 0
      const dual = id === '制冰机' && text.includes('空格')
      const flow = id === '搅拌机' && s.hands[h]
      use(
        dual ? '双口出冰' : id,
        h,
        flow ? strokeTime + 0.01 : dual ? 0.36 : 0.24,
      )
    }
    assert.equal(s.served, 4)
    assert.equal(s.ledger.twinPress ?? 0, front ? 0 : 2)
    assert.equal(front ? 12 - s.ice.bin : s.ledger.twinIce, 12)
    assert.equal(s.ledger.flows.售茶, 4800)
  })

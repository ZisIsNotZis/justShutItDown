import assert from 'node:assert/strict'
import { earned } from './simulate-office.mjs'
import { line } from './simulate-line.mjs'
for (const refill of [false, true])
  for (const mode of [false, true, 18, 19, '定量']) {
    const maker = !!mode,
      stopMakerAtBatch = typeof mode === 'number' ? mode : null
    const s = earned()
    const result = line({
      s,
      maker,
      iceLimit: mode === '定量' ? 100 : 0,
      stopMakerAtBatch,
      rolling: true,
      refill,
      advance: true,
    })
    const d = s.history[0]
    assert.equal(d.cups, 100)
    assert.equal(d.flows.售茶, 70000)
    assert.equal(d.flows.前台制冰水电 ?? 0, -(d.madeIce ?? 0) || 0)
    if (maker) assert.equal(s.maker.on, false)
    if (mode === '定量') {
      assert.equal(d.madeIce, 100)
      assert.equal(d.wasteIce, 0)
    }
    console.log({
      refill,
      mode,
      time: result.seconds.toFixed(1),
      metres: result.staffMetres.toFixed(1),
      moved: d.staffIce ?? 0,
      made: d.madeIce ?? 0,
      waste: d.wasteIce,
      net: d.net,
      cash: s.money,
    })
  }

import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { doubleMorning } from '../../tools/sim/simulate-pearl-batch.mjs'
import { act } from '../../src/shop.js'
import { openShop } from './browser-fixture.mjs'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = doubleMorning()
  for (const id of ['请店员', '店员冰袋', '接单开关', '接单开关']) act(s, id, 1)
  s.stance = { x: -2.64, z: 1.92, yaw: -2.38, pitch: -0.37 }
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const approach = await p.evaluate(() => {
    step(3)
    for (let i = 0; i < 60; i++) {
      step(0.08)
      const state = read()
      if (state.staff.target === '制冰机' && state.staff.progress === 2)
        return state
    }
    return read()
  })
  assert.equal(approach.staff.finishSide, 1)
  assert.equal(approach.staff.progress, 2)
  assert.equal(approach.ice.reserve, 24)
  await p.screenshot({ path: 'liner-side.jpg', quality: 94 })
  await p.reload()
  await enter()
  const end = await p.evaluate(() => {
    step(7)
    return read()
  })
  assert.equal(end.bays.甲位?.forOrder, 1)
  assert.equal(end.ledger.flows.隔层冰袋, -50)
  assert.equal(end.ice.reserve, 22)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

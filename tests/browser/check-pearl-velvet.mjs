import { ready, pearlSlush } from '../../tools/pearl-velvet.mjs'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const ice = process.argv.includes('--ice')
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate(
    (s) => {
      onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
      localStorage.coach = 'off'
    },
    ice ? pearlSlush(71) : ready(),
  )
  await p.reload()
  await enter()
  const pot = await p.evaluate((ice) => {
    point(2.85, 1.44, -0.1)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.05)
    click()
    step(1)
    onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
    point(1.62, 1.07, 0.216)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.05)
    click()
    step(0.15)
    if (ice) {
      click()
      step(0.15)
    }
    onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
    step(0.05)
    return read()
  }, ice)
  assert.equal(pot.hands[0].pearls, ice ? 2 : 1)
  assert.ok(pot.time < pot.blender.until)
  await p.reload()
  await enter()
  const pour = await p.evaluate((ice) => {
    point(2.85, 1.44, -0.1)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    const state = read()
    step(
      Math.max(0.06, (state.blender.until ?? state.time) - state.time + 0.12),
    )
    click()
    step(0.45)
    point(2.85, 1.1, -0.1)
    return read()
  }, ice)
  assert.ok(pour.blender.flow.out)
  await p.screenshot({
    path: ice ? 'pearl-slush.jpg' : 'pearl-velvet.jpg',
    quality: 93,
  })
  const end = await p.evaluate((ice) => {
    step(0.6)
    point(2.85, 1.44, -0.1)
    click(2)
    onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
    point(1.72, 1.1)
    click()
    point(2.34, 1.1)
    click()
    step(2)
    point(2.85, ice ? 2.45 : 2.29, 0.22)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.05)
    click()
    const off = read().book.off[ice ? 'pearlSlush' : 'pearlVelvet']
    click()
    return [off, read()]
  }, ice)
  assert.equal(end[1].ledger.flows.售茶, 1400)
  assert.equal(end[1].blender.dirty, false)
  assert.deepEqual(
    [end[0], end[1].book.off[ice ? 'pearlSlush' : 'pearlVelvet']],
    [true, false],
  )
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

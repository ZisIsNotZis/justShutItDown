import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import { fresh } from '../../src/shop.js'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate(
    (s) => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
      localStorage.coach = 'on'
    },
    { ...fresh(), rack: true },
  )
  await p.route('**/main.js*', async (route) => {
    const response = await route.fetch()
    await route.fulfill({
      response,
      body: (await response.text()).replace(
        'r.render(scene, cam)',
        'if(window.skipFrame){scene.updateMatrixWorld();cam.updateMatrixWorld()}else r.render(scene,cam)',
      ),
    })
  })
  await p.reload()
  await enter()
  const ordered = await p.evaluate(() => {
    point(-1.78, 1.285)
    onkeydown({ code: 'ShiftLeft' })
    onkeydown({ code: 'Space' })
    onkeyup({ code: 'Space' })
    onkeyup({ code: 'ShiftLeft' })
    step(0.1)
    if (!read().twinCups) throw Error(document.querySelector('#tips').innerText)
    point(-1.52, 1.21, 0.18)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.04)
    onkeydown({ code: 'ShiftLeft' })
    click()
    onkeyup({ code: 'ShiftLeft' })
    return [read().cupDock, document.querySelector('#tips').innerText]
  })
  console.log(ordered)
  assert.equal(ordered[0]?.packs, 3)
  await p.evaluate(() => {
    window.skipFrame = true
    step(18)
    window.skipFrame = false
    step(0.05)
  })
  assert.match(await p.locator('#tips').innerText(), /空杯到收茶台上层/)
  const hands = await p.evaluate(() => {
    click()
    click(2)
    step(0.2)
    return read().hands
  })
  assert.deepEqual(
    hands.map((c) => c?.tool),
    ['整包杯', '整包杯'],
  )
  await p.screenshot({ path: 'twin-carry.jpg', quality: 93 })
  const end = await p.evaluate(() => {
    onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
    point(-1.78, 1.285)
    click()
    click(2)
    step(0.3)
    return read()
  })
  console.log(end.cupStock, end.cupDock, end.money)
  assert.equal(end.cupStock, 20)
  assert.equal(end.cupDock.packs, 1)
  assert.equal(end.money, 11.7)
  await p.reload()
  await enter()
  const drawn = await p.evaluate(() => {
    step(0.05)
    onkeydown({ code: 'Space' })
    onkeyup({ code: 'Space' })
    step(0.42)
    return read()
  })
  assert.equal(drawn.cupStock, 18)
  assert.equal(drawn.money, 11.7)
  await p.screenshot({ path: 'twin-rack.jpg', quality: 93 })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

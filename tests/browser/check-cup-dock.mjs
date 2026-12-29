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
  await p.screenshot({ path: 'cup-dock.jpg', quality: 93 })
  const end = await p.evaluate(() => {
    point(-1.52, 1.45, 0)
    click()
    onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
    point(-1.78, 1.285)
    click()
    step(0.15)
    return read()
  })
  console.log(end.cupStock, end.cupDock, end.money)
  assert.equal(end.cupStock, 10)
  assert.equal(end.cupDock.packs, 2)
  assert.equal(end.money, 23.7)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

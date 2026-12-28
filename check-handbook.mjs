import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop } from './browser-fixture.mjs'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  p.on('pageerror', console.error)
  await p.evaluate(() => step(0.2))
  assert.match(await p.locator('#coach strong').innerText(), /撕封条/)
  await p.screenshot({ path: 'unpack.jpg', quality: 92 })
  const readState = () => p.evaluate(() => read())
  await p.evaluate(() => {
    point(-1.42, 1.995, 0.14)
    click()
  })
  assert.equal((await readState()).hands[0].tool, '配方册')
  await p.evaluate(() => {
    point(0, 1.41)
    click()
  })
  assert.equal((await readState()).handbook.page, '出杯')
  await p.evaluate(() => {
    point(0, 1.72)
    click()
  })
  assert.equal((await readState()).handbook.page, '泡茶')
  await p.evaluate(() => {
    point(-0.48, 1.5, 0)
    click()
  })
  assert.equal((await readState()).handbook.page, '开早')
  assert.equal((await readState()).boiler.on, false)
  await p.evaluate(() => {
    click(2)
    click(2)
  })
  assert.equal((await readState()).cartons.烧水机, 1)
  await p.screenshot({ path: 'unpack-book.jpg', quality: 92 })
  await p.reload()
  await enter()
  assert.equal((await readState()).cartons.烧水机, 1)
  await p.evaluate(() => {
    point(-1.42, 1.995, 0.14)
    click()
    point(-0.48, 1.5, 0)
    click(2)
    point(-1.42, 1.995, 0.14)
    click()
  })
  assert.equal((await readState()).cartons.烧水机, 0)
  await p.keyboard.press('q')
  await p.evaluate(() => {
    point(-0.48, 1.5, 0)
    click(2)
    step(0.25)
  })
  assert.equal((await readState()).boiler.on, true)
  assert.equal((await readState()).handbook.page, 'melon')
  await p.screenshot({ path: 'handbook.jpg' })
  await p.evaluate(() => onpagehide())
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(1.22, 2.24, 0.2)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.05)
    click()
  })
  assert.deepEqual((await readState()).handbook, {
    page: 'melon',
    dock: '后档夹',
  })
  await p.mouse.wheel(0, 100)
  await p.waitForTimeout(120)
  await p.evaluate(() => step(0.3))
  assert.equal((await readState()).handbook.page, '泡茶')
  assert.ok(await p.locator('#page-detail').isVisible())
  await p.screenshot({ path: 'handbook-rail.jpg' })
  await p.evaluate(() => {
    onmousemove({ movementX: 600, movementY: 0 })
    step(0.1)
  })
  assert.ok(await p.locator('#page-detail').isHidden())
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

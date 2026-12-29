import { openShop } from './browser-fixture.mjs'
import { fresh } from '../../src/shop.js'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const red = process.argv.includes('--red')
const lemon = red || process.argv.includes('--lemon')
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  if (red) s.blackPot = { ready: 0, until: 240, ml: 1000 }
  s.tea = 2000
  s.teaDate = 360
  s.book.locals = 2
  s.book.off.melon = true
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const off = await p.evaluate(
    ({ lemon, red }) => {
      if (red) point(-2.56, 2.6, 3.08 - 2.82)
      else if (lemon) point(1.84, 1.96, 3.08 - 2.87)
      else point(-0.465, 0.88, 3.08 - 2.79)
      onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
      step(0.05)
      click()
      return read().book.off[
        red ? 'hotBlackLemon' : lemon ? 'warmLemon' : 'warm'
      ]
    },
    { lemon, red },
  )
  await p.screenshot({
    path: red ? 'red-menu.jpg' : lemon ? 'infusion-menu.jpg' : 'warm-menu.jpg',
  })
  assert.equal(off, false)
  const brew = await p.evaluate(
    ({ lemon, red }) => {
      onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
      step(0.05)
      point(2.34, 1.68, -0.29)
      click()
      step(27)
      click()
      point(-1.78, 1.1)
      click()
      point(-2.7, 1.56, 0.594)
      click()
      if (lemon) {
        point(-1.25, 1.65)
        click()
      }
      if (red) {
        point(-1.931, 1.18, 3.08 - 2.81)
        onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
        step(0.05)
        click()
        step(2)
        onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
        step(0.05)
      }
      point(0, 0.94)
      click()
      if (!red) {
        point(0, 1.41)
        click()
        step(lemon ? 4.49 : 4.74)
        click()
      }
      point(0, 1.06)
      step(lemon ? 5 : 2)
      return read()
    },
    { lemon, red },
  )
  assert.equal(
    brew.slots[1]?.label?.drink,
    red ? 'hotBlackLemon' : lemon ? 'warmLemon' : 'warm',
  )
  assert.ok(brew.slots[1].coolAt > brew.time)
  if (lemon) {
    const c = brew.slots[1]
    assert.ok(c.lemon && c.infused > 0 && c.infused < 4)
    assert.match(await p.locator('body').innerText(), /柠檬热浸中/)
    await p.screenshot({
      path: red ? 'red-infusion.jpg' : 'infusion.jpg',
      quality: 93,
    })
  }
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(0, 1.06)
    step(4.5)
  })
  assert.match(await p.locator('body').innerText(), /绿灯 · 恒温中/)
  if (!lemon) await p.screenshot({ path: 'warm.jpg' })
  const result = await p.evaluate(() => {
    click(2)
    point(1.72, 1.1)
    click(2)
    point(2.34, 1.1)
    click(2)
    return read()
  })
  assert.equal(result.served, 1)
  if (red) assert.equal(result.blackPot.ml, 650)
  if (lemon) {
    assert.equal(result.ledger.flows.售茶, red ? 900 : 800)
    assert.equal(result.ledger.flows.柠檬片, -120)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

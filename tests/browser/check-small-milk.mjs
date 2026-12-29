import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import { fresh } from '../../src/shop.js'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.dairy.shelf = []
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(0.205, 0.54, 0.31)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.1)
  })
  assert.match(await p.locator('#tips').textContent(), /390 ml/)
  await p.screenshot({ path: 'small-milk.jpg', quality: 94 })
  const received = await p.evaluate(() => {
    function rear(x, y, z) {
      onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
      point(x, y, 3.08 - z)
      onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
      step(0.1)
    }
    click()
    step(25)
    rear(-1.52, 0.41, 2.836)
    click()
    click(2)
    rear(0.86, 0.69, 2.77)
    return read().hands
  })
  assert.ok(received.every((c) => c?.small && c.through === 3))
  await p.screenshot({ path: 'small-cartons.jpg', quality: 94 })
  const result = await p.evaluate(() => {
    click()
    click(2)
    point(0.86, 1.07, 3.08 - 2.864)
    click()
    return read()
  })
  console.log(result.dairy, result.kitchen.milk, result.ledger.milkLots)
  assert.equal(result.ledger.flows.鲜奶进货, -600)
  assert.equal(result.kitchen.milk, 390)
  assert.equal(result.dairy.shelf.length, 1)
  assert.equal(result.dairy.shelf[0].small, true)
  const mixed = fresh()
  mixed.dairy.shelf = [
    { through: 3, exposed: 7 },
    { through: 3, small: true },
    { through: 3, consigned: true },
  ]
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
  }, mixed)
  await p.reload()
  await enter()
  const marked = await p.evaluate(() => {
    point(0.86, 0.455, 3.08 - 2.655)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.05)
    click(2)
    step(0.12)
    return read()
  })
  await p.screenshot({ path: 'milk-clip.jpg', quality: 94 })
  console.log(marked.dairy.shelf, await p.locator('#tips').textContent())
  assert.ok(marked.dairy.shelf[1].clip)
  assert.equal(marked.kitchen.milk, 0)
  const chosen = await p.evaluate(() => {
    point(0.86, 1.07, 3.08 - 2.864)
    click()
    return read()
  })
  assert.equal(chosen.kitchen.milk, 390)
  assert.equal(chosen.ledger.milkLots.chosen, 1)
  assert.equal(chosen.money, 30)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

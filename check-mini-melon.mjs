import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate(() => {
    localStorage.coach = 'off'
  })
  await p.reload()
  await enter()
  const ordered = await p.evaluate(() => {
    point(-3.71, 1.52, 0.19)
    click()
    step(0.2)
    return read()
  })
  console.log(ordered.supply, await p.locator('#tips').innerText())
  assert.equal(ordered.ledger.flows.订小瓜, -250)
  await p.reload()
  await enter()
  await p.evaluate(() => {
    step(12.1)
    point(-3.08, 1.727, 3.08 - 3.015)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.1)
  })
  await p.screenshot({ path: 'mini-delivery.jpg', quality: 94 })
  const picked = await p.evaluate(() => {
    click()
    return read().hands[0]
  })
  console.log(picked, await p.locator('#tips').innerText())
  assert.ok(picked?.mini)
  const split = await p.evaluate(() => {
    onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
    point(-3.53, 1.044, 0.32)
    click()
    step(1.7)
    click()
    point(-3, 1.1)
    click()
    step(0.24)
    click()
    step(0.2)
    return read().prep.board
  })
  console.log(split)
  assert.equal(split?.cuts, 1)
  await p.screenshot({ path: 'mini-split.jpg', quality: 94 })
  await p.reload()
  await enter()
  const done = await p.evaluate(() => {
    onmousedown({ button: 0 })
    step(1.1)
    onmouseup()
    return read()
  })
  assert.equal(done.melon, 2)
  assert.equal(done.prep.board, null)
  assert.equal(done.prep.rinds, 1)
  assert.equal(done.fruitDates[1], split.until)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

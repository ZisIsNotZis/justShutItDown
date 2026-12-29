import { openShop } from './browser-fixture.mjs'
import { fresh } from '../../src/shop.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const recycle = process.argv.includes('--recycle')
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.setViewportSize({ width: recycle ? 1240 : 2240, height: 690 })
  const s = fresh()
  s.money = 80
  s.prep.rinds = 4
  if (recycle) s.supply.flats = 18
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const working = await p.evaluate((recycle) => {
    point(-4.01, 0.749, 0.607)
    click()
    point(-2.91, 0.23, 0.626)
    click()
    if (recycle) click(2)
    const hint = document.querySelector('#tips').textContent
    if (recycle) {
      point(-1.83, 1.31, 0.27)
      onkeydown({ code: 'KeyS' })
      step(0.49)
      onkeyup({ code: 'KeyS' })
      onmousemove({ movementX: -Math.PI / 2 / 0.002, movementY: 0 })
      for (let i = 0; i < 80 && !read().prepper?.hands[1]; i++) step(0.05)
      step(0.001)
      return [read().prepper, hint]
    }
    point(-1, 1.1, 0.1)
    onkeydown({ code: 'KeyS' })
    step(0.55)
    onkeyup({ code: 'KeyS' })
    for (let i = 0; i < 55 && !read().prepper?.hands[0]; i++) step(0.1)
    step(0.92)
    return [read().prepper, hint]
  }, recycle)
  if (recycle)
    assert.equal(working[0]?.hands[1]?.count, 10, JSON.stringify(working))
  assert.equal(working[0]?.hands[0]?.tool, '厨余袋', JSON.stringify(working))
  await p.screenshot({
    path: recycle ? 'crew-paper.jpg' : 'crew-trash.jpg',
    quality: 94,
  })
  if (recycle) {
    await p.evaluate(() => step(0.42))
    await p.screenshot({ path: 'crew-recycle.jpg', quality: 94 })
  }
  await p.reload()
  await enter()
  const end = await p.evaluate(() => {
    step(13)
    return read()
  })
  assert.equal(end.prepper.trashBags, 1)
  assert.equal(end.ledger.trash.peels, 4)
  assert.equal(end.prepper.dirty[0], false)
  if (recycle) {
    assert.equal(end.prepper.recycled, 10)
    assert.equal(end.supply.flats, 8)
    assert.equal(end.ledger.flows['纸板回收'], 200)
    assert.deepEqual(end.prepper.dirty, [false, false])
  }
  assert.deepEqual(errors, [])
  console.log(end.ledger.trash)
} finally {
  await browser.close()
}

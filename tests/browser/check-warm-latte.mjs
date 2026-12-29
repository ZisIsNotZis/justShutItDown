import { beforeOpening } from '../../tools/warm-boba-fixture.mjs'
import { menuFaces } from '../../src/counter-controls.js'
import { openShop } from './browser-fixture.mjs'
import { followGuide } from './follow-guide.mjs'
import { fresh } from '../../src/shop.js'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const boba = process.argv.includes('--boba')
  const red = process.argv.includes('--red')
  const drink = red
    ? boba
      ? 'warmBlackPearl'
      : 'warmBlackMilk'
    : boba
      ? 'warmBoba'
      : 'warmLatte'
  const file = (red ? 'red-' : '') + (boba ? 'warm-boba' : 'warm-latte')
  const s = boba ? beforeOpening() : fresh()
  if (!boba) {
    s.tea = 2000
    s.teaDate = 360
    s.book.locals = 3
    s.book.off.melon = true
  }
  await p.evaluate((state) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(state)
    localStorage.coach = 'on'
  }, s)
  await p.reload()
  await enter()
  const off = await p.evaluate(
    ([key, [x, y, z]]) => {
      point(x, y, 3.08 - z)
      onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
      step(0.1)
      click()
      step(0.3)
      return read().book.off[key]
    },
    [drink, menuFaces[drink]],
  )
  console.log(off, await p.locator('#tips').innerText())
  await p.screenshot({ path: file + '-menu.jpg', quality: 94 })
  assert.equal(off, false)
  const order = await p.evaluate(() => {
    onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
    step(0.05)
    point(2.34, 1.68, -0.29)
    click()
    step(27)
    click()
    return read().book.queue[0]
  })
  assert.equal(order.drink, drink)
  if (boba) assert.equal(order.extraPearls, true)
  let mid
  await p.exposeFunction('captureMilkHeat', async (cup) => {
    mid = cup
    await p.screenshot({ path: file + '.jpg', quality: 94 })
  })
  const trail = await followGuide(p, false)
  console.log(trail.slice(-16))
  assert.ok(mid?.heatMix > 0 && mid.heatMix < 1)
  assert.equal(mid.milk, 130)
  assert.equal(mid.sugar, 1)
  assert.ok(trail.some((t) => t.includes('绿灯 · 恒温中')))
  assert.ok(!trail.some((t) => t.includes('摇匀茶奶')))
  const result = await p.evaluate(() => read())
  console.log(
    '完杯',
    result.time,
    '奶糖',
    trail.filter((t) => /鲜奶|压糖|开始接茶/.test(t)),
  )
  if (red) {
    assert.equal(mid.black, true)
    assert.equal(mid.tea, boba ? 155 : 250)
    assert.equal(result.tea, s.tea)
    assert.equal(result.blackPot.ml + mid.tea, 1000)
  } else
    assert.ok(
      trail.findIndex((t) => t.includes('压糖泵')) <
        trail.findIndex((t) => t.includes('开始接茶')),
    )
  assert.equal(result.served, 1)
  assert.equal(result.ledger.flows.售茶, (boba ? 1200 : 1000) + (red ? 100 : 0))
  if (boba) {
    assert.equal(mid.pearls, 2)
    assert.ok(Math.abs(mid.tea - 150) <= 15)
    assert.equal(result.kitchen.pot.left, 4)
    assert.equal(result.ledger.errors, 0)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

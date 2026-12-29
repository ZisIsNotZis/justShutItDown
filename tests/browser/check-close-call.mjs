import { warmHistory } from '../../tools/sim/simulate-warm.mjs'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import { career } from '../../tools/sim/simulate-career.mjs'
import { fresh, act } from '../../src/shop.js'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const load = async (s) => {
    await p.evaluate((s) => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
    }, s)
    await p.reload()
    await enter()
    await p.evaluate(() => step(0.1))
  }
  const panel = p.locator('#closingCall')
  const press = async (key) => {
    await p.keyboard.press(key)
    await p.evaluate(() => step(0.1))
  }
  const s = fresh()
  act(s, '打烊', 0)
  await load(s)
  await press('3')
  assert.match(await panel.innerText(), /还差 3 杯/)
  await press('4')
  assert.match(await panel.innerText(), /没有首笔/)
  await load(warmHistory('warmBlackPearl', false, { closeFourth: true }))
  await press('4')
  assert.match(await panel.innerText(), /红茶提了篮.*珍珠也拌好了/)
  assert.match(await panel.innerText(), /首笔 4 杯/)
  assert.equal(await panel.locator('.opening-bar').count(), 2)
  await p.screenshot({
    path: 'morning-review.jpg',
    quality: 94,
    animations: 'disabled',
  })
  for (const width of [820, 560, 390]) {
    await p.setViewportSize({ width, height: 580 })
    await press('1')
    assert.equal(await panel.locator('.opening-bar').count(), 0)
    await press('Numpad4')
    assert.equal(await panel.locator('.opening-bar').count(), 2)
    assert.ok(
      await panel.evaluate((el) => {
        const [a, b] = el.querySelectorAll('.morning-bars > div')
        const end = el.querySelector('strong').getBoundingClientRect()
        const x = a.getBoundingClientRect(),
          y = b.getBoundingClientRect()
        return (
          x.height > 12 &&
          x.bottom <= y.top &&
          y.bottom <= end.top &&
          el.scrollWidth <= el.clientWidth
        )
      }),
    )
    const rect = await panel.boundingBox()
    assert.ok(
      rect.y >= 0 &&
        rect.y + rect.height <= 580 &&
        rect.x >= 0 &&
        rect.x + rect.width <= width,
      JSON.stringify(rect),
    )
  }
  await p.setViewportSize({ width: 1200, height: 760 })
  await load(career().s)
  assert.match(await panel.innerText(), /百杯这局我认输/)
  await p.screenshot({
    path: 'close-century.jpg',
    quality: 94,
    animations: 'disabled',
  })
  for (const [width, height] of [
    [820, 580],
    [768, 600],
    [560, 720],
    [1280, 720],
  ]) {
    await p.setViewportSize({ width, height })
    await press('3')
    assert.match(await panel.innerText(), /连续两天/)
    const bounds = await panel.boundingBox()
    console.log(width, bounds)
    assert.ok(
      bounds.x >= 0 &&
        bounds.y >= 0 &&
        bounds.x + bounds.width <= width &&
        bounds.y + bounds.height <= height,
    )
    await press('ArrowRight')
    assert.equal(await panel.isVisible(), false)
    await press('ArrowLeft')
    assert.match(await panel.innerText(), /连续两天/)
    await press('t')
    assert.equal(await panel.isVisible(), false)
    await press('t')
    await press('End')
    await press('2')
    assert.match(await panel.innerText(), /我给的 ¥100.00/)
    if (width < 820)
      assert.equal(await p.locator('#balance').evaluate((e) => e.scrollTop), 0)
    await press('1')
  }
  await press('Enter')
  assert.equal(await panel.isVisible(), false)
  assert.equal(await p.evaluate(() => read().day), 8)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

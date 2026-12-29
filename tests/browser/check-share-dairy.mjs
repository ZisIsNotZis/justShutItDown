import { act } from '../../src/shop.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { fourRush } from '../../tools/sim/simulate-four-bookings.mjs'
import { openShop } from './browser-fixture.mjs'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  let state
  fourRush('shared', 0.55, (s) => {
    state ??= structuredClone(s)
  })
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'continuous'
  }, state)
  await p.reload()
  await enter()
  const hint = await p.evaluate(() => {
    step(0.05)
    return document.querySelector('#coach').innerText
  })
  console.log(hint)
  assert.match(hint, /帮阿满加奶/)
  await p.screenshot({ path: 'share-dairy.jpg', quality: 93 })
  const result = await p.evaluate(() => {
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.02)
    onkeydown({ code: 'KeyT' })
    onkeyup({ code: 'KeyT' })
    step(0.31)
    click()
    step(0.8)
    return read()
  })
  console.log(result.hands[0], await p.locator('#coach').innerText())
  assert.equal(result.hands[0].milk, 130)
  const after = await p.evaluate(() => {
    onkeydown({ code: 'KeyT' })
    onkeyup({ code: 'KeyT' })
    step(0.3)
    click()
    step(0.6)
    return read()
  })
  const next = await p.locator('#coach').innerText()
  console.log(next)
  assert.equal(after.hands[0].sugar, 1)
  assert.match(next, /阿满接第3杯/)
  await p.screenshot({ path: 'share-sugar.jpg', quality: 93 })
  // Same pending third cup, now buy the reader with the free hand.
  act(state, '读签头', 1)
  assert.ok(state.syrup.reader)
  for (const slide of [false, true]) {
    await p.evaluate((s) => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
    }, state)
    await p.reload()
    await enter()
    const tip = await p.evaluate(() => {
      onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
      step(0.05)
      onkeydown({ code: 'KeyT' })
      onkeyup({ code: 'KeyT' })
      step(0.31)
      return document.querySelector('#coach').innerText
    })
    assert.match(tip, /对准奶柜按空格/)
    if (slide) {
      await p.screenshot({ path: 'share-slide.jpg', quality: 93 })
      await p.keyboard.press('Space')
    } else {
      const sugarTip = await p.evaluate(() => {
        click()
        step(0.76)
        return document.querySelector('#coach').innerText
      })
      assert.match(sugarTip, /帮阿满扫杯签/)
      await p.evaluate(() => {
        onkeydown({ code: 'KeyT' })
        onkeyup({ code: 'KeyT' })
        step(0.31)
        click()
      })
    }
    const cup = await p.evaluate(() => {
      step(1.3)
      return read().hands[0]
    })
    assert.equal(cup.milk, 130)
    assert.equal(cup.sugar, 1)
    assert.match(await p.locator('#coach').innerText(), /阿满接第3杯/)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

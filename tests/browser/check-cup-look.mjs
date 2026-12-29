import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop } from './browser-fixture.mjs'
import { prepareShoot, shoot } from '../../tools/sim/simulate-photo.mjs'
import { act } from '../../src/shop.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = prepareShoot(shoot(true))
  act(s, 8, 0)
  act(s, 9, 1)
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(1.24, 1.06, 0.42)
    step(0.6)
  })
  await p.screenshot({ path: 'look-start.jpg', quality: 94 })
  await p.keyboard.down('i')
  await p.evaluate(() => step(0.4))
  await p.screenshot({ path: 'look-pair.jpg', quality: 94 })
  const msg = await p.locator('#tips').innerText()
  console.log(msg)
  assert.match(msg, /茶在上层/)
  assert.match(msg, /奶茶摇匀/)
  assert.deepEqual(await p.evaluate(() => read().hands), s.hands)
  await p.keyboard.up('i')
  await p.evaluate(() => step(0.3))
  assert.doesNotMatch(await p.locator('#tips').innerText(), /整珠/)
  await p.keyboard.down('i')
  await p.evaluate(() => {
    step(0.4)
    point(0.76, 0.94, 0.42)
    click()
    step(0.4)
  })
  assert.equal(await p.evaluate(() => read().slots[8]?.label?.n), 1)
  await p.keyboard.up('i')
  // Hold the inspection key again after placing the first drink.
  await p.keyboard.down('i')
  await p.evaluate(() => step(0.3))
  assert.match(await p.locator('#tips').innerText(), /Q 揭签/)
  await p.keyboard.press('q')
  await p.evaluate(() => step(0.3))
  assert.equal(await p.evaluate(() => read().hands[0]?.strip?.[0].n), 2)
  await p.keyboard.up('i')
  await p.keyboard.press('q')
  await p.evaluate(() => step(0.4))
  assert.equal(await p.evaluate(() => read().hands[1]?.label?.n), 2)
  const sample = shoot(true)
  for (const h of [0, 1]) {
    for (const id of [
      '取杯',
      '标签机',
      '加瓜',
      '暴锤',
      '暴锤',
      '暴锤',
      '暴锤',
      '珍珠锅',
    ])
      act(sample, id, h)
  }
  act(sample, '暴锤', 1)
  assert.ok(sample.hands[1].burstPearls)
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
  }, sample)
  await p.reload()
  await enter()
  await p.keyboard.down('i')
  await p.evaluate(() => step(0.9))
  const result = await p.locator('#tips').innerText()
  console.log(result)
  assert.match(result, /左手.*整珠/)
  assert.match(result, /右手.*锤裂/)
  await p.screenshot({ path: 'look-broken.jpg', quality: 94 })
  await p.setViewportSize({ width: 640, height: 320 })
  await p.waitForFunction(
    () => document.querySelector('canvas').style.width === '640px',
    null,
    { polling: 50 },
  )
  await p.evaluate(() => step(0.2))
  const top = await p
    .locator('#tips')
    .evaluate((el) => el.getBoundingClientRect().top)
  assert.ok(top >= 244, '小屏提示顶边 ' + top)
  const bottom = await p
    .locator('#receipt')
    .evaluate((el) => el.getBoundingClientRect().bottom)
  assert.ok(bottom <= 60, '订单压住右杯 ' + bottom)
  await p.screenshot({ path: 'look-small.jpg', quality: 94 })
  await p.keyboard.up('i')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

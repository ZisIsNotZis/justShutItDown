import { openShop } from './browser-fixture.mjs'
import { fresh, act, tick } from '../../src/shop.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, errors, enter } = await openShop(browser)
  const s = fresh()
  s.money = 80
  for (const h of [0, 1]) {
    act(s, '取瓜', h)
    act(s, '存瓜', h)
  }
  for (let i = 0; i < 4; i++) {
    if (i === 0) act(s, '订瓜', 0)
    act(s, '打烊', 0)
    act(s, '次日', 0)
    if (i === 0) {
      act(s, '收货', 0)
      act(s, '取瓜', 0)
    }
  }
  act(s, '订瓜', 0)
  tick(s, 18)
  assert.equal(s.day, 5)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const front = await p.evaluate(() => {
    point(-4.03, 1.06, 0.37)
    step(0.1)
    return document.querySelector('#tips').textContent
  })
  assert.match(front, /今天到期/)
  await p.screenshot({ path: 'melon-today.jpg', quality: 94 })
  const rear = await p.evaluate(() => {
    point(-3.82, 0.42, 3.08 - 2.94)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.1)
    return document.querySelector('#tips').textContent
  })
  assert.match(rear, /过期/)
  await p.screenshot({ path: 'melon-old.jpg', quality: 94 })
  const t = await p.evaluate(() => {
    click(2)
    onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
    point(-3.53, 1.044, 0.32)
    click(2)
    return read()
  })
  assert.equal(t.prep.sink, null)
  assert.equal(t.hands[1].through, 4)
  assert.deepEqual(errors, [])
  console.log(front, rear)
} finally {
  await browser.close()
}

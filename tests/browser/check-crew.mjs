import { openShop } from './browser-fixture.mjs'
import { act, fresh, tick } from '../../src/shop.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.setViewportSize({ width: 2240, height: 690 })
  const s = fresh()
  s.money = 80
  s.book.visits = 3
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  tick(s, 1)
  for (let i = 8; i < 11; i++) {
    act(s, '取杯', 0)
    Object.assign(s.hands[0], { fruit: true, hits: 4, tea: 300, until: 150 })
    act(s, '标签机', 0)
    act(s, i, 0)
  }
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const hired = await p.evaluate(() => {
    point(1.4, 0.69, 0.607)
    click()
    point(-4.01, 0.749, 0.607)
    click()
    return [read().prepper, document.querySelector('#tips').textContent]
  })
  assert.ok(hired[0], JSON.stringify(hired))
  await p.screenshot({ path: 'crew-duty.jpg', quality: 93 })
  const working = await p.evaluate(() => {
    point(-1, 1.3, 0.1)
    onkeydown({ code: 'KeyS' })
    step(0.78)
    onkeyup({ code: 'KeyS' })
    onmousemove({ movementY: 0, movementX: 0 / 0.002 })
    for (let i = 0; i < 60 && !read().prepper.hands[0]?.washed; i++) step(0.1)
    return read()
  })
  assert.ok(working.prepper.hands[0]?.washed, JSON.stringify(working.prepper))
  assert.ok(working.staff.served > 0)
  await p.screenshot({ path: 'crew-work.jpg', quality: 94 })
  await p.reload()
  await enter()
  const end = await p.evaluate(() => {
    step(13)
    return read()
  })
  assert.equal(end.staff.served, 3)
  assert.equal(end.prepper.fruitLoaded, 1)
  assert.equal(end.melon, 5)
  assert.equal(end.ledger.flows.工资, -4800)
  assert.deepEqual(errors, [])
  console.log(
    '读档前已交',
    working.staff.served,
    '读档后累计',
    end.staff.served,
    '备瓜',
    end.melon,
  )
} finally {
  await browser.close()
}

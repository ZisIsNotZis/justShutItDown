import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import { festivalMorning } from '../../tools/sim/simulate-festival.mjs'
import { act } from '../../src/shop.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = festivalMorning()
  for (const id of ['请店员', '接单开关', '接单开关']) act(s, id, 0)
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
    window.onpagehide = null
  }, s)
  await p.reload()
  await enter()
  const start = await p.evaluate(() => {
    point(3.745, 0.194, 0.639)
    click()
    click(2)
    return read()
  })
  assert.equal(start.opener?.restock, true)
  await p.evaluate(() => {
    point(4.02, 0.95, 0.5)
    onkeydown({ code: 'KeyS' })
    step(0.39)
    onkeyup({ code: 'KeyS' })
    onmousemove({ movementX: -350, movementY: -105 })
    step(0.04)
  })
  const held = await p.evaluate(() => {
    for (let i = 0; i < 90; i++) {
      step(0.05)
      const s = read()
      if (s.staff.task === '补袋入架' && s.staff.walking && s.staff.x > 2.91)
        return s
    }
    return read()
  })
  assert.equal(held.staff.hands[0]?.tool, '袋摞', JSON.stringify(held.staff))
  assert.equal(held.opener.left, 0)
  await p.screenshot({ path: 'sleeve-carry.jpg', quality: 92 })
  await p.reload()
  await enter()
  const end = await p.evaluate(() => {
    step(3)
    return read()
  })
  assert.equal(end.opener.left, 10)
  assert.equal(end.staff.sleeves, 1)
  assert.deepEqual(end.staff.hands, [null, null])
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

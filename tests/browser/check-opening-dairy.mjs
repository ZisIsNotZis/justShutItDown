import { sixthMorning } from '../../tools/red-regular.mjs'
import { act } from '../../src/shop.js'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const s = sixthMorning()
for (const id of ['请店员', '请备料员', '店员备瓜']) act(s, id, 0)
act(s, '店员奶糖', 1)
s.stance = {
  x: -0.38,
  z: 1.63,
  yaw: -Math.PI + Math.atan2(1.24, 1.14),
  pitch: -Math.atan2(0.88, Math.hypot(1.24, 1.14)),
}
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const hint = await p.evaluate(() => {
    step(0.1)
    return document.querySelector('#tips').innerText
  })
  assert.match(hint, /预订缺 260 ml/)
  await p.screenshot({ path: 'morning-milk.jpg', quality: 94 })
  const mid = await p.evaluate(() => {
    onkeydown({ code: 'ShiftLeft' })
    click()
    onkeyup({ code: 'ShiftLeft' })
    step(1.6)
    return read()
  })
  assert.equal(mid.prepper.morningMilk, 6)
  assert.equal(mid.staff.hands[0]?.tool, '糖嘴')
  await p.reload()
  await enter()
  const end = await p.evaluate(() => {
    step(43)
    return read()
  })
  console.log(
    end.staff.task,
    end.prepper.task,
    end.ledger.caseOrders,
    end.dairy,
  )
  assert.equal(end.clean.tip, undefined)
  assert.equal(end.prepper.milkShelved, 3)
  assert.equal(end.ledger.caseOrders.milk, 600)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

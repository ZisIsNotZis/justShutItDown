import { earnClass } from '../../tools/sim/simulate-foam.mjs'
import { act, tick } from '../../src/shop.js'
import { followGuide } from './follow-guide.mjs'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const s = earnClass(false)
assert.equal(s.syrup.opened, 1)
assert.equal(s.syrup.left, 12)
act(s, '接单开关', 0)
while (s.time < 180 && !s.book.queue.length) tick(s, 1)
act(s, '接单开关', 0)
const o = s.book.queue[0]
assert.equal(o.drink, 'foam')
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await reloadShop(p, s)
  await enter()
  await p.evaluate(() => {
    point(0.21, 1.07, 0.216)
    onmousemove({ movementY: 0, movementX: Math.PI / 0.002 })
    step(0.3)
  })
  assert.match(await p.locator('#tips').innerText(), /过期/)
  await p.screenshot({ path: 'syrup-date.jpg', quality: 94 })
  await p.reload()
  await enter()
  await p.keyboard.press('h')
  const path = await followGuide(p, false, true, 350, o.id)
  console.log(path.filter((t) => /糖|瓶/.test(t)))
  const end = await p.evaluate(() => read())
  assert.equal(end.served, 1)
  assert.equal(end.syrup.left, 19)
  assert.equal(end.syrup.opened, 5)
  assert.equal(end.ledger.flows.糖浆, -10)
  assert.equal(end.ledger.flows.过期糖浆, -120)
  assert.equal(end.ledger.flows.售茶, 600)
  await p.keyboard.press('c')
  await followGuide(p, true)
  const receipt = await p.locator('#balance').innerText()
  assert.match(receipt, /泵内过期（计入弃糖浆）\s*12 泵/)
  assert.deepEqual(errors, [])
  console.log(end.time)
} finally {
  await browser.close()
}

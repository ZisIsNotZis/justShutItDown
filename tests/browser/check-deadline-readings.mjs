import { repairBag } from '../../tools/repair-bag.mjs'
import { chromium } from 'playwright'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { act, tick } from '../../src/shop.js'
import { meetingBags } from '../../tools/scale-bag.mjs'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = meetingBags()
  act(s, '取餐复秤', 0)
  act(s, '甲位', 1)
  tick(s, 158)
  await reloadShop(p, s)
  await enter()
  await p.keyboard.down('Tab')
  const frame = () => p.evaluate(() => step(0.07))
  await frame()
  const receipt = await p.locator('#receipt').innerText()
  console.log(receipt.slice(0, 230))
  assert.match(receipt, /4号 轻60g.*单抽/)
  await p.screenshot({ path: 'deadline-bag.jpg', quality: 94 })
  await p.keyboard.up('Tab')
  await p.evaluate(() => {
    point(3.584, 1.2725, 0.187)
    step(0.1)
  })
  const fixed = await repairBag(p, enter)
  assert.equal(fixed.ledger.deadlineReadings, undefined)
  assert.equal(fixed.ledger.missed, 0)
  console.log('交齐', fixed.time)
  await reloadShop(p, s)
  await enter()
  await p.evaluate(() => step(41))
  await p.keyboard.down('b')
  await frame()
  await p.keyboard.press('0')
  await frame()
  const balance = p.locator('#balance')
  const slip = await balance.innerText()
  assert.match(slip, /撤单时交了/ )
  assert.match(slip, /撤单前读数/)
  assert.match(slip, /4号 轻60g/)
  await balance.evaluate((el) => {
    const target = [...el.querySelectorAll('small')].find((x) =>
      x.textContent.includes('4号 轻60g'),
    )
    target.scrollIntoView({ block: 'center' })
  })
  await p.screenshot({ path: 'deadline-account.jpg', quality: 94 })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

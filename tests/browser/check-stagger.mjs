import { chromium } from 'playwright'
import { earned } from '../../tools/sim/simulate-office.mjs'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { chats } from '../../tools/stagger-fixture.mjs'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, chats())
  await p.reload()
  await enter()
  const first = await p.evaluate(() => {
    point(3.33, 1.97, -0.21)
    click()
    point(3.33, 1.8, -0.21)
    click()
    step(0.2)
    return read()
  })
  assert.equal(first.book.staggerDay, 10, first.prepPage)
  await p.screenshot({ path: 'stagger.jpg', quality: 94 })
  await p.keyboard.down('Tab')
  await p.evaluate(()=>step(.05))
  const tab = await p.locator('#receipt').innerText()
  assert.match(tab,/原约.*36 杯 . 450 秒/)
  assert.match(tab,/▶ 错峰.*36 杯 . 630 秒/)
  assert.match(tab, /假设每杯 10 秒/)
  assert.match(tab, /原约.*可先做约 8 杯/)
  assert.match(tab, /错峰.*可先做约 26 杯/)
  await p.screenshot({path:'stagger-compare.jpg',quality:94})
  await p.keyboard.up('Tab')
  await p.reload()
  await enter()
  const opened = await p.evaluate(() => {
    point(3.33, 1.8, -0.21)
    const active = read().book.staggerDay
    click(2)
    const reverted = read().book.staggerDay
    click()
    point(2.34, 1.68, -0.29)
    click()
    return { active, reverted, s: read() }
  })
  assert.equal(opened.active, 10)
  assert.equal(opened.reverted, undefined)
  assert.equal(opened.s.phase, 'service')
  assert.deepEqual(
    opened.s.book.queue
      .filter((o) => o.pickupAt != null)
      .map((o) => Math.round(o.pickupAt - opened.s.ledger.opened)),
    [60, 180, 300],
  )
  assert.equal(opened.s.book.staggerDay, undefined)
  await reloadShop(p, earned(), 'continuous')
  await enter()
  await p.keyboard.down('Tab')
  const plan = async () => {
    await p.evaluate(() => step(0.1))
    return p.locator('#receipt').innerText()
  }
  assert.match(await plan(),/100 杯.*Shift\+J 排空档清运/)
  await p.keyboard.press('Shift+j')
  assert.match(await plan(),/已排空档清运/)
  await p.keyboard.up('Tab')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

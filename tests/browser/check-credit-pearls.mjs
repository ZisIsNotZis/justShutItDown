import { fresh, act, tick } from '../../src/shop.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop } from './browser-fixture.mjs'
import { followGuide } from './follow-guide.mjs'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const s = fresh()
  s.book.locals = 6
  s.money = s.ledger.opening = 0
  s.dry.count = s.dry.consigned = 0
  act(s, '下架melon', 0)
  act(s, '接单开关', 0)
  tick(s, 26.6)
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
  }, s)
  await p.reload()
  await enter()
  for (const [name, path] of [
    ['captureCredit', 'dry-credit.jpg'],
    ['captureDry', 'dry-carry.jpg'],
  ])
    await p.exposeFunction(name, () =>
      p.screenshot({ path, quality: 92 }).then(() => true),
    )
  const trail = await followGuide(p, false)
  console.log(trail.filter((t) => /干珠|半锅|浸泡/.test(t)))
  const end = await p.evaluate(() => read())
  console.log(end.served, end.money, end.ledger.credit)
  assert.equal(end.served, 1)
  assert.equal(end.ledger.flows.赊干珠, -200)
  assert.equal(end.money, 1.6)
  await p.keyboard.press('h')
  await p.keyboard.press('h')
  for (const count of [2, 3]) {
    await followGuide(p, false, true)
    const after = await p.evaluate(() => read())
    console.log(after.served, after.money)
    assert.equal(after.served, count)
    assert.ok(after.money > 0)
  }
  await p.keyboard.press('c')
  await followGuide(p, true)
  const report = await p.evaluate(() => read().history[0])
  console.log(report.flows, report.net)
  assert.equal(report.net, 714)
  assert.equal(report.credit.drawn, report.credit.repaid)
  await p.screenshot({ path: 'dry-recovery.jpg', quality: 92 })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import { followGuide } from './follow-guide.mjs'
import { referral, vanShift } from '../../tools/sim/simulate-catering.mjs'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const empty = process.argv.includes('--blanks')
  const { last } = vanShift(referral(), false, empty ? 2 : 1.8, true)
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, last)
  await p.reload()
  await enter()
  await p.keyboard.press('c')
  const trail = await followGuide(p, true, false, 650)
  const d = await p.evaluate(() => read().history[0])
  console.log(trail.slice(-4), d.day, d.cups, d.missed, d.advance, d.cupWaste)
  assert.equal(d.day, 10)
  assert.equal(d.cups + d.missed, 100)
  assert.ok(d.missed > 0)
  assert.equal(d.advance.applied, 200 * d.cups)
  assert.equal(d.advance.refunded, 200 * d.missed)
  const slip = p.locator('#balance')
  assert.match(await slip.innerText(), /未交部分已退预收款/)
  if (empty) {
    assert.match(await slip.innerText(), /杯 · 用 85 余 5\s*¥25.50/)
    assert.match(await slip.innerText(), /期末余货\s*¥1.50/)
    await slip.locator('section').filter({ hasText: '杯 · 用 85 余 5' }).evaluate(el => el.scrollIntoView({block: "center"}))
    await p.screenshot({path: "van-cost.jpg", quality: 94})
  }
  assert.equal(d.cancelledGroup.peeled, empty ? 5 : 0)
  assert.equal(d.cancelledGroup.discarded, empty ? 0 : 5)
  await slip.evaluate((el) => {
    const row = [...el.children].find((x) =>
      x.textContent.includes('未交部分已退预收款'),
    )
    el.scrollTop +=
      row.getBoundingClientRect().top - el.getBoundingClientRect().top - 155
  })
  await p.screenshot({
    path: empty ? 'van-blanks.jpg' : 'van-return.jpg',
    quality: 92,
  })
  await p.keyboard.press('Enter')
  await p.evaluate(() => step(0.25))
  const next = await p.evaluate(() => read())
  assert.equal(next.day, 11)
  assert.equal(next.book.office.take, 30)
  assert.ok(next.slots.every((c) => !c || (!c.label && !c.stale)))
  assert.equal(next.slots.filter(Boolean).length, 0)
  assert.equal(next.cupStock || 0, empty ? 5 : 0)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

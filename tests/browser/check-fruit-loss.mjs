import { week } from '../../tools/sim/simulate-velvet.mjs'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = week('both', 540, true, 1, { days: 28 })
  await p.evaluate((seed) => {
    localStorage.tea1 = JSON.stringify(seed)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const slip = p.locator('#balance')
  const text = await slip.innerText()
  assert.match(text, /加瓜台到期\s*1 份/)
  assert.match(text, /收班加瓜台余瓜\s*4 份/)
  assert.doesNotMatch(text, /未分项弃瓜/)
  await slip
    .getByText('收班加瓜台余瓜')
    .first()
    .evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await p.screenshot({ path: 'fruit-loss.jpg', quality: 93 })
  await p.keyboard.press('t')
  await p.evaluate(() => step(0.06))
  const weekly = await slip.innerText()
  assert.match(weekly, /两周存货增减差\s*−¥8.00/)
  assert.match(weekly, /按耗用算 · 比前七天\s*−¥92.62/)
  assert.doesNotMatch(weekly, /未分项弃瓜/)
  await slip
    .getByText('两周存货增减差')
    .first()
    .evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await p.screenshot({ path: 'fruit-loss-week.jpg', quality: 93 })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

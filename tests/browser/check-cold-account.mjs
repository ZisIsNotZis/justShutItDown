import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import { runDouble } from '../../tools/sim/simulate-pearl-batch.mjs'
import { followGuide } from './follow-guide.mjs'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const { s } = runDouble({
    stand: true,
    crew: true,
    first: true,
    dt: 1,
    meter: true,
  })
  s.wins = 1
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'on'
  }, s)
  await p.reload()
  await enter()
  const slip = p.locator('#balance')
  await p.keyboard.down('b')
  await p.keyboard.press('0')
  await p.evaluate(() => step(0.1))
  const live = await slip.innerText()
  assert.match(live, /阿满 · 装隔层冰袋 1 只/)
  assert.match(live, /接杯架\s*3 \/ 3/)
  assert.match(live, /保冷后交付 4 杯冰沙\s*其中 1 杯已过原融化时刻/)
  await slip
    .getByText('保冷后交付', { exact: false })
    .first()
    .evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await p.screenshot({ path: 'liner-receipt.jpg', quality: 94 })
  await p.keyboard.up('b')
  await p.keyboard.press('c')
  await followGuide(p, true, false, 400)
  const day = await p.evaluate(() => read().history[0])
  assert.equal(
    day.opening + Object.values(day.flows).reduce((a, b) => a + b, 0),
    day.closing,
  )
  assert.match(day.quote, /阿满.*冰袋.*西瓜汁/)
  assert.match(await slip.innerText(), /接杯架\s*3 \/ 3/)
  await p.keyboard.press('t')
  await p.evaluate(() => step(0.08))
  assert.match(await slip.innerText(), /七日对账[\s\S]*其中 1 杯已过原融化时刻/)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

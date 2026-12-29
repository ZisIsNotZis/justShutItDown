import { teaDay } from '../../tools/sim/simulate-tea-day.mjs'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

let closed
teaDay(4, null, true, { pace: 12, queue: true }, (s) => {
  closed = s
})
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, closed)
  await p.reload()
  await enter()
  const slip = p.locator('#balance')
  for (const weekly of [false, true]) {
    if (weekly) {
      await p.keyboard.press('t')
      await p.evaluate(() => step(0.05))
      assert.match(await slip.innerText(), /七日对账/)
    }
    const text = await slip.innerText()
    assert.match(text, /弃茶\s*780 ml/)
    assert.match(text, /手动排茶\s*480 ml\s*小禾排茶\s*100 ml · 其中过期 100 ml/)
    assert.match(text, /收工余茶\s*200 ml/)
    assert.doesNotMatch(text, /未分项弃茶/)
    await slip
      .getByText('手动排茶')
      .first()
      .evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await p.screenshot({
      path: weekly ? 'tea-loss-week.jpg' : 'tea-loss.jpg',
      quality: 93,
    })
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

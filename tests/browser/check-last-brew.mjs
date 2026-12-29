import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { fresh, act, tick } from '../../src/shop.js'
import { latteMorning, makeLatte } from '../../tools/sim/simulate-regular.mjs'
import { resetStations } from '../../src/simulate-prep.js'
import { menu } from '../../src/drinks.js'
const s = fresh()
const use = (id) => act(s, id, 0)
for (const key of Object.keys(menu)) if (key !== 'latte') use('下架' + key)
use('接单开关')
for (let i = 0; i < 2; i++) {
  while (!s.book.queue.length && s.time < 400) tick(s, 0.5)
  if (!i) latteMorning(s)
  tick(s, 0.5)
  makeLatte(s)
  use('出餐')
}
use('接单开关')
resetStations(s)
const msg = use('打烊')
assert.equal(s.phase, 'closed', msg)
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => (localStorage.tea1 = JSON.stringify(s)), s)
  await p.reload()
  await enter()
  await p.evaluate(() => step(0.05))
  const log = p.locator('#balance')
  const row = log.getByText('茶底可省 ¥2.00')
  assert.match(await log.innerText(), /末桶 3 升 · 流出 440 ml/)
  await row.evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await log.screenshot({ path: 'last-brew.jpg', quality: 95, timeout: 5000 })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

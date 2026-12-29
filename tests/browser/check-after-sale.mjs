import { followGuide } from './follow-guide.mjs'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { act, deliveredShop } from '../../src/shop.js'
import { afterSaleWalk } from '../../src/after-sale-walk.js'

const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, errors, enter } = await openShop(browser)
  const s = deliveredShop(3)
  s.money += 60
  s.ledger.opening += 6000
  act(s, '动线屏', 0)
  act(s, '当班手环', 0)
  await p.evaluate(s => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
  }, s)
  await p.reload()
  await enter()
  await followGuide(p, false)
  const at = await p.evaluate(() => read().ledger.walkStart.at)
  await p.reload()
  await enter()
  await p.keyboard.down('b')
  await p.evaluate(() => step(.2))
  const account = p.locator('#balance')
  assert.match(await account.innerText(), /上次交杯至今/)
  await p.keyboard.up('b')
  await p.evaluate(() => step(.1))
  await p.keyboard.press('c')
  await followGuide(p, true)
  const d = await p.evaluate(() => read().history[0])
  assert.equal(d.opening + Object.values(d.flows).reduce((x, y) => x + y, 0), d.closing)
  const tail = afterSaleWalk(d)
  assert.equal(tail.at, at)
  assert.ok(tail.rows['1 号位'] > 0 && tail.rows['1 号位'] < d.walks[0].metres)
  const slip = await account.innerText()
  assert.ok(slip.includes('末杯交付到打烊') && slip.includes(tail.rows['1 号位'].toFixed(1) + ' 米'))
  await account.getByText('末杯交付到打烊').evaluate(el => el.scrollIntoView({block:'center'}))
  await p.screenshot({path:'after-sale-walk.jpg',quality:94})
  console.log(tail, d.closed, d.walks)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

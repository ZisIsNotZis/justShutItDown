import { openShop } from './browser-fixture.mjs'
import { followGuide } from './follow-guide.mjs'
import { menuFaces } from '../../src/counter-controls.js'
import { deliveredShop } from '../../src/shop.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const shop = deliveredShop(17)
  shop.book.locals = 2
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'on'
  }, shop)
  await p.setViewportSize({ width: 960, height: 540 })
  await p.reload()
  const bounds = await p
    .locator('#intro article')
    .evaluate((a) => [a.clientHeight, a.scrollHeight])
  console.log('开场面板', bounds)
  assert.ok(bounds[1] <= bounds[0] + 1)
  await p.setViewportSize({ width: 1200, height: 760 })
  await enter()
  await p.evaluate(([x, y, z]) => {
    point(x, y, 3.08 - z)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.08)
    click()
    onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
    step(0.08)
    read()
  }, menuFaces.melon)
  assert.match(await p.locator('#coach small').innerText(), /瓜按单切/)
  await p.exposeFunction('saveDoor', () =>
    p.screenshot({ path: 'tea-first.jpg', quality: 94 }).then(() => true),
  )
  await p.evaluate(() => {
    window.observeService = async (s) => {
      if (
        !window.door &&
        s.phase === 'prep' &&
        document.querySelector('#coach strong').innerText.includes('等散客')
      ) {
        window.door = true
        await window.saveDoor()
      }
    }
  })
  const trail = await followGuide(p, false, false, 900, undefined, undefined, 1)
  console.log(trail.slice(-14))
  const s = await p.evaluate(() => read())
  assert.ok(await p.evaluate(() => window.door))
  assert.equal(s.served, 1)
  assert.equal(s.book.off.melon, true)
  assert.equal(s.supply.eta, 0)
  assert.equal(s.melon, 0)
  assert.equal(s.ledger.errors, 0)
  console.log(s.ledger.sales)
  assert.equal(s.ledger.sales.茉莉纯茶.cups, 1)
  await p.keyboard.down('b')
  await p.evaluate(() => step(0.08))
  const slip = p.locator('#balance')
  const text = await slip.innerText()
  console.log(text)
  assert.match(
    text,
    /茉莉纯茶 · 按原价试算[\s\S]*还需至少 2 杯[\s\S]*主桶少 \d+ ml 茶/,
  )
  assert.doesNotMatch(text, /份瓜|瓜已下架/)
  await slip
    .getByText('按原价试算', { exact: false })
    .evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await p.screenshot({ path: 'tea-first-slip.jpg', quality: 94 })
  await p.keyboard.up('b')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { followGuide } from './follow-guide.mjs'
import { afterFinale, localShift } from '../../tools/sim/simulate-neighborhood.mjs'
import { act } from '../../src/shop.js'

const first = localShift(afterFinale())
act(first, '打烊', 0)
act(first, '次日', 0)
const s = localShift(first)
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await reloadShop(p, s, 'continuous')
  await enter()
  await p.evaluate(() => {
    point(3.33, 1.97, -0.21)
    step(0.3)
  })
  const tips = await p.locator('#tips').innerText()
  assert.match(tips, /回访第二天.*街坊还差 ¥2\.60 才转正/)
  await p.screenshot({ path: 'visit-buy.jpg', quality: 94 })
  const bought = await p.evaluate(() => {
    click()
    return read()
  })
  assert.equal(bought.ledger.flows.设备, -1600)
  const checkout = structuredClone(bought)
  act(checkout, '打烊', 0)
  assert.equal(checkout.history[0].visit.left, -259)
  assert.equal(checkout.history[0].visit.streak, 0)
  const next = await p.evaluate(() => {
    point(2.34, 1.68, -0.29)
    click()
    for (let i = 0; i < 100 && !read().book.queue.length; i++) step(1)
    click()
    return read().book.queue[0]
  })
  assert.equal(next?.drink, 'foam')
  await p.keyboard.down('b')
  await p.keyboard.press('0')
  await p.evaluate(() => step(0.1))
  const balance = p.locator('#balance')
  const text = await balance.innerText()
  assert.match(text, /待交 1 杯 · 按签价\s*¥6\.00/)
  assert.match(text, /转正至少还差\s*¥2\.60/)
  assert.match(text, /街坊全交合计 6 杯 · 3 款\s*街坊余 ¥3\.01/)
  assert.match(text, /已预扣补杯和糖浆 ¥0\.40/)
  assert.match(text, /按这批全交算，三项都够/)
  await balance.evaluate((el) =>
    Array.from(el.children)
      .find((c) => c.textContent.startsWith('街坊结余'))
      .scrollIntoView({ block: 'center' }),
  )
  await p.screenshot({ path: 'visit-last-ticket.jpg', quality: 94 })
  await p.keyboard.up('b')
  await p.evaluate(() => {
    step(0.1)
    window.followTurns = { orient: 0, glance: 0 }
  })
  await followGuide(p, false, false, 180, next.id)
  assert.equal(await p.evaluate(() => read().served), 6)
  await p.keyboard.press('c')
  await p.evaluate(() => step(0.12))
  await followGuide(p, true, false, 200)
  const end = await p.evaluate(() => read())
  assert.equal(end.phase, 'closed')
  assert.equal(end.calls.plaque.last.cups, 6)
  assert.equal(end.calls.plaque.last.left, 301)
  console.log(end.calls.plaque.last, end.history[0].flows)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

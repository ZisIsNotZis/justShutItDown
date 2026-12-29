import { earned, open, serve } from '../../tools/sim/simulate-office.mjs'
import { act, tick } from '../../src/shop.js'
import { openShop, reloadShop } from './browser-fixture.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = earned(1)
  open(s)
  s.hands[0] = { tea: 300, ice: true, lid: true, fruit: true, hits: 4 }
  act(s, '标签机', 0)
  await reloadShop(p, s)
  await enter()
  const r = await p.evaluate(() => {
    point(2.34, 1.1)
    click()
    point(2.34, 2.37, -0.18)
    return read().ledger.reply
  })
  assert.equal(r.id, 2)
  assert.match(r.text, /替他们带/)
  await p.screenshot({ path: 'office-reply.jpg', quality: 94 })
  await p.reload()
  await enter()
  const text = await p.evaluate(() => {
    onkeydown({ code: 'Tab', preventDefault() {} })
    step(0.03)
    return document.querySelector('#receipt').textContent
  })
  assert.ok(text.includes(r.text))
  const partial = earned(3)
  open(partial)
  for (let i = 0; i < 4; i++) serve(partial)
  tick(partial, 201)
  act(partial, '打烊', 0)
  assert.equal(partial.phase, 'closed')
  // Navigating the first page saves its current state. Load this fixture
  // before the next document reads local storage.
  await reloadShop(p, partial)
  await enter()
  await p.evaluate(() => step(0.05))
  const bill = await p.locator('#balance').innerText()
  assert.match(bill, /收到 4\/5 杯 · 取消/)
  assert.match(bill, /下次先来一杯/)
  await p.keyboard.press('Enter')
  await p.evaluate(() => {
    step(0.05)
    point(2.34, 2.37, -0.18)
  })
  assert.equal(await p.evaluate(() => read().day), 5)
  await p.screenshot({ path: 'office-short.jpg', quality: 94 })
  // Reopen the actual short delivery as a one-cup trial, stage only the drink.
  act(partial, '次日', 0)
  open(partial)
  partial.hands[0] = { tea: 300, ice: true, lid: true, fruit: true, hits: 4 }
  act(partial, '标签机', 0)
  await reloadShop(p, partial)
  await enter()
  await p.evaluate(() => {
    point(2.34, 2.37, -0.18)
    step(.1)
  })
  await p.screenshot({ path: 'office-retry.jpg', quality: 94 })
  await p.keyboard.down('Tab')
  await p.evaluate(() => step(.1))
  const receipt = await p.locator('#receipt').innerText()
  assert.match(receipt, /上回少了 1 杯/)
  assert.match(receipt, /秒交齐.*秒撤单/)
  await p.keyboard.up('Tab')
  const recovered = await p.evaluate(() => {
    step(.1)
    point(2.34, 1.1)
    click()
    step(.2)
    return read().ledger.reply
  })
  assert.equal(recovered.recovered, partial.history[0].reply.id)
  assert.equal(recovered.next, 5)
  await p.reload()
  await enter()
  await p.keyboard.down('Tab')
  await p.evaluate(() => step(.1))
  assert.match(await p.locator('#receipt').innerText(), /今天这杯稳了/)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

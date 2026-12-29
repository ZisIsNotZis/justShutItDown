import { openShop } from './browser-fixture.mjs'
import { snowOrder } from '../../tools/sim/simulate-snow.mjs'
import { enqueue } from '../../src/labels.js'
import { act, tick } from '../../src/shop.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const s = snowOrder()
const old = s.book.queue[0]
const next = {
  ...old,
  id: ++s.book.serial,
  drink: 'latte',
  guest: '街坊',
  note: '',
}
s.book.queue.push(next)
enqueue(s, next)
tick(s, 1)
s.hands[1] = {
  tea: 220,
  sugar: 2,
  ice: true,
  milk: 130,
  lid: true,
  shakes: 1,
  until: 150,
}
act(s, '标签机', 1)
assert.equal(s.hands[1].label.id, old.id)
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
    window.onpagehide = null
  }, s)
  await p.reload()
  await enter()
  const hint = await p.evaluate(() => {
    point(-2.7, 1.56, 0.594)
    click()
    step(1.6)
    return document.querySelector('#tips').innerText
  })
  console.log(hint)
  assert.match(hint, /换签/)
  assert.match(hint, /手签 ×1 #2 .*茉莉鲜奶茶 全糖正常冰/)
  assert.match(hint, /杯签 #1 .*茉莉雪线 全糖正常冰/)
  await p.screenshot({ path: 'relabel.jpg' })
  const result = await p.evaluate(() => {
    click(2)
    step(0.1)
    onkeydown({ code: 'KeyE' })
    step(1)
    onkeyup({ code: 'KeyE' })
    point(2.34, 1.1)
    click(2)
    return read()
  })
  assert.equal(result.hands[0].strip[0].id, old.id)
  assert.equal(result.ledger.flows.售茶, 900)
  assert.equal(result.ledger.errors, 0)
  assert.deepEqual(errors, [])
  console.log('换签后收款', result.ledger.flows.售茶)
} finally {
  await browser.close()
}

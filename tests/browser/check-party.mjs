import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { earnParty, readyBag } from '../../tools/sim/simulate-party.mjs'
import { act, tick } from '../../src/shop.js'

const s = earnParty()
act(s, '整包杯', 0)
act(s, '取杯', 0)
act(s, '上架melon', 0)
act(s, '上架jasmine', 0)
act(s, '接单开关', 0)
act(s, '接单开关', 0)
tick(s, 3)
act(s, '取杯', 0)
act(s, '标签机', 0)
Object.assign(s.hands[0], {
  fruit: true,
  hits: 4,
  tea: 300,
  lid: true,
  ice: true,
})
act(s, '出餐', 0)
readyBag(s, 0)
act(s, '甲位', 0)
readyBag(s, 0)
act(s, '乙位', 0)
readyBag(s, 1)
act(s, '乙位', 0)
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await reloadShop(p, s)
  await enter()
  const receipt = await p.evaluate(() => {
    point(4.04, 1.002, 0.367)
    click()
    point(3.745, 0.805, 0.46)
    onkeydown({ code: 'Tab', preventDefault() {} })
    step(0.1)
    return document.querySelector('#receipt').innerText
  })
  assert.match(receipt, /9、10、11、12 号 西瓜茉莉/)
  await p.screenshot({ path: 'party.jpg' })
  const partial = await p.evaluate(() => {
    onkeyup({ code: 'Tab' })
    step(64 - read().time)
    point(3.47, 1.002, 0.367)
    click(2)
    return read()
  })
  assert.equal(partial.book.queue[0].left, 8)
  assert.equal(partial.bays.甲位.cups[0].label.n, 9)
  await p.reload()
  await enter()
  const result = await p.evaluate(() => {
    step(7)
    return read()
  })
  assert.equal(result.served, 13)
  assert.equal(result.ledger.flows.售茶, 8700)
  assert.equal(result.book.queue.length, 0)
  assert.deepEqual(errors, [])
  console.log(result.ledger.groups)
} finally {
  await browser.close()
}

import { afterFinale, localShift } from '../../tools/sim/simulate-neighborhood.mjs'
import { act } from '../../src/shop.js'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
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
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    window.onpagehide = null
  }, s)
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(4.04, 0.706, 0.625)
    onkeydown({ code: 'Tab', preventDefault() {} })
    step(0.05)
  })
  assert.match(await p.locator('#receipt').innerText(), /已过一天[\s\S]*13\.41/)
  const balance = p.locator('#balance')
  await p.keyboard.up('Tab')
  await p.keyboard.down('b')
  await p.keyboard.press('0')
  await p.evaluate(() => step(0.1))
  const interim = await balance.innerText()
  assert.match(interim, /梁叔回访 · 第二天[\s\S]*5 杯 · 3 款/)
  assert.match(interim, /街坊买茶[\s\S]*27\.00[\s\S]*13\.59[\s\S]*13\.41/)
  assert.match(interim, /打烊挂匾/)
  await balance.evaluate((el) => (el.scrollTop = 0))
  await p.screenshot({ path: 'local-account.jpg', quality: 93 })
  await p.keyboard.up('b')
  const end = await p.evaluate(() => {
    onkeyup({ code: 'Tab' })
    click()
    step(0.1)
    return read()
  })
  assert.equal(end.phase, 'closed')
  assert.equal(end.calls.plaque.last.left, 1341)
  assert.match(await balance.innerText(), /钉子你出/)
  await p.evaluate(() => {
    onkeydown({ code: 'ArrowUp' })
    step(0.1)
  })
  assert.match(await balance.innerText(), /梁叔赠匾[\s\S]*10\.36[\s\S]*13\.41/)
  await p.screenshot({ path: 'neighborhood.jpg', quality: 93 })
  await p.evaluate(() => {
    onkeydown({ code: 'Enter' })
    step(0.1)
    read()
  })
  await p.reload()
  await enter()
  const next = await p.evaluate(() => {
    point(-0.86, 2.13, -0.6)
    step(1.3)
    return read()
  })
  assert.equal(next.day, 10)
  assert.deepEqual(next.calls.plaque, end.calls.plaque)
  await p.screenshot({ path: 'plaque.jpg', quality: 93 })
  await p.evaluate(() => {
    point(-1, 2.23, -0.36)
    step(0.15)
    click(0)
    step(0.1)
  })
  assert.equal(await p.evaluate(() => read().book.host?.party.length), 8)
  await p.evaluate(() => {
    onkeydown({ code: 'Tab', preventDefault() {} })
    step(0.1)
  })
  assert.match(
    await p.locator('#receipt').innerText(),
    /挂匾酒[\s\S]*第8天 · 1号 .*4号 茉莉鲜奶茶 全糖去冰\s+第9天 · 5号 .*8号 茉莉鲜奶茶 半糖正常冰/,
  )
  await p.screenshot({ path: 'reunion.jpg', quality: 93 })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

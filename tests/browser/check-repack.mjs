import { openShop, reloadShop } from './browser-fixture.mjs'
import { fresh, act, tick } from '../../src/shop.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const s = fresh()
s.tea = 1500
s.teaDate = 300
s.melon = 1
s.fruitDates = [240]
s.book.visits = 3
act(s, '接单开关', 0)
act(s, '接单开关', 0)
tick(s, 1)
act(s, '打包袋', 1)
for (let i = 0; i < 4; i++) {
  s.hands[0] = {
    tea: 300,
    fruit: true,
    hits: 4,
    lid: true,
    ice: i !== 0,
    until: 240,
  }
  act(s, '标签机', 0)
  act(s, '袋内取放', 1)
}
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await reloadShop(p, s)
  await enter()
  const rejected = await p.evaluate(() => {
    point(2.34, 1.1)
    click(2)
    step(0.1)
    return read()
  })
  assert.equal(rejected.hands[1].cups[0].tainted, '退杯')
  assert.match(await p.locator('#tips').innerText(), /E 取第 1 杯（红盖）/)
  await p.screenshot({ path: 'repack.jpg' })
  await p.reload()
  await enter()
  const receipt = p.locator('#receipt')
  await p.evaluate(() => {
    onkeydown({ code: 'Tab', preventDefault() {} })
    step(0.01)
  })
  assert.match(await receipt.innerText(), /待补 #1-1 西瓜茉莉 正常冰 · 少了冰/)
  await p.evaluate(() => {
    onkeyup({ code: 'Tab' })
    step(0.01)
  })
  await p.keyboard.press('e')
  await p.evaluate(() => step(0.13))
  await p.screenshot({ path: 'repack-lift.jpg', quality: 94 })
  const result = await p.evaluate(() => {
    point(-3.97, 0.48, 0.558)
    const before = read()
    click()
    step(0.3)
    return [before, read()]
  })
  assert.equal(result[0].hands[0].label.n, 1)
  assert.equal(result[1].hands[0], null)
  assert.deepEqual(
    result[1].hands[1].cups.map((c) => c.label.n),
    [2, 3, 4],
  )
  assert.deepEqual(result[1].clean.hands, [true, false])
  assert.equal(result[1].printer.roll.filter((l) => l.n === 1).length, 1)
  await p.evaluate(() => {
    point(2.94, 1.066, 0.256)
    click()
    point(-1.78, 1.1)
    click()
    point(-2.7, 1.56, 0.594)
    click()
    point(-2.4, 1.1)
    click()
    point(-1.1, 1.1)
    onmousedown({ button: 0 })
    step(1)
    onmouseup()
    point(0, 0.94)
    click()
    point(0, 1.407, 0.314)
    click()
    step(3.74)
    click()
    point(0, 1.06)
    click()
    point(1.1, 1.105)
    click()
    point(1.72, 1.105)
    click()
    onkeydown({ code: 'KeyE' })
    onkeyup({ code: 'KeyE' })
    step(0.19)
  })
  await p.screenshot({ path: 'repack-return.jpg', quality: 94 })
  const fixed = await p.evaluate(() => {
    point(2.34, 1.105)
    click(2)
    onkeydown({ code: 'Tab', preventDefault() {} })
    step(0.1)
    return read()
  })
  assert.equal(fixed.served, 4, JSON.stringify(fixed.hands))
  assert.equal(fixed.ledger.remade, 1)
  assert.doesNotMatch(await receipt.innerText(), /待补/)
  assert.match(await receipt.innerText(), /已补交 · 多等/)
  await p.screenshot({ path: 'remade.jpg' })
  assert.deepEqual(errors, [])
  console.log('客退首杯，读档后右袋 E 取出，左手回收，保留 2、3、4 号')
} finally {
  await browser.close()
}

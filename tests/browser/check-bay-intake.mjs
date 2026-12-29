import { fresh, act, tick } from '../../src/shop.js'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const s = fresh()
s.book.locals = 10
const use = (id) => act(s, id, 0)
for (const id of ['装备料屏', '按时接单', '按时接单', '接单开关', '烧水机'])
  use(id)
tick(s, 2)
for (const id of ['取杯', '标签机', 0, '小茶包', '泡茶']) use(id)
tick(s, 8)
use('泡茶')
tick(s, 17)
use('打包袋')
use('甲位')
for (let i = 0; i < 2; i++) {
  for (const id of ['取杯', '标签机', 1, '茶阀']) use(id)
  tick(s, 4.75)
  for (const id of ['茶阀', 1, '封杯', '甲位']) use(id)
}
assert.equal(s.bays.甲位.cups.length, 2, JSON.stringify(s.hands))
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const show = async () => {
    await p.keyboard.down('Tab')
    await p.evaluate(() => step(0.04))
    const text = await p.locator('#receipt').innerText()
    await p.keyboard.up('Tab')
    return text
  }
  await p.evaluate(() => {
    point(3.47, 0.622, 0.65)
    click()
    step(0.2)
    click()
    step(0.2)
  })
  assert.doesNotMatch(await show(), /取餐台待核/)
  await p.evaluate(() => {
    point(3.47, 1.109, 0.347)
    click()
    step(0.15)
  })
  assert.match(await show(), /取餐台待核 2 杯/)
  await p.screenshot({ path: 'bay-intake.jpg', quality: 94 })
  await p.evaluate(() => {
    point(3.47, 1.002, 0.367)
    click()
    step(0.1)
  })
  assert.doesNotMatch(await show(), /取餐台待核/)
  await p.evaluate(() => {
    click()
    step(0.1)
  })
  assert.match(await show(), /取餐台待核 2 杯/)
  const admitted = await p.evaluate(() => {
    step(54 - read().time)
    return read()
  })
  assert.equal(admitted.book.serial, 3)
  assert.equal(admitted.served, 0)
  const paid = await p.evaluate(() => {
    step(72 - read().time)
    return read()
  })
  assert.equal(paid.served, 2)
  assert.equal(paid.ledger.flows.售茶, 800)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

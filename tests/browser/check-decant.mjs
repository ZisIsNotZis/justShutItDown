import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { fresh, act, tick } from '../../src/shop.js'
import { heatWater } from '../../src/simulate-prep.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  heatWater(s)
  act(s, '茶包', 0)
  act(s, '泡茶', 0)
  tick(s, 8)
  act(s, '泡茶', 0)
  s.book.locals = 2
  act(s, '下架melon', 0)
  act(s, '接单开关', 0)
  tick(s, 34)
  act(s, '接单开关', 0)
  assert.equal(s.book.queue[0].drink, 'jasmine')
  await reloadShop(p, s)
  await enter()
  const start = await p.evaluate(() => {
    point(-1.78, 1.1)
    click()
    click(2)
    point(-0.36, 0.94)
    click(2)
    point(0, 0.94)
    click()
    point(0, 1.41)
    click()
    step(5.615)
    click()
    point(0, 1.06)
    click()
    point(-0.36, 1.06)
    return read()
  })
  assert.ok(Math.abs(start.hands[0]?.tea - 450) < 0.1)
  const iceRefused = await p.evaluate(() => {
    point(1.1, 1.1)
    click()
    point(-0.36, 1.06)
    return read()
  })
  assert.equal(iceRefused.hands[0].ice, false)
  assert.equal(iceRefused.ice.bin, start.ice.bin)
  assert.match(await p.locator('#tips').textContent(), /按住 Q 左手分茶/)
  await p.keyboard.down('q')
  await p.evaluate(() => step(1.0625))
  await p.screenshot({ path: 'decant.jpg' })
  await p.keyboard.up('q')
  const a = await p.evaluate(() => {
    step(0.5)
    return read()
  })
  assert.ok(Math.abs(a.hands[0].tea - 280) < 0.1)
  assert.ok(Math.abs(a.slots[0].tea - 170) < 0.1)
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(0, 0.94)
    click()
    point(-0.36, 1.06)
    click(2)
    point(0, 1.06)
  })
  assert.match(await p.locator('#tips').textContent(), /按住 E 右手分茶/)
  await p.keyboard.down('e')
  await p.evaluate(() => step(0.625))
  await p.keyboard.up('e')
  const b = await p.evaluate(() => {
    step(0.2)
    return read()
  })
  assert.ok(Math.abs(b.hands[1].tea - 70) < 0.1)
  assert.ok(Math.abs(b.slots[1].tea - 380) < 0.1)
  assert.equal(b.spill, 0)
  const sale = await p.evaluate(() => {
    point(0, 1.06)
    click()
    point(-2.7, 1.56, 0.594)
    click()
    point(1.1, 1.1)
    click()
    point(1.72, 1.1)
    click()
    point(2.34, 1.1)
    click()
    return read()
  })
  assert.equal(sale.served, 1)
  assert.equal(sale.ledger.flows.售茶, 400)
  assert.equal(sale.ledger.errors, 0)
  assert.ok(Math.abs(sale.hands[1].tea - 70) < 0.1)
  assert.deepEqual(errors, [])
  console.log(
    '左手倒出 170 ml，重载后右手倒回 100 ml，余量',
    b.hands[1].tea,
    b.slots[1].tea,
  )
} finally {
  await browser.close()
}

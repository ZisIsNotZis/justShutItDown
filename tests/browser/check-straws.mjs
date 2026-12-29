import { openShop } from './browser-fixture.mjs'
import { fresh, tick, act } from '../../src/shop.js'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const s = fresh()
s.book.locals = 10
for (const id of ['下架melon', '接单开关']) act(s, id, 0)
tick(s, 27)
act(s, '接单开关', 0)
act(s, '打包袋', 0)
act(s, '乙位', 0)
for (let i = 0; i < 2; i++) {
  act(s, '取杯', 0)
  act(s, '标签机', 0)
  Object.assign(s.hands[0], { tea: 380, lid: true, until: 160 })
  act(s, '乙位', 0)
}
tick(s, 46)
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  async function load(state) {
    await p.evaluate((state) => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(state)
    }, state)
    await p.reload()
    await enter()
  }
  await load(s)
  const away = await p.evaluate(() => {
    point(4.04, 0.622, 0.65)
    onmousedown({ button: 0 })
    point(4.04, 1.109, 0.347)
    step(0.4)
    point(4.04, 0.622, 0.65)
    step(0.5)
    onmouseup()
    return read()
  })
  assert.equal(away.bays.乙位.straws, 1)
  assert.equal(away.strawBins.乙位, 9)
  for (const button of [0, 2]) {
    await load({ ...s, strawBins: { 甲位: 6, 乙位: button ? 1 : 2 } })
    const consumed = await p.evaluate((button) => {
      point(4.04, 0.622, 0.65)
      onmousedown({ button })
      step(0.85)
      onmouseup()
      return read()
    }, button)
    assert.equal(consumed.bays.乙位.straws, button ? 1 : 2)
    assert.equal(consumed.strawBins.乙位, 0)
    assert.equal(consumed.money, s.money)
    if (!button) continue
    await p.screenshot({ path: 'straw-empty.jpg', quality: 92 })
    const refill = await p.evaluate(() => {
      onmousedown({ button: 0 })
      step(0.3)
      const loaded = read()
      step(0.6)
      onmouseup()
      return [loaded, read()]
    })
    assert.equal(refill[0].strawBins.乙位, 10)
    assert.equal(refill[0].bays.乙位.straws, 1)
    assert.equal(refill[1].bays.乙位.straws, 2)
    assert.deepEqual(refill[1].strawBins, { 甲位: 6, 乙位: 9 })
    assert.equal(refill[1].ledger.flows.独立吸管, -30)
    assert.deepEqual(refill[1].ledger.strawSupply, { used: 2, packs: 1 })
    await p.screenshot({ path: 'straw-full.jpg', quality: 92 })
  }
  await load(s)
  await p.evaluate(() => {
    point(4.04, 0.622, 0.65)
    step(0.12)
  })
  console.log(
    await p.locator('#coach').innerText(),
    await p.locator('#tips').innerText(),
  )
  await p.screenshot({ path: '/tmp/straw-start.jpg' })
  const one = await p.evaluate(() => {
    click()
    step(0.3)
    return read()
  })
  assert.equal(one.bays.乙位.straws, 1)
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(4.04, 0.622, 0.65)
    step(0.15)
  })
  assert.match(await p.locator('#coach').innerText(), /还缺 1 支/)
  await p.evaluate(() => point(3.83, 0.98, 0.46))
  if (process.argv.includes('--straw-photo'))
    await p.screenshot({ path: 'straws.jpg', quality: 94 })
  await p.evaluate(() => {
    point(4.04, 0.622, 0.65)
    click(2)
    point(4.04, 1.109, 0.347)
    step(3.2)
  })
  assert.match(await p.locator('#coach').innerText(), /压封签/)
  await p.screenshot({ path: 'bag-tab.jpg', quality: 94 })
  const two = await p.evaluate(() => {
    click()
    point(3.83, 1.26, 0.37)
    step(0.4)
    return read()
  })
  assert.equal(two.bays.乙位.sealed, true)
  await p.screenshot({ path: 'bag-sealed.jpg', quality: 94 })
  assert.equal(two.bays.乙位.straws, 2)
  await p.evaluate(() => point(3.926, 1.2725, -0.037))
  await p.keyboard.press('q')
  const opened = await p.evaluate(() => {
    step(0.32)
    return read()
  })
  assert.equal(opened.hands[0]?.label.n, 1)
  assert.ok(opened.bays.乙位.torn)
  await p.evaluate(() => {
    point(4.04, 1.002, 0.367)
    click()
    step(3.2)
  })
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(4.04, 1.109, 0.347)
    step(0.12)
  })
  assert.match(await p.locator('#coach').innerText(), /补签 ¥0.05/)
  const rechecked = await p.evaluate(() => {
    click()
    step(2.8)
    return read()
  })
  assert.equal(rechecked.bays.乙位.straws, 2)
  assert.equal(rechecked.ledger.flows.补封签, -5)
  const end = await p.evaluate(() => {
    step(0.4)
    return read()
  })
  assert.equal(end.served, 2)
  assert.equal(end.strawBins.乙位, 8)
  assert.equal(end.ledger.strawSupply.used, 2)
  assert.equal(end.book.departures.at(-1).sealed, true)
  assert.equal(end.book.departures.at(-1).straws, 2)
  assert.deepEqual(errors, [])
  console.log(end.ledger.flows)
} finally {
  await browser.close()
}

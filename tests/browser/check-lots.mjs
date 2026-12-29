import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import { fresh, act, tick } from '../../src/shop.js'
import { prepareFive } from '../../src/simulate-prep.js'

const s = fresh()
prepareFive(s)
s.tea = 1000
s.teaDate = 360
for (const id of ['接单开关', '接单开关', '取杯', '标签机']) {
  tick(s, 0.7)
  act(s, id, 0)
}
s.book.queue[0].pickupAt = s.time + 40
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  for (const enough of [false, true]) {
    s.fruitDates = [20, 30, 40, enough ? 80 : 41, enough ? 95 : 42]
    await p.evaluate((state) => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(state)
      localStorage.removeItem('coach')
    }, s)
    await p.reload()
    await enter()
    await p.keyboard.press('h')
    await p.evaluate(() => {
      point(-2.4, 1.285, 0.272)
      step(0.15)
    })
    assert.match(
      await p.locator('#coach').innerText(),
      enough ? /留临期给早客/ : /撑不到核单/,
    )
    assert.match(
      await p.locator('#tips').innerText(),
      enough ? /左手取第4份/ : /撑不到核单/,
    )
    if (!enough) continue
    await p.screenshot({ path: 'lot-pickup.jpg', quality: 94 })
    const out = await p.evaluate(() => {
      click(0)
      step(0.3)
      return read()
    })
    assert.equal(out.hands[0].until, 80)
    assert.deepEqual(out.fruitDates, [20, 30, 40, 95])
  }
  for (const melon of [true, false]) {
    const state = structuredClone(s)
    state.melon = 10
    state.fruitDates = Array(10).fill(42)
    if (!melon) {
      state.book.queue[0].drink = state.hands[0].label.drink = 'lemon'
      state.citrus = {
        ready: [30, 35, 42].map((until) => ({ day: state.day, n: 7, until })),
      }
    }
    await p.evaluate((state) => {
      onpagehide = null
      localStorage.tea1 = JSON.stringify(state)
      localStorage.removeItem('coach')
    }, state)
    await p.reload()
    await enter()
    await p.keyboard.press('h')
    await p.evaluate((melon) => {
      if (melon) point(-2.4, 1.285, 0.272)
      else point(-1.25, 1.65)
      step(0.1)
    }, melon)
    const hint = melon ? /弃1份腾位/ : /拆包 ¥1.20/
    assert.match(await p.locator('#coach').innerText(), hint)
    assert.match(await p.locator('#tips').innerText(), hint)
    await p.screenshot({
      path: melon ? 'lot-space.jpg' : 'lot-pack.jpg',
      quality: 94,
    })
    await p.keyboard.down('Shift')
    const end = await p.evaluate((melon) => {
      click(melon ? 2 : 0)
      step(0.3)
      return read()
    }, melon)
    await p.keyboard.up('Shift')
    if (melon) {
      assert.equal(end.melon, 9)
      assert.equal(end.ledger.earlyFruitWaste, 1)
    } else {
      assert.equal(end.citrus.ready.length, 3)
      assert.ok(end.hands[0].lemon)
      assert.equal(end.ledger.flows.柠檬片, -120)
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

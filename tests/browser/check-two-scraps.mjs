import { chromium } from 'playwright'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { fresh, act } from '../../src/shop.js'
import assert from 'node:assert/strict'

const s = fresh()
for (const h of [0, 1]) {
  act(s, '取杯', h)
  Object.assign(s.hands[h], { tea: 200, pearls: h, lid: !!h })
}
act(s, '打烊', 0)
act(s, '次日', 0)
assert.equal(s.day, 2)
assert.ok(s.hands.every((c) => c.stale))
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await reloadShop(p, s)
  await enter()
  await p.evaluate(() => {
    point(-3.97, 0.48, 0.558)
    step(0.3)
  })
  assert.match(await p.locator('#tips').innerText(), /空格一起回收两杯/)
  await p.evaluate(() => {
    window.hits = []
    const set = AudioParam.prototype.setValueAtTime
    AudioParam.prototype.setValueAtTime = function (v, t) {
      if (v === 182 || v === 213) hits.push(v)
      return set.call(this, v, t)
    }
    onkeydown({ code: 'Space' })
    onkeyup({ code: 'Space' })
    step(0.17)
  })
  await p.screenshot({ path: 'two-scraps.jpg', quality: 94 })
  const result = await p.evaluate(() => {
    step(0.21)
    return { hits, s: read() }
  })
  assert.deepEqual(result.hits, [182, 213])
  assert.deepEqual(result.s.hands, [null, null])
  assert.deepEqual(result.s.clean.hands, [true, true])
  assert.equal(result.s.ledger.wasteTea, 400)
  assert.equal(result.s.ledger.wastePearls, 1)
  assert.equal(result.s.ledger.cupWaste.groups.隔夜.count, 2)
  // Force a blank storage view on this exact navigation entry. Keep
  // normal HTTP origins on the ordinary disk path.
  const offline = p.url().startsWith('file:')
  const reset =
    offline &&
    (await p.addInitScript(() => {
      localStorage.removeItem('tea1')
      localStorage.removeItem('tea1.previous')
    }))
  await p.reload()
  if (offline) {
    await reset.dispose()
    assert.match(await p.locator('#saveStatus').innerText(), /已恢复本页/)
  }
  assert.equal(
    await p.evaluate(
      () => JSON.parse(localStorage.tea1).ledger.cupWaste.filled,
    ),
    2,
  )
  await enter()
  const after = await p.evaluate(() => {
    point(2.94, 1.066, 0.27)
    onkeydown({ code: 'Space' })
    onkeyup({ code: 'Space' })
    step(0.1)
    return read()
  })
  assert.deepEqual(after.clean.hands, [false, false])
  assert.equal(after.ledger.cupWaste.filled, 2)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

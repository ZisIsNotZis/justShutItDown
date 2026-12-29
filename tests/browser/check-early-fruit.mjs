import { followGuide } from './follow-guide.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop } from './browser-fixture.mjs'
import { readFileSync } from 'node:fs'
import { continuous } from '../../tools/sim/simulate-continuous.mjs'
let save
// Exercise the live first shortage before replaying the old two-order save.
continuous(
  9,
  2,
  true,
  (s, id, line) => {
    if (!save && id === '订瓜' && line.includes('先订一箱'))
      save = structuredClone(s)
  },
  true,
  undefined,
  false,
)
assert.ok(save)
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'continuous'
  }, save)
  async function coach(key) {
    if (key) await p.keyboard.press(key)
    return p.evaluate(() => {
      step(0.02)
      return document.querySelector('#coach').innerText
    })
  }
  await p.reload()
  await enter()
  assert.match(await coach(), /缺 1 份瓜.*18 秒到/)
  assert.match(await coach('j'), /J 恢复提前订瓜/)
  await p.reload()
  await enter()
  assert.match(await coach(), /J 恢复提前订瓜/)
  assert.match(await coach('j'), /缺 1 份瓜/)
  save = JSON.parse(
    readFileSync(
      new URL('../../fixtures/early-fruit-ee42618.json', import.meta.url),
      'utf8',
    ),
  )
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
  }, save)
  await p.reload()
  await enter()
  assert.match(await coach(), /缺 1 份瓜.*18 秒到/)
  assert.match(await coach('j'), /拿杯.*J 恢复提前订瓜/)
  await p.reload()
  await enter()
  assert.match(await coach(), /拿杯.*J 恢复提前订瓜/)
  assert.match(await coach('j'), /缺 1 份瓜/)
  await p.evaluate(() => point(-3.64, 1.84, -0.21))
  await p.screenshot({ path: 'early-fruit-three.jpg', quality: 93 })
  const [before, after] = await p.evaluate(() => {
    const a = read()
    click()
    return [a, read()]
  })
  assert.equal(before.supply.eta, null)
  assert.equal(before.melon, 0)
  assert.deepEqual(
    before.book.queue.map((o) => o.left),
    [2, 1],
  )
  assert.equal(after.money, before.money - 8)
  assert.ok(after.supply.eta > 17)
  assert.match(await coach(), /拿杯/)
  for (const early of [true, false]) {
    await p.evaluate(
      ({ s, early }) => {
        window.onpagehide = null
        localStorage.tea1 = JSON.stringify(s)
        localStorage.earlyFruit = early ? 'on' : 'off'
      },
      { s: save, early },
    )
    await p.reload()
    await enter()
    await p.setViewportSize({ width: 480, height: 304 })
    const trail = await followGuide(p, false, false, 480, 40)
    const end = await p.evaluate(() => read())
    const log = trail.join('\n')
    assert.match(log, /干净手带上捣棒/)
    assert.match(log, /扎第二袋/)
    assert.match(log, /右键洗手/)
    assert.equal(log.includes('等瓜到'), !early)
    assert.equal(end.ledger.errors, save.ledger.errors)
    if (early) {
      assert.equal(
        end.served,
        save.served + save.book.queue.reduce((n, o) => n + o.left, 0),
      )
      for (const order of save.book.queue)
        assert.ok(!end.book.queue.some((o) => o.id === order.id))
      assert.equal(end.ledger.missed, save.ledger.missed)
      assert.ok(end.time < save.book.queue.find((o) => o.id === 40).due)
    }
    await p.setViewportSize({ width: 1200, height: 760 })
    console.log(
      early,
      end.time - save.time,
      end.book.queue.map((o) => o.id),
      end.ledger.missed,
      trail.filter((l) => /等瓜到|先订一箱|用完了|后门有一箱/.test(l)),
    )
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

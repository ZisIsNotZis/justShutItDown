import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { earnParty } from '../../tools/sim/simulate-party.mjs'
import { act, tick } from '../../src/shop.js'

const s = earnParty()
act(s, '上架melon', 0)
act(s, '上架jasmine', 0)
act(s, '接单开关', 0)
act(s, '接单开关', 0)
tick(s, 3)
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await reloadShop(p, s)
  await enter()
  await p.evaluate(() => {
    point(-2.7, 1.814, 0.56)
    step(0.1)
    window.wheels = 0
    window.addEventListener('wheel', () => wheels++)
  })
  for (let i = 1; i <= 2; i++) {
    await p.mouse.wheel(0, 100)
    await p.waitForFunction((n) => window.wheels === n, i, {
      polling: 50,
      timeout: 3000,
    })
    await p.evaluate(() => step(0.1))
  }
  const hint = await p.locator('#tips').innerText()
  console.log(hint)
  assert.match(hint, /茉莉纯茶 去冰.*4 张/)
  await p.screenshot({ path: 'clip.jpg' })
  const result = await p.evaluate(() => {
    click(2)
    point(-2.7, 1.56, 0.594)
    click()
    return read()
  })
  assert.deepEqual(
    result.hands[1].strip.map((l) => l.n),
    [5, 6, 7, 8],
  )
  assert.equal(result.hands[0].strip[0].id, s.book.queue[0].id)
  assert.equal(result.printer.roll.length, 8)
  await p.reload()
  await enter()
  const t = await p.evaluate(() => read())
  assert.deepEqual(t.hands, result.hands)
  assert.deepEqual(errors, [])
  console.log('读档保留右手接龙纯茶四签、左手小叶单签，机内余八签')
} finally {
  await browser.close()
}

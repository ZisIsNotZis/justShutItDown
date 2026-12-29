import { lemonRow } from '../../tools/sim/simulate-lemon.mjs'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await reloadShop(p, lemonRow('melonLemon'))
  await enter()
  const edge = await p.evaluate(() => {
    point(-1.4, 0.69, 0.614)
    onkeydown({ code: 'ShiftLeft' })
    click()
    onkeyup({ code: 'ShiftLeft' })
    click()
    point(-1.95, 1.13, 0.42)
    for (let i = 0; i < 40; i++) {
      step(0.04)
      const s = read()
      if (s.press.edge && s.slots[3].zest === 1) return s
    }
    return read()
  })
  console.log(edge.press)
  assert.equal(edge.slots[3].zest, 1)
  await p.screenshot({ path: 'rim-press.jpg', quality: 94 })
  await p.reload()
  await enter()
  const after = await p.evaluate(() => {
    point(-1.4, 1.08, 0.42)
    step(15)
    return read()
  })
  assert.equal(after.press.count, 32)
  assert.equal(after.ledger.flows.设备, -12400)
  for (const c of after.slots.slice(3, 7))
    assert.deepEqual([c.hits, c.juice, c.zest, c.tea], [8, 2, 2, 0])
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

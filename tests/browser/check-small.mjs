import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const a = await p.evaluate(() => {
    onkeydown({ code: 'KeyH' })
    point(-0.525, 1.678, -0.135)
    unpackBoiler()
    click()
    point(0.625, 1.078, 0.052)
    click()
    step(1.5)
    return read()
  })
  console.log(a.hands, a.leaves)
  assert.equal(a.hands[0]?.litres, 1)
  await p.screenshot({ path: 'small-tea.jpg' })
  const b = await p.evaluate(() => {
    point(0, 1.585, 0.078)
    click()
    step(3)
    return read()
  })
  assert.equal(b.batch, 1000)
  assert.equal(b.ledger.water, 1)
  await p.reload()
  await enter()
  const c = await p.evaluate(() => {
    step(5.2)
    point(0, 1.585, 0.078)
    click()
    point(0.625, 1.078, 0.052)
    click(2)
    click(2)
    return read()
  })
  assert.equal(c.tea, 1000)
  assert.equal(c.hands[1].litres, 2)
  assert.equal(c.leaves.packets, 4)
  assert.equal(c.leaves.singles, 0)
  assert.equal(c.ledger.flows.茶底, -100)
  assert.deepEqual(errors, [])
  console.log('一升出茶，余下两袋右手取走')
} finally {
  await browser.close()
}

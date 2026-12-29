import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop } from './browser-fixture.mjs'
import { fresh, act, tick } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.book.visits = 3
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  tick(s, 1)
  act(s, '打包袋', 1)
  for (const ice of [false, true]) {
    act(s, '取杯', 0)
    act(s, '标签机', 0)
    Object.assign(s.hands[0], {
      fruit: true,
      tea: 300,
      hits: 4,
      ice,
      lid: true,
      until: 500,
    })
    act(s, '袋内取放', 1)
  }
  assert.match(act(s, '出餐', 1), /退杯/)
  // Seed the current document once. No startup scripts may replace the
  // actual next-day save when the browser is reloaded for verification.
  async function seed(world) {
    await p.evaluate(state => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(state)
      localStorage.coach = 'off'
    }, world)
    await p.reload()
    await enter()
  }
  await seed(s)
  await p.evaluate(() => {
    point(-3.97, 0.48, 0.558)
    step(0.1)
  })
  assert.match(
    await p.locator('#tips').innerText(),
    /末杯 #1-2.*E 先取红盖 #1-1/,
  )
  await p.screenshot({ path: 'cup-bin.jpg', quality: 92 })
  await p.keyboard.press('e')
  const partial = await p.evaluate(() => {
    click()
    return read()
  })
  assert.equal(partial.ledger.cupWaste.groups.客退.tea, 300)
  assert.equal(partial.hands[1].cups[0].label.n, 2)
  tick(partial, partial.book.queue[0].due - partial.time + 1)
  assert.equal(partial.book.queue.length, 0)
  await seed(partial)
  const report = await p.evaluate(() => {
    point(-3.97, 0.48, 0.558)
    click(2)
    click(2)
    point(2.94, 1.066, 0.256)
    click()
    click(2)
    point(4.04, 0.706, 0.625)
    click()
    step(0.1)
    return read()
  })
  assert.equal(report.phase, 'closed', JSON.stringify(report.hands))
  assert.equal(report.history[0].wasteTea, 600)
  assert.equal(report.history[0].cupWaste.groups.废签.ice, 1)
  await p.keyboard.press('Enter')
  assert.equal(await p.evaluate(() => JSON.parse(localStorage.tea1).day), 2)
  await p.evaluate(() => step(0.1))
  await p.reload()
  await enter()
  const resumed = await p.evaluate(() => read())
  assert.equal(resumed.day, 2, JSON.stringify([resumed.phase, resumed.time, resumed.history.length]))
  await p.keyboard.down('b')
  await p.evaluate(() => {
    step(0.1)
    document.querySelector('#balance').scrollTop = 10000
  })
  const text = await p.locator('#balance').innerText()
  assert.match(text, /回收口 · 倒掉 2 杯/)
  assert.match(text, /茶300ml、瓜1份、冰1份/)
  await p.screenshot({ path: 'cup-waste.jpg', quality: 92 })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

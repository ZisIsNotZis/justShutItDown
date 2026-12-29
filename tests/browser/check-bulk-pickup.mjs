import { openShop, reloadShop } from './browser-fixture.mjs'
import { fresh, act, tick } from '../../src/shop.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.book.visits = 3
  s.book.contracts = 2
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  tick(s, 17)
  for (const i of [3, 4, 5, 6, 8, 9, 10, 11]) {
    s.hands[0] = {
      tea: 300,
      fruit: true,
      hits: 4,
      lid: true,
      ice: true,
      until: 240,
    }
    act(s, '标签机', 0)
    act(s, i, 0)
  }
  await reloadShop(p, s)
  await enter()
  const staged = await p.evaluate(() => {
    point(2.39, 0.72, 0.643)
    click()
    click(2)
    for (const [button, x] of [
      [0, -2.04],
      [2, 0.76],
    ]) {
      point(x, 1.08, 0.42)
      onmousedown({ button })
      point(x + 0.96, 1.08, 0.42)
      onmouseup()
    }
    point(3.47, 1.002, 0.367)
    click(2)
    point(4.04, 1.002, 0.367)
    click()
    point(3.745, 0.805, 0.46)
    step(0.1)
    return read()
  })
  assert.deepEqual(
    staged.bays.甲位?.cups.map((c) => c.label.n),
    [5, 6, 7, 8],
    JSON.stringify(staged.hands),
  )
  assert.equal(staged.bays.乙位.cups.length, 4)
  assert.equal(staged.served, 0)
  await p.screenshot({ path: 'bulk-bays.jpg' })
  await p.reload()
  await enter()
  const first = await p.evaluate(() => {
    point(3.21, 1.1, 0.367)
    const s = read()
    step(s.bays.甲位.placed + 3.32 - s.time)
    onkeydown({ code: 'Tab', preventDefault() {} })
    step(0.01)
    return read()
  })
  assert.equal(first.served, 4)
  assert.equal(first.bays.甲位, null)
  assert.equal(first.bays.乙位.cups.length, 4)
  assert.match(
    await p.locator('#receipt').textContent(),
    /已收 4\/100.*台上 4 杯.*\n上批 甲位 · 杯号 5、6、7、8/,
  )
  await p.screenshot({ path: 'bulk-check.jpg' })
  await p.evaluate(() => {
    onkeyup({ code: 'Tab' })
    point(3.21, 1.42, -0.495)
    step(0.01)
  })
  await p.screenshot({ path: 'bulk-carry.jpg' })
  const second = await p.evaluate(() => {
    step(3)
    return read()
  })
  assert.equal(second.served, 8)
  assert.equal(second.bays.乙位, null)
  assert.equal(second.ledger.flows.售茶, 5600)
  assert.equal(second.book.queue[0].left, 92)
  assert.deepEqual(errors, [])
  console.log(second.book.queue[0].handoffs)
} finally {
  await browser.close()
}

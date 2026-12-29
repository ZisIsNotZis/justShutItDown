import { openShop } from './browser-fixture.mjs'
import { fresh, act } from '../../src/shop.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.money = 180
  s.tea = 1500
  s.teaDate = 0.1
  s.book.visits = 3
  for (const id of ['自动提篮', '装预投仓', '烧水机', '接单开关', '接单开关'])
    act(s, id, 0)
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const start = await p.evaluate(() => {
    point(-4.01, 0.749, 0.607)
    click()
    point(-0.99, 0.305, 0.625)
    click()
    point(-1.57, 1.39, 0.2)
    onmousemove({ movementX: 0.93 / 0.002, movementY: 0 })
    step(0.05)
    return read().prepper
  })
  console.log(start?.teaDuty, start?.task, errors)
  assert.ok(start?.teaDuty)
  const partial = await p.evaluate(() => {
    for (let i = 0; i < 100; i++) {
      const s = read()
      if (s.ledger.teaLoss?.staffDrain > 400)
        return [s.tea, s.ledger.teaLoss.staffDrain, s.prepper.task]
      step(0.1)
    }
  })
  console.log('排茶中途', partial)
  assert.equal(partial[2], '排过期茶')
  assert.ok(Math.abs(partial[0] + partial[1] - 1500) < 1e-6)
  await p.screenshot({ path: 'staff-drain.jpg', quality: 93 })
  await p.reload()
  await enter()
  for (const [tool, file] of [
    ['茶包', 'staff-dry-tea.jpg'],
    ['湿茶包', 'staff-wet-tea.jpg'],
  ]) {
    const state = await p.evaluate((tool) => {
      if (tool === '湿茶包') {
        step(2)
        onmousemove({ movementX: -0.93 / 0.002, movementY: 0 })
        point(2.14, 1.34, 0.2)
        onmousemove({ movementX: -1.34 / 0.002, movementY: 0 })
        step(0.05)
      }
      for (let i = 0; i < 230; i++) {
        step(0.1)
        const w = read().prepper
        if (
          w.hands[0]?.tool === tool &&
          w.walking &&
          (tool === '湿茶包' || w.hands[0].litres === 2)
        )
          return w
      }
      return read().prepper
    }, tool)
    console.log(state.task, state.x, state.hands[0]?.tool)
    assert.equal(state.hands[0]?.tool, tool)
    await p.screenshot({ path: file, quality: 93 })
    await p.reload()
    await enter()
  }
  const end = await p.evaluate(() => {
    step(7)
    return read()
  })
  assert.equal(end.tea, 2000)
  assert.ok(Math.abs(end.ledger.teaLoss.staffDrain - 1500) < 1e-6)
  assert.ok(Math.abs(end.ledger.wasteTea - 1500) < 1e-6)
  assert.equal(end.prepper.teaLoaded, 2)
  assert.equal(end.prepper.teaWaste, 1)
  assert.equal(end.ledger.trash.tea, 1)
  assert.equal(end.prepper.dirty[0], false)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

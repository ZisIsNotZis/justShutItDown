import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
function start() {
  const s = fresh()
  s.book.locals = 10
  for (const id of ['下架melon', '接单开关']) act(s, id, 0)
  tick(s, 27)
  act(s, '接单开关', 0)
  for (let i = 8; i < 10; i++) {
    act(s, '取杯', 0)
    Object.assign(s.hands[0], { tea: 380, until: 150 })
    act(s, '标签机', 0)
    act(s, i, 0)
  }
  return s
}
const s = start()
import { openShop, reloadShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await reloadShop(p, s)
  await enter()
  const side = process.argv.includes('--side')
  const w = await p.evaluate((side) => {
    step(0.01)
    point(1.4, 0.69, 0.607)
    click()
    point(1.4, 0.3, 0.622)
    click()
    if (side) {
      point(3.77, 1.38)
      onkeydown({ code: 'KeyW' })
      step(0.19 / 2.25)
      onkeyup({ code: 'KeyW' })
      onmousemove({ movementX: -425, movementY: 75 })
      for (let i = 0; i < 180; i++) {
        step(0.1)
        const w = read().staff
        if (w?.task === '装袋' && w.progress === 2) {
          step(Math.max(0, w.next - read().time - 0.055))
          return read().staff
        }
      }
      return read().staff
    }
    point(4.25, 1.31)
    onmousemove({ movementX: -615, movementY: 0 })
    for (let i = 0; i < 80 && !read().staff?.hands[0]; i++) step(0.1)
    step(0.18)
    return read().staff
  }, side)
  console.log(w)
  if (side) {
    assert.equal(w.target, '甲位')
    assert.ok(Math.abs(w.x - 3.08) < 1e-6)
    await p.screenshot({ path: 'staff-side.jpg', quality: 92 })
    const result = await p.evaluate(() => {
      step(12)
      return read()
    })
    assert.equal(result.bays.甲位.cups.length, 2)
    assert.equal(result.bays.乙位, null)
    assert.equal(result.ledger.flows.打包袋, -25)
  } else {
    await p.screenshot({ path: 'staff-pack.jpg' })
    assert.equal(w.hands[0]?.tool, '打包袋')
    await p.reload()
    await enter()
    assert.equal(
      await p.evaluate(() => {
        step(10)
        return read().staff.packed
      }),
      2,
    )
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

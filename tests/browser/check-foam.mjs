import { counter } from '../../tools/velvet-fixture.mjs'
import { fresh, act, tick } from '../../src/shop.js'
import { openShop, reloadShop } from './browser-fixture.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  for (const fruit of [false, true]) {
    const s = fruit ? counter() : fresh()
    if (fruit) act(s, '上架melonFoam', 0)
    act(s, '下架melon', 0)
    s.book.locals = 9
    act(s, '接单开关', 0)
    tick(s, 27)
    act(s, '接单开关', 0)
    const { p, enter, errors } = await openShop(browser)
    await reloadShop(p, s)
    await enter()
    if (fruit) {
      const states = await p.evaluate(() => {
        point(-0.465, 2.533, 3.08 - 3.24)
        onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
        step(0.05)
        click()
        const off = read().book.off.melonFoam
        click()
        onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
        step(0.05)
        return [off, read().book.off.melonFoam]
      })
      assert.deepEqual(states, [true, false])
    }
    const a = await p.evaluate((fruit) => {
      if (!fruit) {
        point(-0.525, 1.678, -0.135)
        click()
        step(6.2)
        point(0.625, 1.43, 0.052)
        click()
        point(0, 1.58)
        click()
      }
      point(-1.78, 1.1)
      click(2)
      point(-2.7, 1.56, 0.594)
      click(2)
      if (fruit) {
        point(-2.4, 1.1)
        click(2)
        point(-1.1, 1.1)
        onmousedown({ button: 2 })
        step(1.5)
        onmouseup()
      }
      point(0.21, 1.07, 0.216)
      const turn = () => {
        onmousemove({ movementY: 0, movementX: Math.PI / 0.002 })
        step(0.01)
      }
      turn()
      click(2)
      finishDose(1)
      turn()
      point(0, 0.94)
      click(2)
      step(5.5)
      point(0, 1.58)
      click()
      point(0, 1.41)
      click()
      step(fruit ? 3.24 : 4.115)
      click()
      point(0, 1.06)
      click(2)
      point(1.1, 1.1)
      click(2)
      point(1.72, 1.1)
      click(2)
      onkeydown({ code: 'KeyE' })
      step(1.25)
      onkeyup({ code: 'KeyE' })
      point(2.34, 1.1)
      step(1.4)
      return read()
    }, fruit)
    console.log(a.hands, a.book.queue)
    await p.screenshot({ path: fruit ? 'melon-foam.jpg' : 'foam.jpg' })
    assert.ok(a.hands[1].foamUntil > a.time)
    await p.reload()
    await enter()
    const b = await p.evaluate(() => {
      point(2.34, 1.1)
      click(2)
      return read()
    })
    assert.equal(b.ledger.flows.售茶, fruit ? 900 : 600)
    assert.deepEqual(errors, [])
    await p.close()
  }
} finally {
  await browser.close()
}

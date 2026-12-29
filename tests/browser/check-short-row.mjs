import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import { fresh, act, tick } from '../../src/shop.js'
import { cup } from '../../src/prep.js'

const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  for (const n of [2, 4]) {
    const s = fresh()
    delete s.book.seed
    s.book.locals = n === 4 ? 8 : 10
    act(s, '接单开关', 0)
    act(s, '接单开关', 0)
    act(s, '取杯', 0)
    tick(s, 1)
    act(s, '标签机', 0)
    Object.assign(s.hands[0], {
      tea: 300,
      fruit: true,
      hits: 4,
      ice: true,
      lid: true,
    })
    act(s, '出餐', 0)
    act(s, '接单开关', 0)
    tick(s, 26.5)
    act(s, '接单开关', 0)
    tick(s, 1)
    s.tea = 3000
    s.teaDate = 500
    s.looseCups = { left: n, eta: 12 }
    assert.equal(s.book.queue[0].qty, n)
    s.slots[8 + n] = { ...cup(), tea: 70, lid: true }
    await p.evaluate((state) => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(state)
      localStorage.coach = 'on-1'
      localStorage.stageCups = 'left'
      localStorage.shortCups = 'off'
    }, s)
    await p.reload()
    await enter()
    await p.evaluate(() => step(0.1))
    const coach = p.locator('#coach')
    assert.match(await coach.innerText(), /右排连贴/)
    await p.keyboard.press('n')
    await p.evaluate(() => step(0.1))
    assert.match(await coach.innerText(), /先撕/)
    assert.deepEqual(
      await p.evaluate(() => [localStorage.stageCups, localStorage.shortCups]),
      ['left', 'right'],
    )
    const paper = n === 4 ? 2 : 0
    await p.evaluate((paper) => {
      point(-2.7, 1.56, 0.59)
      click(paper)
      point(-2.16, 1.44, 0.045)
      step(0.1)
    }, paper)
    assert.match(
      await p.locator('#tips').innerText(),
      new RegExp('按签取 ' + n + ' 杯'),
    )
    await p.evaluate((paper) => {
      click(2 - paper)
      point(0.76, 0.94, 0.42)
      step(0.2)
    }, paper)
    assert.match(await coach.innerText(), /边排边贴/)
    await p.screenshot({ path: 'short-stack-' + n + '.jpg', quality: 92 })
    const after = await p.evaluate(() => {
      onmousedown({ button: 0 })
      onmousedown({ button: 2 })
      onkeydown({ code: 'KeyD' })
      step(0.58)
      onkeyup({ code: 'KeyD' })
      onmouseup()
      step(0.35)
      onkeydown({ code: 'KeyA' })
      step(0.3)
      onkeyup({ code: 'KeyA' })
      step(0.1)
      return read()
    })
    assert.deepEqual(after.hands, [null, null])
    assert.deepEqual(
      after.slots.slice(8, 8 + n).map((c) => c.label.n),
      Array.from({ length: n }, (_, i) => i + 1),
    )
    assert.equal(after.slots[8 + n].tea, 70)
    assert.equal(after.slots[8 + n].label, undefined)
    assert.equal(after.ledger.flows.杯材 - s.ledger.flows.杯材, -30 * n)
    assert.doesNotMatch(await coach.innerText(), /N 改左排/)
    await p.screenshot({ path: 'short-row-' + n + '.jpg', quality: 92 })
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

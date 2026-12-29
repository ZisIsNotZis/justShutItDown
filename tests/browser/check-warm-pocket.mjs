import { openShop } from './browser-fixture.mjs'
import { coolingBag } from '../../tools/warm-handoff-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = coolingBag()
  const expiry = process.argv.includes('--expiry')
  if (expiry) {
    const bag = s.bays.甲位
    bag.cups[1].coolAt = bag.cups[0].coolAt
    bag.cups[1].until = s.book.queue[0].pickupAt - 1
  }
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'on'
  }, s)
  await p.reload()
  await enter()
  const hint = await p.evaluate(() => {
    point(3.47, 1.002, 0.367)
    step(0.4)
    return document.querySelector('#tips').innerText
  })
  console.log(hint)
  assert.match(hint, /抽第 2 杯/)
  await p.screenshot({
    path: expiry ? 'expiry-pocket.jpg' : 'warm-pocket.jpg',
    quality: 94,
  })
  await p.keyboard.press('q')
  const lifted = await p.evaluate(() => {
    step(0.2)
    return read()
  })
  assert.equal(lifted.hands[0]?.label.n, 2)
  assert.deepEqual(lifted.bays.甲位.pockets, [0, 1, 2])
  await p.reload()
  await enter()
  if (expiry) {
    const hint = await p.evaluate(() => {
      step(0.2)
      return document.querySelector('#tips').innerText
    })
    console.log(hint)
    assert.match(hint, /回收补签/)
  } else {
    const done = await p.evaluate(() => {
      point(1.72, 1.1)
      onkeydown({ code: 'ShiftLeft' })
      click()
      onkeyup({ code: 'ShiftLeft' })
      point(0, 0.94)
      click()
      step(5)
      point(0, 1.06)
      click()
      point(1.72, 1.1)
      click()
      point(3.47, 1.002, 0.367)
      click()
      step(10)
      return read()
    })
    console.log(
      done.served,
      done.time,
      done.bays.甲位?.problem,
      done.hands[0]?.label,
    )
    assert.equal(done.served, s.served + 4)
    assert.equal(done.bays.甲位, null)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

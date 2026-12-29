import { openShop } from './browser-fixture.mjs'
import { act, fresh } from '../../src/shop.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  const overlap = process.argv.includes('--overlap')
  if (overlap) {
    s.money = 100
    act(s, '切配机', 0)
    Object.assign(s.book.queue[0], { qty: 10, left: 10 })
  }
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const before = await p.evaluate(() => {
    point(1.4, 0.69, 0.607)
    click()
    point(-3.55, 0.749, 0.607)
    click()
    return [read().staff, document.querySelector('#tips').textContent]
  })
  assert.ok(before[0]?.fruitPrep, JSON.stringify(before))
  if (overlap) {
    const parallel = await p.evaluate(() => {
      point(-2.05, 1.31, 0.1)
      onmousemove({ movementY: 0, movementX: -1.12 / 0.002 })
      for (let i = 0; i < 300; i++) {
        step(0.05)
        const s = read()
        if (s.prep.board && s.prep.sink) return s
      }
      return read()
    })
    assert.ok(
      parallel.prep.board && parallel.prep.sink?.remaining,
      JSON.stringify(parallel.staff),
    )
    await p.screenshot({ path: 'staff-overlap.jpg', quality: 93 })
    await p.reload()
    await enter()
    const done = await p.evaluate(() => {
      point(-2.05, 1.31, 0.1)
      for (let i = 0; i < 80 && read().melon < 10; i++) step(0.1)
      return read()
    })
    assert.equal(done.melon, 10)
    assert.equal(done.staff.fruitLoaded, 2)
    assert.deepEqual(errors, [])
    console.log(parallel.prep.board, parallel.prep.sink, done.melon)
  } else {
    await p.screenshot({ path: 'melon-duty.jpg', quality: 93 })
    const wash = await p.evaluate(() => {
      point(-2.05, 1.31, 0.1)
      onmousemove({ movementY: 0, movementX: -1.12 / 0.002 })
      for (let i = 0; i < 100 && !read().prep.sink; i++) step(0.1)
      step(0.25)
      return read()
    })
    assert.ok(wash.prep.sink, JSON.stringify(wash.staff))
    await p.screenshot({ path: 'staff-wash.jpg', quality: 93 })
    const lifted = await p.evaluate(() => {
      for (let i = 0; i < 35 && !read().staff.hands[0]?.washed; i++) step(0.1)
      step(0.1)
      return read()
    })
    assert.equal(lifted.staff.hands[0]?.washed, true)
    await p.screenshot({ path: 'staff-melon.jpg', quality: 93 })
    await p.reload()
    await enter()
    const cut = await p.evaluate(() => {
      point(-1.73, 1.21, 0.1)
      onmousemove({ movementY: 0, movementX: -1.06 / 0.002 })
      for (let i = 0; i < 55 && (read().prep.board?.cuts ?? 0) < 2; i++)
        step(0.05)
      return read()
    })
    assert.equal(cut.prep.board?.cuts, 2, JSON.stringify(cut.staff))
    await p.screenshot({ path: 'staff-chop.jpg', quality: 93 })
    const end = await p.evaluate(() => {
      step(4)
      return read()
    })
    assert.equal(end.melon, 5)
    assert.equal(end.staff.fruitLoaded, 1)
    assert.equal(end.supply.stock, 1)
    assert.equal(end.money, 1)
    assert.deepEqual(errors, [])
    console.log(end.staff.task, end.prep, end.fruitDates)
  }
} finally {
  await browser.close()
}

import { openShop, reloadShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { stagedBench } from '../../tools/bench-shift.mjs'

const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  for (const module of ['加瓜', null]) {
    const s = stagedBench(module, false)
    await reloadShop(p, s)
    await enter()
    const a = await p.evaluate((front) => {
      point(1.34, 0.495, 0.622)
      onkeydown({ code: 'ShiftLeft' })
      click(2)
      onkeyup({ code: 'ShiftLeft' })
      const assigned = read().staff.benchDuty
      point(front ? -1.69 : 1.42, 1.095, front ? 0.03 : 0.1)
      onmousemove({ movementX: (front ? -0.45 : 2.66) / 0.002, movementY: 0 })
      step(0.1)
      return [assigned, document.querySelector('#tips').innerText]
    }, !!module)
    console.log(a)
    assert.equal(a[0], true)
    await p.screenshot({
      path: module ? 'bench-front.jpg' : 'bench-back.jpg',
      quality: 94,
    })
    const mid = await p.evaluate(() => {
      for (let i = 0; i < 260; i++) {
        step(0.1)
        const w = read().staff
        if (w.hands.filter(Boolean).length === 1) return w
      }
      return read().staff
    })
    console.log(mid.task, mid.target, mid.x, mid.z)
    assert.equal(mid.hands.filter(Boolean).length, 1)
    assert.equal(mid.back, !module)
    await p.reload()
    await enter()
    const end = await p.evaluate(() => {
      step(28)
      return read()
    })
    assert.equal(end.staff.packed, 2, end.staff.task)
    assert.equal(end.monitor.current.carry.bench.starts, 1)
    assert.equal(end.monitor.current.trips.pairs, 1)
    assert.equal(end.blackPot.ml, 500)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

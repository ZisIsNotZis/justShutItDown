import { fresh, act } from '../../src/shop.js'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const floor = process.argv.includes('--floor')
  const idle = process.argv.includes('--idle')
  const s = fresh()
  act(s, '请备料员', 0)
  if (!idle) act(s, '店员清皮', 0)
  s.phase = 'service'
  s.book.accepting = idle
  if (idle) s.book.next = 80
  Object.assign(s.clean, { board: 6, bench: 6, pearls: { 8: 3 } })
  const spoon = !idle && !floor
  if (spoon) s.clean.scoop = 'dirty'
  if (floor)
    Object.assign(s.clean, { floorTea: 1575, jugFloor: 525, jugSpill: 300 })
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    window.onpagehide = null
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  if (idle) {
    const assigned = await p.evaluate(() => {
      point(-2.91, 0.23, 0.626)
      onkeydown({ code: 'ShiftLeft' })
      click()
      onkeyup({ code: 'ShiftLeft' })
      step(0.1)
      return read()
    })
    assert.ok(assigned.prepper.idleWipe, await p.locator('#tips').innerText())
    assert.ok(!assigned.prepper.autoClean)
  }
  if (spoon) {
    const carrying = await p.evaluate(() => {
      onkeydown({ code: 'KeyS' })
      step(.38)
      onkeyup({ code: 'KeyS' })
      point(1.3, 1.02)
      for (let i = 0; i < 100; i++) {
        step(.1)
        const w = read().prepper
        if (w.x > .72 && w.hands[0]?.tool === '瓜勺') return w
      }
    })
    assert.equal(carrying?.task, '送洗瓜勺')
    await p.screenshot({ path: 'staff-scoop.jpg', quality: 94 })
    await p.reload()
    await enter()
  }
  const pose = await p.evaluate(
    ({ floor, idle }) => {
      onkeydown({ code: 'KeyS' })
      step(0.38)
      onkeyup({ code: 'KeyS' })
      point(idle ? 2.6 : floor ? 1.65 : 2.04, floor ? 0.91 : 1.04)
      onmousemove({
        movementX: (idle ? -0.84 : floor ? -1.01 : -0.66) / 0.002,
        movementY: 0,
      })
      for (let i = 0; i < 550; i++) {
        step(0.1)
        const w = read().prepper
        if (
          floor
            ? w.task === '拖地' && w.mopped === 600 && w.progress >= 2
            : w.task === '擦台' && w.progress >= 3
        )
          return w
      }
      return read().prepper
    },
    { floor, idle },
  )
  console.log(pose.task, pose.target, pose.x, pose.z)
  assert.equal(pose.hands[0]?.tool, floor ? '拖把' : '抹布')
  await p.screenshot({
    path: idle
      ? 'idle-wipe.jpg'
      : floor
        ? 'closing-mop.jpg'
        : 'closing-wipe.jpg',
    quality: 94,
  })
  await p.reload()
  await enter()
  const end = await p.evaluate(() => {
    step(55)
    return read()
  })
  console.log(end.prepper.task, end.prepper.target, end.prepper.wipes, errors)
  assert.equal(end.prepper.wipes, floor ? 17 : 15)
  if (idle) {
    assert.ok(end.book.accepting && end.prepper.idleWipe)
    assert.equal(end.ledger.handRinses, 1)
    assert.equal(end.prepper.dirty[0], false)
  }
  assert.equal(end.clean.cloth, 0)
  if (spoon) {
    assert.equal(end.clean.scoop, undefined)
    assert.equal(end.clean.scoopUse, 1)
  }
  assert.equal(end.prepper.hands[0], null)
  if (floor) {
    assert.equal(end.prepper.mopped, 1575)
    assert.equal(end.clean.floorTea, 0)
    assert.deepEqual(end.prepper.dirty, [false, false])
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

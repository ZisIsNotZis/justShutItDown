import { examples, warmStudent } from '../../tools/pearl-lesson-fixture.mjs'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  for (const tray of [true, false]) {
    const start = examples()
    if (tray) {
      start.kitchen.pot.left = 1
      start.kitchen.tray = { ...start.kitchen.pot }
    }
    const { p, enter, errors } = await openShop(browser)
    await p.evaluate((s) => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
      localStorage.coach = 'off'
    }, start)
    await p.reload()
    await enter()
    const result = await p.evaluate(() => {
      function turn() {
        onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
        step(0.05)
      }
      point(1.62, 1.15, 3.08 - 2.91)
      turn()
      click(2)
      turn()
      point(0.86, 1.88, -0.03)
      turn()
      click(2)
      step(0.05)
      return read()
    })
    console.log(
      result.staff.task,
      result.hands[1],
      result.pearlLessons,
      await p.locator('#tips').textContent(),
    )
    if (!tray) await p.screenshot({ path: 'pearl-lesson.jpg', quality: 94 })
    assert.equal(result.pearlLessons[1].cup, 4)
    for (const duty of [false, true]) {
      const worker = await p.evaluate(() => {
        onkeydown({ code: 'ShiftLeft' })
        click(0)
        onkeyup({ code: 'ShiftLeft' })
        step(0.05)
        return read().staff
      })
      assert.equal(worker.portionDuty, duty)
      assert.ok(worker.dairy)
    }
    const pose = await p.evaluate((tray) => {
      onkeydown({ code: tray ? 'KeyD' : 'KeyA' })
      step(tray ? 0.31 : 0.68)
      onkeyup({ code: tray ? 'KeyD' : 'KeyA' })
      onkeydown({ code: 'KeyW' })
      step(0.34)
      onkeyup({ code: 'KeyW' })
      onmousemove({
        movementX: (tray ? -1.32 : 1.31) / 0.002,
        movementY: (tray ? 0.19 : 0.38) / 0.002,
      })
      for (let i = 0; i < 180; i++) {
        step(0.05)
        const w = read().staff
        if (w.task === '舀珍珠' && w.progress >= 5) return w
      }
      return read().staff
    }, tray)
    console.log(pose.task, pose.x, pose.z, pose.progress)
    await p.screenshot({
      path: tray ? 'pearl-shelf.jpg' : 'pearl-apprentice.jpg',
      quality: 95,
    })
    assert.equal(pose.task, '舀珍珠')
    assert.ok(pose.back && pose.progress >= 5)
    const end = await p.evaluate((tray) => {
      if (tray) {
        onkeydown({ code: 'KeyS' })
        step(0.87)
        onkeyup({ code: 'KeyS' })
      }
      step(15)
      return read()
    }, tray)
    console.log(end.staff.task, end.staff.served, end.ledger.staffTrayPearls)
    assert.equal(end.staff.served, 1)
    assert.equal(end.ledger.staffPearls, 1)
    assert.equal(pose.target, tray ? '珍珠盒' : '珍珠锅')
    assert.equal(end.kitchen.pot.left, tray ? 0 : 4)
    if (tray) assert.equal(end.kitchen.tray.left, 0)
    assert.equal(end.hands[1].pearls, 1)
    assert.deepEqual(errors, [])
    await p.close()
  }
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, warmStudent())
  await p.reload()
  await enter()
  const first = await p.evaluate(() => {
    point(0.36, 0.94)
    click()
    point(-1.78, 1.1)
    for (let i = 0; i < 150 && !read().ledger.staffPearls; i++) step(0.1)
    return read()
  })
  assert.equal(first.staff.hands[1]?.pearls, 1)
  assert.ok(first.staff.warmPrep)
  await p.reload()
  await enter()
  const heated = await p.evaluate(() => {
    for (let i = 0; i < 150 && !read().slots[2]; i++) step(0.1)
    point(0.36, 1.03)
    step(0.2)
    return read()
  })
  assert.equal(heated.slots[2]?.pearls, 2)
  assert.ok(!heated.slots[2].lid && heated.slots[2].coolAt > heated.time)
  await p.screenshot({ path: 'warm-student.jpg', quality: 94 })
  const final = await p.evaluate(() => {
    point(-1.78, 1.1)
    step(20)
    return read()
  })
  assert.equal(final.staff.served, 1)
  assert.equal(final.ledger.staffPearls, 2)
  assert.equal(final.ledger.staffWarmLoads, 1)
  assert.equal(final.ledger.flows.售茶, 700)
  assert.equal(final.kitchen.pot.left, first.kitchen.pot.left - 1)
  assert.deepEqual(errors, [])
  console.log('阀右接杯、首勺后刷新、归垫加热、压盖交付 ¥7')
} finally {
  await browser.close()
}

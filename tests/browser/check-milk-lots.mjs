import { handover } from '../../tools/mixed-sugar.mjs'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import { fresh, act, tick } from '../../src/shop.js'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  act(s, '鲜奶', 0)
  act(s, '订奶', 0)
  tick(s, 24)
  act(s, '收奶', 0)
  act(s, '奶架', 0)
  tick(s, 421)
  // Previous saves retained insertion order for otherwise identical cartons.
  s.dairy.shelf.sort((a, b) => Number(!!b.consigned) - Number(!!a.consigned))
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(0.86, 0.69, 3.08 - 2.77)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.1)
  })
  assert.match(await p.locator('#tips').textContent(), /绿盖已付/)
  await p.screenshot({ path: 'milk-lots.jpg', quality: 94 })
  const result = await p.evaluate(() => {
    point(0.86, 1.07, 3.08 - 2.864)
    click()
    step(0.1)
    return read()
  })
  assert.equal(result.money, 14)
  assert.equal(result.ledger.milkLots.paid, 1)
  assert.equal(result.dairy.shelf.length, 2)
  await p.evaluate(() => {
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    point(4.04, 0.75, 0.625)
    click()
    step(0.2)
  })
  const text = await p.locator('#balance').innerText()
  console.log(text.slice(0, 320))
  assert.match(text, /已付 1 盒/)
  assert.match(text, /寄售 1 盒/)
  assert.match(text, /开封到期换盒\s*780 ml/)
  assert.match(text, /鲜奶开盒 \/ 随杯交出\s*1560 \/ 0 ml/)
  assert.match(text, /收班开封余奶\s*780 ml/)
  assert.match(text, /2 盒大奶/)
  await p
    .locator('#balance')
    .getByText('收班开封余奶', { exact: false })
    .evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await p.screenshot({ path: 'milk-loss.jpg', quality: 94 })
  await p.keyboard.press('t')
  await p.evaluate(() => step(0.05))
  assert.match(
    await p.locator('#balance').innerText(),
    /七日对账[\s\S]*鲜奶开盒[\s\S]*已付 1 盒/,
  )
  assert.match(await p.locator('#balance').innerText(), /开封后报废\s*1560 ml/)
  assert.match(await p.locator('#balance').innerText(), /收班开封余奶\s*780 ml/)
  const short = fresh()
  act(short, '订奶', 0)
  tick(short, 24)
  act(short, '收奶', 0)
  tick(short, 87)
  short.dairy.shelf = []
  act(short, '奶架', 0)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
  }, short)
  await p.reload()
  await enter()
  const opened = await p.evaluate(() => {
    point(0.86, 1.07, 3.08 - 2.864)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.03)
    click()
    // Facing the rear bench reverses A/D.
    onkeydown({ code: 'KeyD' })
    step(0.23 / 2.25)
    onkeyup({ code: 'KeyD' })
    const previous = Math.atan2(1.57 - 1.07, 2.864 - 1.54)
    onmousemove({
      movementY: (Math.atan2(1.57 - 1.28, 2.858 - 1.54) - previous) / 0.002,
      movementX: 0,
    })
    step(0.1)
    return read()
  })
  assert.equal(opened.kitchen.milk, 780)
  assert.ok(Math.abs(opened.kitchen.milkUntil - opened.time - 13.78) < 0.05)
  console.log(await p.locator('#tips').textContent())
  await p.screenshot({ path: 'milk-short.jpg', quality: 94 })
  const drained = await p.evaluate(() => {
    click()
    return read()
  })
  assert.equal(drained.kitchen.milk, 0)
  assert.equal(drained.ledger.wasteMilk, 780)
  assert.equal(drained.ledger.milkLots.drainedMl, 780)
  const rider = handover()
  rider.staff = null
  act(rider, '接单开关', 0)
  rider.book.queue.shift()
  rider.book.queue[0].riderAt = rider.time + 57
  rider.kitchen.milkUntil = rider.time + 60
  act(rider, 8, 0)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'continuous'
  }, rider)
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(0.63, 1.28, 3.08 - 2.858)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.05)
  })
  const hint = await p.locator('#coach').innerText()
  console.log(hint)
  assert.match(hint, /右键可撤余奶.*骑手/)
  assert.match(await p.locator('#tips').innerText(), /现单都用不上/)
  await p.screenshot({ path: 'milk-pickup.jpg', quality: 94 })
  const changed = await p.evaluate(() => {
    click(2)
    return read()
  })
  assert.equal(changed.ledger.wasteMilk, 780)
  assert.match(await p.locator('#coach').innerText(), /开一盒鲜奶/)
  // Same printed date, different exposure. Clip with the free hand before
  // opening, then reload to make sure the physical clip survived.
  const lots = handover(true, false)
  lots.staff = null
  act(lots, '接单开关', 0)
  lots.book.queue.shift()
  lots.book.queue[0].riderAt = lots.time + 27
  lots.dairy.shelf = [{ through: 3, exposed: 88 }, { through: 3 }]
  act(lots, 8, 0)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'continuous'
  }, lots)
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(0.86, 0.47, 3.08 - 2.655)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.05)
  })
  const choose = await p.locator('#coach').innerText()
  console.log(choose)
  assert.match(choose, /右键夹第2盒/)
  await p.screenshot({ path: 'milk-choose.jpg', quality: 94 })
  const clipped = await p.evaluate(() => {
    click(2)
    return read()
  })
  assert.ok(clipped.dairy.shelf[1].clip)
  await p.reload()
  await enter()
  const served = await p.evaluate(() => {
    point(0.86, 1.07, 3.08 - 2.864)
    click(2)
    step(0.1)
    click()
    step(0.5)
    return read()
  })
  assert.equal(served.hands[0].milk, 130)
  assert.equal(served.dairy.shelf[0].exposed, 88)
  assert.equal(served.ledger.milkLots.chosen, 1)
  assert.equal(served.ledger.wasteMilk ?? 0, 0)
  const sweep = handover()
  sweep.staff = null
  act(sweep, '接单开关', 0)
  for (const id of ['定量奶壶', '鲜奶', '鲜奶']) act(sweep, id, 0)
  sweep.book.queue[1].riderAt = sweep.hands[0].until - 3
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, sweep)
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(0.76, 1.06, 0.42)
    onkeydown({ code: 'ShiftLeft' })
    onmousedown({ button: 0 })
    step(0.04)
  })
  console.log(await p.locator('#tips').innerText())
  assert.match(await p.locator('#tips').innerText(), /按签会跳过/)
  assert.match(await p.locator('#tips').innerText(), /余 89 秒.*余期 89 秒/)
  const skipped = await p.evaluate(() => {
    point(1.08, 1.06, 0.42)
    onmouseup()
    onkeyup({ code: 'ShiftLeft' })
    return read()
  })
  assert.equal(skipped.hands[0].count, 2)
  assert.ok(!skipped.slots[8].milk && !skipped.slots[9].milk)
  // The right carton left the dock first. Only one shelf slot is free.
  const pair = fresh()
  act(pair, '鲜奶', 0)
  act(pair, '订奶', 0)
  tick(pair, 24)
  act(pair, '收奶', 1)
  tick(pair, 82)
  act(pair, '收奶', 0)
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'on'
  }, pair)
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(0.86, 0.69, 3.08 - 2.77)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.1)
  })
  assert.match(await p.locator('#coach').innerText(), /右键.*入柜/)
  assert.match(await p.locator('#tips').innerText(), /右手这盒.*入柜/)
  await p.screenshot({ path: 'milk-priority.jpg', quality: 94 })
  const stored = await p.evaluate(() => {
    click(2)
    step(0.2)
    return read()
  })
  assert.equal(stored.hands[1], null)
  assert.equal(stored.hands[0].tool, '奶盒')
  assert.ok(stored.dairy.shelf.some((c) => c.exposed > 82))
  assert.match(await p.locator('#coach').innerText(), /左键.*送回收奶柜/)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

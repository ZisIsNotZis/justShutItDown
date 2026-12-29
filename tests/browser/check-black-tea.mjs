import { openShop, reloadShop } from './browser-fixture.mjs'
import { fresh, act, tick } from '../../src/shop.js'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.book.locals = 3
  s.book.off.melon = true
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'continuous'
  }, s)
  await p.reload()
  await enter()
  async function controls() {
    await p.evaluate(() => {
      function turn() {
        onmousemove({ movementY: 0, movementX: Math.PI / 0.002 })
        step(0.05)
      }
      function rear(x, y, z) {
        point(x, y, 3.08 - z)
        turn()
      }
      Object.assign(window, { turn, rear })
    })
  }
  await controls()
  for (const [key, y] of [['hotBlackLemon', 2.6], ['blackLemon', 2.44]]) {
    const off = await p.evaluate((y) => {
      rear(-2.56, y, 2.82)
      click()
      step(0.1)
      return read().book.off
    }, y)
    await p.screenshot({ path: key + '.jpg', quality: 94 })
    assert.equal(off[key], false, key)
    await p.evaluate(() => { click(); turn() })
  }
  const listed = await p.evaluate(() => {
    rear(-2.56, 2.28, 2.82)
    click()
    return read()
  })
  await p.screenshot({ path: 'black-board.jpg', quality: 94 })
  assert.equal(listed.book.off.blackMilk, false)
  const started = await p.evaluate(() => {
    turn()
    point(2.34, 1.68, -0.29)
    click()
    step(27)
    click()
    point(-0.525, 1.678, -0.135)
    click()
    step(2.1)
    rear(-2.055, 1.632, 2.88)
    click()
    turn()
    rear(-2.055, 1.488, 2.833)
    click()
    turn()
    point(-1.78, 1.1)
    click()
    point(-2.7, 1.56, 0.594)
    click()
    return read()
  })
  assert.equal(started.blackPot?.ml, 1000)
  assert.equal(started.hands[0]?.label?.drink, 'blackMilk')
  await p.addInitScript(() => {
    window.redHits = []
    const start = OscillatorNode.prototype.start
    OscillatorNode.prototype.start = function (time) {
      if (this.frequency.value === 465) redHits.push(time)
      return start.call(this, time)
    }
  })
  await p.reload()
  await enter()
  await controls()
  const raised = await p.evaluate(() => {
    rear(-2.055, 1.488, 2.833)
    const s = read()
    step(s.blackPot.ready - s.time + 0.25)
    return read()
  })
  assert.ok(raised.time >= raised.blackPot.ready)
  assert.match(await p.locator('body').innerText(), /红壶 7 秒/)
  await p.screenshot({ path: 'black-lift.jpg', quality: 94 })
  assert.equal(await p.evaluate(() => redHits.length), 1)
  const hits = await p.evaluate(() => {
    step(4)
    return redHits
  })
  assert.equal(hits.length, 3)
  assert.ok(Math.abs(hits[2] - hits[1] - 0.19) < 0.001)
  assert.match(await p.locator('#info').innerText(), /红壶 3 秒/)
  await p.screenshot({ path: 'red-warning.jpg', quality: 94 })
  const base = await p.evaluate(() => {
    click(2)
    turn()
    rear(-1.931, 1.18, 2.81)
    click()
    step(0.35)
    return read()
  })
  assert.ok(base.hands[0].tea > 0 && base.hands[0].tea < 250)
  await p.screenshot({ path: 'black-pour.jpg', quality: 94 })
  const filled = await p.evaluate(() => {
    finishDose(0)
    return read()
  })
  assert.equal(filled.hands[0].tea, 250, JSON.stringify(base.blackPot))
  assert.ok(base.hands[0].black)
  const result = await p.evaluate(() => {
    turn()
    rear(0.86, 1.07, 2.864)
    click(2)
    click()
    finishDose(0)
    turn()
    rear(0.21, 1.07, 2.864)
    click()
    finishDose(0)
    turn()
    point(1.1, 1.1)
    click()
    point(1.72, 1.1)
    click()
    onkeydown({ code: 'KeyQ' })
    step(1.3)
    onkeyup({ code: 'KeyQ' })
    point(2.34, 1.1)
    click()
    return read()
  })
  assert.equal(result.served, 1, JSON.stringify(result.hands))
  assert.equal(result.ledger.flows.售茶, 1000)
  const washed = await p.evaluate(() => {
    rear(-2.179, 1.18, 2.81)
    click()
    step(4.1)
    return read()
  })
  assert.equal(washed.hands[0]?.tool, '湿茶包')
  assert.equal(washed.ledger.blackWaste, 750)
  assert.equal(washed.ledger.flows.红茶滤包, -200)
  // Repeat the same order with 100 ml left from earlier cups.
  const tail = structuredClone(raised)
  delete tail.stance
  act(tail, '泡红茶', 1)
  tail.blackPot.ml = 100
  await reloadShop(p, tail, 'continuous')
  await enter()
  await controls()
  const reserved = await p.evaluate(() => {
    rear(-1.931, 1.18, 2.81)
    onkeydown({ code: 'ShiftLeft' })
    click()
    onkeyup({ code: 'ShiftLeft' })
    step(0.24)
    return read()
  })
  assert.equal(reserved.hands[0].dose?.to, 100, JSON.stringify(reserved.hands))
  assert.equal(reserved.blackPot.ml, 0)
  await p.reload()
  await enter()
  await controls()
  const next = await p.evaluate(() => {
    step(0.6)
    turn()
    rear(-2.179, 1.18, 2.81)
    click(2)
    turn()
    point(-3.97, 0.48, 0.558)
    click(2)
    point(2.94, 1.05)
    click(2)
    step(4.1)
    rear(-2.055, 1.632, 2.88)
    click(2)
    turn()
    rear(-2.055, 1.488, 2.833)
    click(2)
    step(12.2)
    click(2)
    turn()
    rear(-1.931, 1.18, 2.81)
    step(0.1)
    return read()
  })
  assert.ok(next.blackPot.until > tail.blackPot.until, JSON.stringify([next.blackPot,next.hands,next.clean.hands]))
  assert.equal(next.hands[0].tea, 100)
  assert.match(await p.locator('body').innerText(), /还差 150 ml/)
  await p.screenshot({ path: 'red-tail.jpg', quality: 94 })
  const topped = await p.evaluate(() => {
    click()
    finishDose(0)
    return read()
  })
  assert.equal(topped.hands[0].tea, 250)
  assert.equal(topped.hands[0].until, tail.blackPot.until)
  assert.equal(topped.blackPot.ml, 850)
  assert.equal(topped.ledger.redTailMl, 100)
  assert.equal(topped.ledger.blackWaste, 0)
  console.log('续接', topped.hands[0].tea, topped.hands[0].until, topped.blackPot.until)
  // Prepare all three baskets through shop actions, then resume near the deadlines.
  const rush = fresh()
  rush.money = 100
  act(rush, '备茶桶', 0)
  act(rush, '烧水机', 0)
  tick(rush, 6)
  for (const id of ['小茶包', '泡茶', '小茶包', '备茶桶']) act(rush, id, 0)
  tick(rush, 27)
  act(rush, '红茶包', 0)
  act(rush, '泡红茶', 0)
  tick(rush, 13)
  await p.evaluate((state) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(state)
  }, rush)
  await p.reload()
  await enter()
  await controls()
  const alert = await p.evaluate(() => {
    rear(-2.055, 1.488, 2.833)
    return document.querySelector('#info').innerText
  })
  assert.match(alert, /红壶 \d+ 秒 · 主桶 \d+ 秒 · 备桶 \d+ 秒/)
  await p.screenshot({ path: 'tea-rush.jpg', quality: 94 })
  const rescued = await p.evaluate(() => {
    click()
    turn()
    point(0, 1.585, 0.078)
    click()
    point(0.68, 2.075, 0.076)
    click(2)
    const s = read()
    return [s.tea, s.reserve.tea, s.blackPot.ml, s.blackPot.until, s.time]
  })
  console.log(alert, rescued)
  assert.deepEqual(rescued.slice(0, 3), [1000, 1000, 1000])
  assert.ok(rescued[3] > rescued[4])
  const helper = fresh()
  helper.money = 100
  helper.book.off.melon = true
  helper.book.off.blackMilk = false
  helper.book.people = {
    小区保安: {
      back: helper.day,
      reservedFrom: 4,
      drink: 'blackMilk',
      visits: 4,
      streak: 4,
      sugar: 1,
      ice: false,
    },
  }
  for (const id of ['请备料员', '店员备瓜', '烧水机']) act(helper, id, 0)
  tick(helper, 3)
  await p.evaluate((state) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(state)
  }, helper)
  await p.reload()
  await enter()
  await controls()
  const hired = await p.evaluate(() => {
    rear(-2.055, 1.488, 2.833)
    onkeydown({ code: 'ShiftLeft' })
    click()
    onkeyup({ code: 'ShiftLeft' })
    const assigned = read().prepper.redOrder
    turn()
    point(-0.9, 1.35)
    turn()
    onmousemove({ movementX: 0.79 / 0.002, movementY: 0 })
    for (let i = 0; i < 80 && !read().prepper.hands[0]; i++) step(0.05)
    return { assigned, w: read().prepper }
  })
  assert.ok(hired.assigned)
  assert.equal(hired.w.hands[0]?.tool, '红茶包', JSON.stringify(hired.w))
  await p.screenshot({ path: 'red-helper.jpg', quality: 94 })
  await p.reload()
  await enter()
  const completed = await p.evaluate(() => {
    onmousemove({ movementX: -(Math.PI + 0.79) / 0.002, movementY: 0 })
    step(0.05)
    point(0.625, 1.078, 0.052)
    click()
    point(0, 1.585, 0.078)
    click()
    step(8.1)
    point(0, 1.585, 0.078)
    click()
    step(7)
    return read()
  })
  assert.equal(completed.prepper.redBrews, 1)
  assert.equal(completed.prepper.redLifts, 1)
  assert.equal(completed.ledger.flows.红茶滤包, -200)
  assert.equal(completed.redStock.count, 3)
  assert.equal(completed.blackPot.ml, 1000)
  assert.equal(completed.tea, 1000)
  assert.equal(completed.ledger.flows.茶底, -100)
  await controls()
  const twin = await p.evaluate(() => {
    function space() {
      onkeydown({ code: 'Space' })
      onkeyup({ code: 'Space' })
      step(0.02)
    }
    point(2.34, 1.68, -0.29)
    click()
    click()
    point(-1.78, 1.1)
    click()
    click(2)
    point(-2.7, 1.56, 0.594)
    space()
    rear(-1.931, 1.18, 2.81)
    space()
    step(0.32)
    return read()
  })
  assert.equal(twin.blackPot.ml, 500, JSON.stringify(twin.hands))
  assert.equal(twin.hands[0].tea, 0)
  assert.ok(twin.hands[1].tea > 0)
  await p.screenshot({ path: 'red-pair.jpg', quality: 94 })
  await p.reload()
  await enter()
  const both = await p.evaluate(() => {
    step(2)
    return read()
  })
  assert.deepEqual(
    both.hands.map((c) => c.tea),
    [250, 250],
  )
  assert.equal(both.blackPot.ml, 500)
  assert.deepEqual(errors, [])
  console.log(washed.ledger.flows)
} finally {
  await browser.close()
}

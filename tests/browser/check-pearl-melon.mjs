import { shoot } from '../../tools/sim/simulate-photo.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop } from './browser-fixture.mjs'
import { followGuide } from './follow-guide.mjs'
import { menuFaces } from '../../src/counter-controls.js'
import { pearlMorning } from '../../tools/pearl-velvet.mjs'
import { recipe } from '../../src/drinks.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  for (const [key, seed, double = false] of [
    ['pearlSunset', 61],
    ['pearlPink', 33],
    ['pearlPink', 35, true],
    ['pearlSunset', 205, true],
  ]) {
    const shot = (double ? 'double-' : '') + key
    const s = pearlMorning()
    Object.assign(s.book, { seed, locals: 4 })
    await p.evaluate((s) => {
      onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
      localStorage.coach = 'continuous'
    }, s)
    await p.reload()
    await enter()
    const off = await p.evaluate(([x, y, z]) => {
      point(x, y, 3.08 - z)
      onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
      step(0.1)
      click()
      return read().book.off
    }, menuFaces[key])
    await p.screenshot({ path: shot + '-board.jpg', quality: 92 })
    assert.equal(off[key], false, JSON.stringify(off))
    const ticket = await p.evaluate(() => {
      onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
      point(2.34, 1.68, -0.296)
      click()
      step(27)
      click()
      return read().book.queue[0]
    })
    assert.equal(ticket?.drink, key)
    assert.equal(!!ticket.extraPearls, double)
    await p.reload()
    await enter()
    await p.exposeFunction('snap' + shot, () =>
      p.screenshot({ path: shot + '-cup.jpg', quality: 94 }).then(() => true),
    )
    await p.evaluate((key) => {
      window.observeService = async (state) => {
        const cup = state.hands.find((c) => c?.lid && c.pearls)
        if (cup && (cup.topTea || cup.shakes >= 4)) {
          delete window.observeService
          await window['snap' + key]()
        }
      }
    }, shot)
    const trail = await followGuide(
      p,
      false,
      false,
      450,
      undefined,
      undefined,
      1,
    )
    const end = await p.evaluate(() => read())
    console.log(key, end.served, end.book.reviews[0], trail.slice(-6))
    assert.equal(end.served, 1)
    assert.equal(end.ledger.flows.售茶, recipe(ticket).price)
    assert.equal(end.ledger.errors, 0)
  }
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
  }, shoot(true))
  await p.reload()
  await enter()
  const party = await followGuide(
    p,
    false,
    false,
    1100,
    undefined,
    undefined,
    4,
  )
  const done = await p.evaluate(() => read())
  console.log(done.served, done.ledger.flows.售茶, party.slice(-8))
  assert.equal(done.served, 4)
  assert.equal(done.ledger.flows.售茶, 4400)
  assert.equal(done.ledger.errors, 0)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

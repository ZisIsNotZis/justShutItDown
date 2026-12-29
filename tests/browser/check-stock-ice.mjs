import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import { bookedShop } from '../../tools/sim/simulate-slush.mjs'
import { festivalMorning } from '../../tools/sim/simulate-festival.mjs'
import { act } from '../../src/shop.js'

const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const offset = process.argv.includes('--offset')
  const shared = process.argv.includes('--shared')
  const load = shared ? 4 : offset ? 9 : 10
  const slush = shared || process.argv.includes('--slush')
  const s = slush ? bookedShop(shared ? 240 : undefined) : festivalMorning()
  act(s, '请店员', 0)
  if (!slush) for (const id of ['接单开关', '接单开关']) act(s, id, 0)
  s.ice.bin = 2
  if (shared) {
    act(s, '台上制冰', 0)
    for (let i = 0; i < 6; i++) act(s, '制冰加一', 0)
  }
  if (offset) {
    s.ice.reserve = 9
    s.ice.remaining = 30
    s.maker = { on: true, progress: 3, left: 1 }
    s.offsets = { ...s.offsets, 加冰: 8 }
  }
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const moving = await p.evaluate(() => {
    point(1.4, 0.115, 0.622)
    click(2)
    point(2.48, 1.3)
    onmousemove({ movementX: -770, movementY: 0 })
    step(1)
    for (let i = 0; i < 125 && !read().staff.hands[0]; i++) step(0.1)
    step(1.2)
    return read()
  })
  console.log(
    moving.staff.task,
    moving.staff.hands,
    moving.staff.x,
    moving.staff.z,
  )
  assert.equal(moving.staff.forecastIce, true)
  assert.equal(moving.staff.hands[0]?.count, load)
  assert.equal(moving.staff.hands[1], null)
  assert.equal(moving.ice.bin, 2 + (shared ? moving.ledger.madeIce : 0))
  await p.screenshot({
    path: shared
      ? 'shared-ice.jpg'
      : offset
        ? 'offset-bucket.jpg'
        : slush
          ? 'slush-bucket.jpg'
          : 'stock-ice.jpg',
    quality: 94,
  })
  await p.reload()
  await enter()
  const done = await p.evaluate(() => {
    step(6)
    return read()
  })
  assert.equal(done.staff.iceMoved, load)
  if (shared) {
    assert.equal(done.ice.bin, 2 + load + done.ledger.madeIce)
    const end = await p.evaluate(() => {
      step(18)
      return read()
    })
    assert.equal(end.ice.bin, 12)
    assert.equal(end.staff.iceMoved, 4)
    assert.equal(end.maker.on, false)
    assert.equal(end.ledger.flows.前台制冰水电, -6)
  } else assert.equal(done.ice.bin, load + 2)
  if (offset) {
    assert.equal(done.ice.reserve, 0)
    assert.equal(done.maker.progress, 3)
    assert.equal(done.maker.left, 1)
  }
  if (slush) {
    assert.equal(done.printer.roll.length, 4)
    assert.ok(done.printer.roll.every((l) => l.drink === 'slush'))
    assert.equal(done.ice.binAges.length, load)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

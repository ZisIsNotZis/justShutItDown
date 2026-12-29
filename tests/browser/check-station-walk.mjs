import { fresh, act, tick } from '../../src/shop.js'
import { stride } from '../../src/bands.js'
import { room, command } from '../../src/coop.js'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const s = fresh()
s.money = 100
for (const id of ['动线屏', '当班手环']) act(s, id, 0)
const pickups = process.argv.includes('--pickups')
// Standalone smoke test uses a real handoff at two walking distances.
// Explicit JSON inputs still reproduce recorded shifts for the dashboard.
function sample(distance) {
  const shop = room()
  shop.money = 100
  for (const id of [
    '动线屏',
    '当班手环',
    '请店员',
    '阀旁接杯',
    '接单开关',
    '接单开关',
  ])
    act(shop, id, 0)
  tick(shop, 1)
  act(shop, '取杯', 0)
  act(shop, '标签机', 0)
  Object.assign(shop.hands[0], { tea: 300, fruit: true, hits: 4, until: 150 })
  act(shop, 1, 0)
  command(shop, 1, { id: 1, h: 1 })
  stride(shop, 1, distance, 0)
  command(shop, 1, { id: 2, h: 1 })
  tick(shop, 12)
  const record = shop.bands[1].current
  assert.equal(record.pickups.阀右垫.metres, distance)
  return record
}
const files = process.argv.slice(2).filter((f) => f !== '--pickups')
const [reference, current] = files.length
  ? files.map((f) => JSON.parse(readFileSync(f, 'utf8')))
  : [sample(1), sample(0.5)]
assert.ok(reference?.routes && current?.routes)
Object.assign(s.bands[0], { reference, current })
s.day = current.day
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await reloadShop(p, s)
  await enter()
  const state = await p.evaluate((pickups) => {
    point(-2.02, 1.98, 0.18)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.05)
    click(pickups ? 2 : 0)
    point(-2.47, 2.43, 0.18)
    step(1.5)
    return read().bands[0]
  }, pickups)
  assert.equal(state.details, pickups ? 'pickups' : true)
  if (pickups) {
    assert.ok(state.reference.pickups && state.current.pickups)
  }
  assert.deepEqual(state.current.routes, current.routes)
  await p.screenshot({
    path: pickups ? 'handover-band.jpg' : 'station-walk.jpg',
    quality: 94,
  })
  assert.equal(
    await p.evaluate(() => {
      click()
      return read().bands[0].details
    }),
    false,
  )
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

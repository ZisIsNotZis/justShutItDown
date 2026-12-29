import { followGuide } from './follow-guide.mjs'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
import { focusTicket } from '../../src/guide.js'
import { openFourBookings } from '../../tools/sim/simulate-four-bookings.mjs'
try {
  const { s } = openFourBookings('shared')
  const { p, enter, errors } = await openShop(browser)
  await p.addInitScript((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'continuous'
    localStorage.teaQuality = 'low'
  }, s)
  await p.route('**/main.js*', async (route) => {
    const response = await route.fetch()
    await route.fulfill({
      response,
      body: (await response.text()).replace(
        'r.render(scene, cam)',
        'scene.updateMatrixWorld();cam.updateMatrixWorld();if(!window.skipFrame)r.render(scene,cam)',
      ),
    })
  })
  p.on('pageerror', (e) => console.log(e.message))
  await p.reload()
  await enter()
  const nextId = s.book.queue[1].id
  let waiting
  await p.exposeFunction('captureNext', () =>
    p.screenshot({ path: 'four-next.jpg', quality: 91 }).then(() => true),
  )
  await p.exposeFunction('recordWaiting', (state) => {
    waiting = state
  })
  await p.evaluate((nextId) => {
    window.skipFrame = true
    window.reactionTime = 0.19
    let saved = false
    window.observeService = async (state) => {
      if (
        !saved &&
        state.staff.packed === 4 &&
        state.hands.some((c) => c && !c.tool && !c.label)
      ) {
        saved = true
        await window.recordWaiting(state)
      }
      if (state.hands.some((c) => c?.label?.id === nextId)) {
        window.observeService = null
        window.skipFrame = false
        step(0.01)
        await window.captureNext()
        window.skipFrame = true
      }
    }
  }, nextId)
  const trail = await followGuide(p, false, false, 1800, null, null, 16)
  const e = await p.evaluate(() => read())
  assert.deepEqual(errors, [])
  assert.equal(e.served, 16)
  assert.equal(e.staff.packed, 16)
  assert.equal(e.ledger.flows.售茶, 14400)
  assert.equal(e.kitchen.milk, 260)
  assert.equal(e.ledger.meltedCups, undefined)
  assert.equal(waiting.served, 0)
  assert.equal(focusTicket(waiting, true)?.id, nextId)
  assert.equal(focusTicket(waiting, false), undefined)
  Object.values(waiting.bays).find((b) => b?.cups.length).problem = '缺吸管'
  assert.equal(focusTicket(waiting, true), undefined)
  console.log({
    served: e.served,
    seconds: e.time - e.ledger.opened,
    tea: e.tea,
    steps: trail.length,
  })
} finally {
  await browser.close()
}

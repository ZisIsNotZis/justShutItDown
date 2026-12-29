import { followGuide } from './follow-guide.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import { act, fresh, tick } from '../../src/shop.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.book.locals = 2
  for (const id of ['下架melon', '上架lemon', '收柠檬', '接单开关'])
    act(s, id, 0)
  tick(s, 27)
  act(s, '接单开关', 0)
  assert.equal(s.book.queue[0].drink, 'lemon')
  await p.evaluate((state) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(state)
    localStorage.coach = 'off'
  }, s)
  await p.route('**/main.js*', async (route) => {
    const response = await route.fetch()
    await route.fulfill({
      response,
      body: (await response.text()).replace(
        'r.render(scene, cam)',
        'scene.updateMatrixWorld();cam.updateMatrixWorld();window.drawShop=()=>r.render(scene,cam)',
      ),
    })
  })
  await p.reload()
  await enter()
  const hire = await p.evaluate(() => {
    point(-4.01, 0.749, 0.607)
    click()
    point(-3.55, 0.749, 0.607)
    click(2)
    point(-0.42, 1.41, 0.12)
    onmousemove({ movementX: -1.24 / 0.002, movementY: 0 })
    window.drawShop()
    return read().prepper
  })
  console.log('排班', hire)
  assert.ok(hire?.receive)
  for (const phase of ['carry', 'press', 'done']) {
    const state = await p.evaluate((goal) => {
      for (let i = 0; i < 190; i++) {
        step(0.055)
        const s = read(),
          w = s.prepper
        if (
          goal === 'carry'
            ? w.hands[0]?.dayWashed && w.walking && w.x > -3
            : goal === 'press'
              ? s.citrus?.fruit?.n === 3
              : w.lemonLoads
        )
          break
      }
      window.drawShop()
      return read()
    }, phase)
    console.log(phase, state.prepper, state.citrusStock, state.citrus)
    await p.screenshot({ path: 'worker-citrus-' + phase + '.jpg', quality: 94 })
    if (phase === 'carry') {
      assert.equal(state.prepper.hands[0]?.tool, '柠檬筐')
      await p.evaluate(() => {
        onmousemove({ movementX: 1.24 / 0.002, movementY: 0 })
        onkeydown({ code: 'KeyS' })
        step(0.29)
        onkeyup({ code: 'KeyS' })
        point(-2.95, 1.72, 0.12)
        onmousemove({ movementX: 0.66 / 0.002, movementY: 0 })
      })
    }
    if (phase === 'press') {
      assert.equal(state.citrus.fruit.n, 3)
      await p.evaluate(() => localStorage.removeItem('coach'))
      await p.reload()
      await enter()
    }
    if (phase === 'done') {
      assert.equal(state.prepper.lemonLoads, 1)
      assert.equal(state.citrusStock.count, 3)
      assert.equal(state.ledger.flows.净柠檬, undefined)
      assert.equal(state.citrus.ready.length, 1)
    }
  }
  // Turn back from the side-on shot. The guide walker strafes parallel to the bench.
  await p.evaluate(() =>
    onmousemove({ movementX: read().stance.yaw / 0.002, movementY: 0 }),
  )
  const trail = await followGuide(p, false, false, 800, s.book.queue[0].id)
  const after = await p.evaluate(() => read())
  console.log('交付', after.served, after.ledger.flows, trail.slice(-5))
  assert.equal(after.served, 1)
  assert.equal(after.ledger.flows.售茶, 800)
  assert.equal(after.citrus.ready.length, 0)
  assert.equal(after.ledger.flows.柠檬片, undefined)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

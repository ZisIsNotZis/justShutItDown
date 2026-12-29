import { writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { fresh, act } from '../../src/shop.js'
import { openShop } from './browser-fixture.mjs'
import { followGuide } from './follow-guide.mjs'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  s.book.locals = 2
  act(s, '下架melon', 0)
  await p.evaluate((state) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(state)
  }, s)
  await p.route('**/main.js*', async (route) => {
    const response = await route.fetch()
    await route.fulfill({
      response,
      body: (await response.text()).replace(
        'r.render(scene, cam)',
        'scene.updateMatrixWorld();cam.updateMatrixWorld();window.drawShop=()=>r.render(scene,cam);if(!window.shot&&s.hands.some(c=>c?.lemon&&c.foamUntil)){window.drawShop();window.shot=r.domElement.toDataURL("image/jpeg",.95)}',
      ),
    })
  })
  await p.reload()
  await enter()
  const off = await p.evaluate(() => {
    point(-0.465, 0.938, 3.08 - 3.09)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.05)
    click()
    window.drawShop()
    return read().book.off.melonLemon
  })
  console.log(off, await p.locator('#tips').innerText())
  await p.screenshot({ path: '/tmp/menu382.jpg' })
  assert.equal(off, false)
  const ticket = await p.evaluate(() => {
    onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
    point(2.34, 1.68, -0.296)
    click()
    step(27)
    click()
    return read().book.queue[0]
  })
  assert.equal(ticket.drink, 'melonLemon')
  await p.reload()
  await enter()
  const trail = await followGuide(p, false, false, 900, undefined, undefined, 1)
  const result = await p.evaluate(() => read())
  console.log(result.served, result.ledger.flows, trail.slice(-5))
  assert.equal(result.ledger.flows.售茶, 1000)
  await writeFile(
    'melon-lemon.jpg',
    Buffer.from((await p.evaluate(() => window.shot)).split(',')[1], 'base64'),
  )
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

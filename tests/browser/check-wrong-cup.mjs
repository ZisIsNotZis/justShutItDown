import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop } from './browser-fixture.mjs'
import { followGuide } from './follow-guide.mjs'
import { fresh, act, tick } from '../../src/shop.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  act(s, '接单开关', 0)
  tick(s, 27)
  act(s, '接单开关', 0)
  for (const h of [0, 1]) {
    act(s, '取杯', h)
    act(s, '标签机', h)
  }
  act(s, 1, 1)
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
        'scene.updateMatrixWorld();cam.updateMatrixWorld();window.drawShop=()=>r.render(scene,cam)',
      ),
    })
  })
  await p.reload()
  await enter()
  await p.evaluate(() => {
    step(0.1)
    window.drawShop()
  })
  assert.match(await p.locator('#coach').innerText(), /右键取出阀下另一单/)
  await p.screenshot({ path: 'wrong-cup.jpg', quality: 94 })
  const late = process.argv.includes('--late')
  if (late) await p.evaluate(() => (window.delayValve = 0.75))
  const trail = await followGuide(p, false, false, 780)
  console.log(trail.slice(0, 5), trail.slice(-4))
  assert.ok(trail.some((l) => l.includes('右键寄放另一单')))
  if (late) {
    const cup = await p.evaluate(() => window.lateCup)
    console.log(
      '晚关阀',
      cup.tea,
      cup.fruit,
      trail.filter((l) => /回收|补印/.test(l)),
    )
    assert.ok(cup.tea > 330 && cup.fruit)
    assert.ok(trail.some((l) => l.includes('已混料，茶超过 330 ml 上限')))
  }
  const end = await p.evaluate(() => read())
  assert.equal(end.served, 2)
  assert.equal(end.ledger.errors, 0)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

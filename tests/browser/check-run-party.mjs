import { followGuide } from './follow-guide.mjs'
import { openShop } from './browser-fixture.mjs'
import { runMorning } from '../../tools/sim/simulate-party.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  if (process.argv.includes('--sample')) {
    await p.route('**/main.js*', async (route) => {
      const response = await route.fetch()
      const js = await response.text()
      assert.ok(js.includes('r.render(scene, cam)'))
      await route.fulfill({
        response,
        body: js.replace(
          'r.render(scene, cam)',
          'if(window.skipFrame){scene.updateMatrixWorld();cam.updateMatrixWorld()}else r.render(scene,cam)',
        ),
      })
    })
  }
  await p.addInitScript((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, runMorning())
  await p.reload()
  await enter()
  await p.evaluate(() => {
    point(2.34, 1.68, -0.29)
    onkeydown({ code: 'Tab', preventDefault() {} })
    step(0.1)
  })
  const plan = await p.locator('#receipt').textContent()
  assert.match(plan, /晨跑集合.*不另加糖/)
  const roll = await p.evaluate(() => {
    onkeyup({ code: 'Tab' })
    click()
    click()
    step(4)
    onkeydown({ code: 'Tab', preventDefault() {} })
    step(0.1)
    return read().printer.roll.map((l) => l.sugar)
  })
  assert.deepEqual(
    roll,
    [0, 1, 2, 0].flatMap((n) => Array(4).fill(n)),
  )
  const text = await p.locator('#receipt').textContent()
  for (const word of ['不另加糖去冰', '半糖正常冰', '全糖去冰', '茉莉纯茶'])
    assert.ok(text.includes(word), text)
  await p.screenshot({ path: 'morning-run.jpg', quality: 94 })
  const note = await p.evaluate(() => {
    onkeyup({ code: 'Tab' })
    point(-1.42, 1.995, 0.14)
    click()
    point(-2.7, 1.814, 0.56)
    step(0.25)
    click()
    step(0.25)
    return read().handbook.note
  })
  assert.match(note, /1\/16.*不另加糖 0 泵.*去冰/)
  await p.screenshot({ path: 'morning-note.jpg', quality: 94 })
  if (process.argv.includes('--serve')) {
    const id = await p.evaluate(() => {
      point(-1.42, 1.995, 0.14)
      click()
      step(0.2)
      return read().book.queue[0].id
    })
    await p.exposeFunction('captureCheck', async () => {
      await p.screenshot({ path: 'morning-check.jpg', quality: 94 })
    })
    await p.evaluate(() => {
      window.skipFrame = true
    })
    await p.keyboard.press('h')
    const trail = await followGuide(p, false, true, 3500, id).catch(
      async (e) => {
        await p.screenshot({ path: 'stuck.jpg' })
        throw e
      },
    )
    const s = await p.evaluate(() => {
      window.skipFrame = false
      step(0.02)
      return read()
    })
    console.log(
      trail.slice(-10),
      s.time,
      s.served,
      s.book.reviews[0],
      s.ledger.groups[id],
    )
    assert.equal(s.served, 16)
    assert.equal(s.ledger.groups[id].bags, 4)
    assert.equal(s.ledger.flows.售茶, 12400)
    assert.equal(s.ledger.errors, 0)
    assert.equal(s.syrup.left, 5)
    assert.equal(s.book.reviews[0].kind, '好评')
    assert.ok(trail.some((t) => t.includes('提袋会重计')))
    await p.screenshot({ path: 'morning-done.jpg', quality: 94 })
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

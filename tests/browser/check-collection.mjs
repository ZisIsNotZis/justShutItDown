import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { act, tick, fresh } from '../../src/shop.js'
import { prepareFive } from '../../src/simulate-prep.js'
import { flyDelay } from '../../src/waste.js'
import { openShop } from './browser-fixture.mjs'

const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const s = fresh()
  prepareFive(s)
  tick(s, s.prep.rindAt + flyDelay - s.time - 5)
  act(s, '请备料员', 0)
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  tick(s, 0.3)
  act(s, '取杯', 0)
  act(s, '取杯', 1)
  Object.assign(s.hands[0], {
    fruit: true,
    hits: 4,
    tea: 300,
    ice: true,
    lid: true,
  })
  act(s, '标签机', 0)
  for (const call of [false, true, 'auto']) {
    await p.evaluate((s) => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
      localStorage.coach = 'off'
    }, s)
    await p.reload()
    await enter()
    await p.evaluate(() => {
      point(-2.12, 1.35)
      onkeydown({ code: 'KeyS' })
      step(0.5)
      onkeyup({ code: 'KeyS' })
      onmousemove({ movementX: -0.49 / 0.002, movementY: 0.13 / 0.002 })
      step(0.02)
    })
    if (call) await p.keyboard.press(call === 'auto' ? 'Shift+g' : 'g')
    const mid = await p.evaluate(() => {
      step(2.5)
      return read()
    })
    assert.equal(mid.hands[0].label.id, 1)
    assert.ok(mid.hands[1])
    if (call) {
      assert.equal(mid.prepper.hands[0]?.tool, '厨余袋')
      await p.screenshot({ path: 'collection.jpg', quality: 94 })
    }
    await p.reload()
    await enter()
    const end = await p.evaluate(() => {
      const { yaw, z } = read().stance
      onmousemove({ movementX: yaw / 0.002, movementY: 0 })
      onkeydown({ code: 'KeyW' })
      const walk = (z - 1.54) / 2.25
      step(walk)
      onkeyup({ code: 'KeyW' })
      step(13 - walk)
      point(2.34, 1.1)
      click()
      return read()
    })
    assert.equal(end.served, 1)
    assert.equal(!!end.prepper.autoClean, call === 'auto')
    assert.equal(!!end.ledger.witness, !call)
    assert.equal(end.prepper.trashBags ?? 0, Number(!!call))
    assert.equal(end.prepper.dirty[0], false)
    assert.equal(end.book.reviews[0].kind, call ? '好评' : '卫生')
    console.log(
      call === 'auto' ? '常清' : call ? '临时喊人' : '未喊人',
      end.book.reviews[0],
    )
  }
  // Same customer and clock. Set both cups down and do the whole trip yourself.
  await p.evaluate((s) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const self = await p.evaluate(() => {
    onkeydown({ code: 'KeyH', preventDefault() {} })
    const trail = []
    const use = (x, y, z, button = 0) => {
      point(x, y, z)
      trail.push(document.querySelector('#coach strong').textContent)
      click(button)
    }
    use(-1.72, 0.94, 0.42, 2)
    use(-2.04, 0.94, 0.42)
    use(-3.29, 0.46, 0.629)
    use(-3.6, 0.23, 0.624)
    point(3.54, 0.79, 3.08 - 2.907)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.32)
    trail.push(document.querySelector('#coach strong').textContent)
    click()
    onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
    step(0.32)
    use(2.94, 1.066, 0.256)
    use(-2.04, 1.06, 0.42)
    point(2.34, 1.1)
    const ready = read()
    step(Math.max(0, 18 + ready.book.queue[0].start - ready.time))
    click()
    return { state: read(), trail }
  })
  assert.equal(self.state.served, 1, JSON.stringify(self.trail))
  assert.equal(self.state.ledger.trash.bags, 1)
  assert.ok(!self.state.prepper.trashBags)
  assert.deepEqual(self.state.clean.hands, [false, false])
  assert.equal(self.state.book.reviews[0].kind, '好评')
  for (const [k, word] of ['清果皮', '扎袋', '绿桶', '洗手'].entries())
    assert.ok(self.trail[k + 2].includes(word), JSON.stringify(self.trail))
  console.log('自行送袋', self.trail, self.state.book.reviews[0])
  const early = fresh()
  prepareFive(early)
  act(early, '请备料员', 0)
  early.bin.tea = 9
  await p.evaluate((state) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(state)
  }, early)
  await p.reload()
  await enter()
  await p.evaluate(() => point(-3.29, 0.46, 0.629))
  assert.match(await p.locator('body').innerText(), /再切一颗得跑两趟/)
  await p.keyboard.down('Tab')
  await p.evaluate(() => step(0.1))
  assert.match(await p.locator('#receipt').innerText(), /再切一颗得跑两趟/)
  await p.keyboard.up('Tab')
  await p.keyboard.press('Shift+g')
  const blocked = await p.evaluate(() => {
    step(8)
    return read()
  })
  assert.equal(blocked.prepper.autoClean, true)
  assert.equal(blocked.ledger.trash, undefined)
  await p.evaluate(() => {
    onkeydown({ code: 'KeyD' })
    step(0.8)
    onkeyup({ code: 'KeyD' })
  })
  const after = await p.evaluate(() => {
    step(20)
    return read()
  })
  assert.deepEqual(after.ledger.trash, { bags: 1, tea: 9, peels: 1 })
  assert.deepEqual(after.prepper.dirty, [false, false])
  console.log('提前合袋', after.ledger.trash)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

import { fileURLToPath } from 'node:url'
import { followGuide } from './follow-guide.mjs'
import { createServer } from 'vite'
import { career } from '../../tools/sim/simulate-career.mjs'
import { openShop } from './browser-fixture.mjs'
import { act } from '../../src/shop.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const full = process.argv.includes('--close')
const trace = process.argv.includes('--trace')
let dev
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  if (full) {
    dev = await createServer({
      root: fileURLToPath(new URL('../..', import.meta.url)),
      server: {
        host: '127.0.0.1',
        port: 0,
        open: false,
        hmr: false,
        watch: null,
      },
    })
    await dev.listen()
    process.env.TEA_TEST_URL =
      'http://127.0.0.1:' + dev.httpServer.address().port
  }
  const { p, enter, errors } = await openShop(browser)
  const { s: early } = career({ shifts: 5, openingSeed: 1 })
  assert.equal(early.day, 6)
  assert.equal(early.book.office.take, 100)
  assert.equal(early.leaves.packets, 0)
  for (const id of ['装备料屏', '请备料员', '店员备瓜', '烧水机'])
    act(early, id, 0)
  if (full) {
    for (const id of ['定量阀', '请店员', '店员装袋', '店员管茶'])
      act(early, id, 0)
    act(early, '店员补冰', 1)
    await p.route('**/main.js*', async (route) => {
      const response = await route.fetch()
      const js = await response.text()
      assert.ok(js.includes('r.render(scene, cam)'))
      await route.fulfill({
        response,
        body: js.replace(
          'r.render(scene, cam)',
          `scene.updateMatrixWorld();cam.updateMatrixWorld()
        window.yaw=cam.rotation.y;
        window.stationAtAim=()=>aim()
        const cue=document.querySelector('#coach strong').textContent
        if(${trace} && cue && s.time>(window.traceAt??0)){
          window.traceAt=s.time+4
          const m=document.querySelector('#marker')
          console.log('trace',s.time.toFixed(2),cam.position.x.toFixed(2),cam.position.z.toFixed(2),aim(),cue,m.style.left,m.style.top,s.staff?.task,s.prepper?.task)
        }
        window.drawShop=()=>r.render(scene,cam)
        if(s.served!==(window.sales??0)){
          window.sales=s.served
          console.log('paid',s.served,s.time,s.money)
        }`,
        ),
      })
    })
    p.on('console', (m) => {
      if (/^(paid|trace)/.test(m.text())) console.log(m.text())
    })
  }
  await p.evaluate((s) => {
    localStorage.coach = 'off'
    localStorage.teaQuality = 'low'
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
  }, early)
  await p.reload()
  await enter()
  const pending = await p.evaluate(() => {
    point(-0.99, 0.305, 0.625)
    click(2)
    onkeydown({ code: 'ShiftLeft' })
    click()
    onkeyup({ code: 'ShiftLeft' })
    point(-1.57, 1.39, 0.2)
    onmousemove({ movementX: 0.93 / 0.002, movementY: 0 })
    step(10)
    return read()
  })
  console.log(pending.prepper, pending.brew)
  assert.equal(pending.prepper.teaShelved, 15)
  assert.equal(pending.prepper.firstLitres, 3)
  assert.ok(pending.brew > 0)
  if (full) await p.evaluate(() => drawShop())
  if (!full) await p.screenshot({ path: 'opening-tea.jpg', quality: 94 })
  await p.reload()
  await enter()
  const ready = await p.evaluate(() => {
    step(12)
    return read()
  })
  assert.equal(ready.tea, 3000)
  assert.equal(ready.phase, 'prep')
  assert.equal(ready.ledger.flows.茶底, -300)
  if (full) {
    try {
      // Resume at the saved camera angle, then face the counter so
      // scripted A/D steps stay parallel to the aisle.
      await p.evaluate(() => {
        onmousemove({ movementX: window.yaw / 0.002, movementY: 0 })
        step(0.05)
      })
      const delegate = !process.argv.includes('--owner')
      const assigned = await p.evaluate((delegate) => {
        point(-0.99, 0.305, 0.625)
        if (delegate) {
          onkeydown({ code: 'ShiftLeft' })
          click()
          onkeyup({ code: 'ShiftLeft' })
        } else step(0.01)
        return !!read().prepper.handBrew
      }, delegate)
      assert.equal(assigned, delegate)
      await p.keyboard.press('h')
      await followGuide(p, false, false, 27000)
      const end = await p.evaluate(() => read())
      console.log(
        'end',
        end.time,
        end.served,
        end.ledger.groups,
        end.ledger.flows,
      )
      assert.equal(end.served, 100)
      assert.equal(end.ledger.errors, 0)
      assert.equal(end.ledger.missed, 0)
      const [group] = Object.values(end.ledger.groups)
      assert.equal(group.bags, 25)
      assert.equal(group.paid, 100)
      assert.equal(end.ledger.flows.售茶, 70000)
      await p.keyboard.press('c')
      await followGuide(p, true, false, 4000)
      const report = await p.evaluate(() => read().history[0])
      console.log('close', report.day, report.net, report.prepper, report.flows)
      assert.equal(report.cups, 100)
      assert.equal(report.won, true)
      assert.equal(report.net, 49495)
      assert.equal(report.flows.赌约奖金, 5000)
      assert.equal(report.prepper.firstLitres, 3)
      assert.equal(report.prepper.refillBatches ?? 0, delegate ? 9 : 0)
      assert.equal(report.prepper.refillLitres ?? 0, delegate ? 27 : 0)
      assert.equal(report.prepper.teaWaste, 10)
      assert.equal(report.flows.茶底, -3000)
      if (delegate) {
        await p.evaluate(() => drawShop())
        await p.screenshot({ path: 'tea-shift.jpg', quality: 94 })
      }
      await p.keyboard.press('Enter')
      await p.evaluate(() => {
        step(0.1)
        read()
      })
      await p.reload()
      await enter()
      const next = await p.evaluate(() => read())
      assert.equal(next.day, 7)
      assert.equal(next.history[0].net, report.net)
      assert.equal(!!next.history[0].roster.prepper.handBrew, delegate)
    } catch (error) {
      console.log(
        await p.evaluate(() => {
          const s = read()
          drawShop()
          return [
            s.phase,
            s.time,
            s.served,
            s.hands,
            s.staff?.task,
            s.prepper?.task,
            s.book.queue.map((o) => [o.id, o.left]),
            document.querySelector('#coach').innerText,
          ]
        }),
      )
      await p.screenshot({ path: 'opening-block.jpg' })
      throw error
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await dev?.close()
  await browser.close()
}

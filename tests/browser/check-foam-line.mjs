import { earnClass } from '../../tools/sim/simulate-foam.mjs'
import { followGuide } from './follow-guide.mjs'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const s = earnClass(false, true, true)
  const order = s.book.queue[0]
  const late = process.argv.includes('--late')
  const pause = process.argv.includes('--pause')
  if (late) order.pickupAt += 50
  const { p, enter, errors } = await openShop(browser)
  await p.route('**/main.js*', async (route) => {
    const response = await route.fetch()
    const body = (await response.text()).replace(
      'r.render(scene, cam)',
      `
 scene.updateMatrixWorld();cam.updateMatrixWorld()
 if(!window.staged && s.slots.filter(c=>c?.label?.drink==='foam'&&!c.ice&&c.sugar).length===3){
 window.staged=s.time
 }
 if(!window.shot && window.staged && s.time>window.staged+0.4){r.render(scene,cam);window.shot=r.domElement.toDataURL("image/jpeg",0.92)
 }
 `,
    )
    await route.fulfill({ response, body })
  })
  await p.addInitScript((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  await p.keyboard.press('h')
  if (pause)
    await p.evaluate(() => {
      const advanceTime = window.step
      window.step = (dt) => {
        advanceTime(dt)
        if (!window.pausedOnce && read().bays.甲位?.cups.length === 1) {
          window.pausedOnce = true
          advanceTime(32)
        }
      }
    })
  const trail = await followGuide(p, false, true, 850, order.id)
  const result = await p.evaluate(() => ({
    staged: window.staged,
    time: read().time,
    served: read().served,
    errors: read().ledger.errors,
  }))
  const shakes = trail.filter(
    (line) => line.startsWith('按住 Q 摇出') || line.startsWith('按住 E 摇出'),
  ).length
  console.log({ shakes, ...result })
  assert.ok(result.staged)
  assert.equal(shakes, pause ? 5 : 4)
  assert.equal(await p.evaluate(() => read().ice.bin), 0)
  if (pause) assert.ok(trail.some((line) => line.includes('放回袋子再重摇')))
  else if (!late) {
    const { writeFileSync } = await import('node:fs')
    writeFileSync(
      'foam-line.jpg',
      Buffer.from(
        (await p.evaluate(() => window.shot)).split(',')[1],
        'base64',
      ),
    )
  } else assert.ok(trail.some((line) => line.includes('等冰摇开做')))
  assert.equal(result.served, 4)
  assert.equal(result.errors, 0)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

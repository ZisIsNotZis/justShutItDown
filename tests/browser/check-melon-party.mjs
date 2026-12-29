import { act } from '../../src/shop.js'
import { melonParty } from '../../tools/melon-party.mjs'
import { followGuide } from './follow-guide.mjs'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const s = melonParty()
  const team = process.argv.includes('--team')
  const left = process.argv.includes('--left')
  if (team) {
    act(s, '请店员', 0)
    act(s, '店员装袋', 0)
    if (left) act(s, '接杯区域', 0)
  }
  const order = s.book.queue[0]
  const { p, enter, errors } = await openShop(browser)
  await p.route('**/main.js*', async (route) => {
    const response = await route.fetch()
    const body = (await response.text()).replace(
      'r.render(scene, cam)',
      `
 scene.updateMatrixWorld();cam.updateMatrixWorld()
 if(!window.staged && s.slots.filter(c=>c?.label?.drink==='melonFoam'&&!c.ice&&c.sugar).length===3){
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
  const pause = process.argv.includes('--pause')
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
  const trail = await followGuide(p, false, true, 2200, order.id).catch(
    async (e) => {
      console.log(
        await p.evaluate(() => {
          const s = read()
          return [
            s.staff,
            s.hands,
            s.served,
            s.time,
            s.slots.map((c) => c?.label?.n),
          ]
        }),
      )
      throw e
    },
  )
  const result = await p.evaluate(() => ({
    packed: read().staff?.packed,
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
  if (team) {
    assert.equal(result.packed, 12)
    assert.equal(shakes, left ? 1 : 0)
    if (left) assert.ok(trail.some((line) => line.includes('放回袋子再重摇')))
    assert.ok(
      trail.some((line) =>
        line.includes((left ? '左排' : '右排') + '，阿满接第1杯'),
      ),
    )
  } else assert.equal(shakes, pause ? 5 : 4)
  if (pause) assert.ok(trail.some((line) => line.includes('放回袋子再重摇')))
  assert.equal(await p.evaluate(() => read().ledger.flows.售茶), 8800)
  if (process.argv.includes('--capture')) {
    const { writeFileSync } = await import('node:fs')
    writeFileSync(
      team ? 'melon-team.jpg' : 'melon-party.jpg',
      Buffer.from(
        (await p.evaluate(() => window.shot)).split(',')[1],
        'base64',
      ),
    )
  }
  assert.equal(result.served, 12)
  assert.equal(result.errors, 0)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

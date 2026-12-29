import { followGuide } from './follow-guide.mjs'
import { prepareFive, heatWater } from '../../src/simulate-prep.js'
import { act, tick, fresh } from '../../src/shop.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop, reloadShop } from './browser-fixture.mjs'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 760 } })
  await page.goto(process.env.TEA_TEST_URL || 'http://localhost:5173')
  await page.waitForSelector('canvas')
  await page.screenshot({ path: 'call.jpg' })
  await page.close()
  const { p, errors, enter } = await openShop(browser)
  await p.evaluate(() => step(0.15))
  await p.screenshot({ path: 'guide.jpg' })
  assert.match(await p.locator('#coach').innerText(), /烧水机/)
  assert.match(
    await p.locator('#coach small').innerText(),
    /待烧水 · 待泡茶 · 待切瓜/,
  )
  await p.keyboard.press('h')
  await p.evaluate(() => step(0.1))
  assert.equal(await p.locator('#coach').isVisible(), false)
  await p.keyboard.press('h')
  await p.evaluate(() => step(0.1))
  await p.keyboard.press('t')
  await p.evaluate(() => step(0.3))
  for (const [stage, on] of [
    [1, false],
    [0, false],
    [0, true],
  ]) {
    const result = await p.evaluate(() => {
      click()
      const s = read()
      return [s.cartons.烧水机 || 0, s.boiler.on]
    })
    assert.deepEqual(result, [stage, on])
  }
  await p.evaluate(() => document.exitPointerLock())
  await p.waitForSelector('#resume')
  assert.equal(await p.locator('#call').isVisible(), false)
  await p.reload()
  await p.waitForSelector('#resume')
  await enter()
  await p.evaluate(() => step(0.1))
  assert.match(await p.locator('#coach').innerText(), /后场茶盒/)
  await p.exposeFunction('captureCrate', () =>
    p.screenshot({ path: 'opening-crate.jpg', quality: 94 }).then(() => true),
  )
  await p.exposeFunction('captureWaste', () =>
    p.screenshot({ path: 'closing.jpg' }).then(() => true),
  )
  const follow = (closing) => followGuide(p, closing)
  await p.exposeFunction('captureLine', async (c) => {
    if (c.label.id !== 1) return
    assert.equal(c.hits, 4)
    assert.equal(c.label.drink, 'melon')
    await p.screenshot({ path: 'tea-line.jpg', quality: 94 })
  })
  if (process.argv.includes('--turns'))
    await p.evaluate(() => {
      window.followTurns = { orient: 0, glance: 0 }
    })
  const hold = process.argv.includes('--hold')
  if (hold) await p.evaluate(() => { window.tryLever = true })
  const replay = await follow(false)
  if (hold) {
    for (const cue of ['Shift 收小', '细流 · 茶快到', '现在松开空格'])
      assert.ok(replay.some((line) => line.includes(cue)), cue)
  }
  console.log(replay)
  assert.ok(replay.some((line) => line.includes('400 黄线')))
  assert.ok(replay.some((line) => line.includes('拆盒')))
  assert.ok(replay.some((line) => line.includes('拆箱')))
  const pour = replay.findIndex((line) => line.includes('茶包投入'))
  const crate = replay.findIndex((line) => line.includes('双手点收货'))
  const lift = replay.findIndex((line) => line.includes('点桶提篮，茶就能接了'))
  const open = replay.findIndex((line) => line.includes('绿屏开门'))
  assert.ok(pour >= 0 && pour < crate && crate < lift && lift < open)
  assert.equal(await p.evaluate(() => read().served), 1)
  const second = await p.evaluate(() => read())
  await p.keyboard.press('c')
  await p.evaluate(() => step(0.1))

  const closing = await follow(true)
  assert.ok(closing.some((line) => line.includes('送到后场厨余桶')))
  console.log(closing)
  if (process.argv.includes('--turns')) {
    const turns = await p.evaluate(() => window.followTurns)
    console.log(turns)
    assert.ok(turns.orient && turns.glance)
  }
  const report = await p.evaluate(() => read().history[0])
  assert.equal(report.cups, 1)
  assert.equal(report.wasteIce, 11)
  assert.deepEqual(report.trash, { bags: 1, tea: 1, peels: 1 })
  await p.keyboard.press('Enter')
  await p.evaluate(() => step(0.1))
  assert.equal(await p.evaluate(() => read().day), 2)
  assert.equal(await p.locator('#coach').isVisible(), false)
  await p.exposeFunction('captureBay', () =>
    p.screenshot({ path: 'guide-bay.jpg', quality: 92 }).then(() => true),
  )
  const short = process.argv.includes('--short')
  for (const n of process.argv.includes('--first-only')
    ? []
    : short
      ? [8, 10]
      : [6, 13, 8, 10]) {
    const state = structuredClone(second)
    // The new shop uses random visitors after the tutorial. These four cases
    // select known recipes by index from the unseeded practice route.
    delete state.book.seed
    state.book.locals = n
    act(state, '接单开关', 0)
    tick(state, 26.5)
    if (n === 6) assert.ok(state.book.queue[0].extraPearls)
    else if (n === 13) assert.equal(state.book.queue[0].drink, 'sunset')
    else assert.equal(state.book.queue[0].qty, n === 8 ? 4 : 2)
    await reloadShop(p, state, null)
    await enter()
    if (n === 6)
      await p.exposeFunction('capturePearls', () =>
        p
          .screenshot({ path: 'guide-pearls.jpg', quality: 92 })
          .then(() => true),
      )
    if (await p.locator('#coach').isHidden()) await p.keyboard.press('h')
    await p.evaluate(() => step(0.1))
    assert.ok(await p.locator('#coach').isVisible())
    await p.evaluate(() => step(6.5))
    assert.match(
      await p.locator('#coach').innerText(),
      n === 8 ? /1\/4 茉莉纯茶/ : n === 10 ? /1\/2 茉莉纯茶/ : /跟单/,
    )
    if (short && n === 8) await p.keyboard.press('n')
    const next = await follow(false)
    if (short) {
      const count = state.book.queue[0].qty
      assert.ok(
        next.some((line) => line.includes('按签只取 ' + count + ' 杯')),
        next.join('\n'),
      )
      assert.ok(next.some((line) => line.includes('边排边贴')))
    }
    console.log(next)
    assert.equal(
      await p.evaluate(() => read().served),
      n === 8 ? 5 : n === 10 ? 3 : 2,
    )
  }
  // The screen centre is beyond reach here. Its near edge is clear.
  const ready = fresh()
  heatWater(ready)
  for (const id of ['茶包', '泡茶']) act(ready, id, 0)
  tick(ready, 8)
  act(ready, '泡茶', 0)
  prepareFive(ready)
  await reloadShop(p, ready, 'continuous')
  await enter()
  const edge = await p.evaluate(() => {
    point(1.15, 1.57, 0)
    const line = document.querySelector('#coach strong').textContent
    const before = read().stance
    onkeydown({ code: 'KeyT' })
    onkeyup({ code: 'KeyT' })
    step(0.55)
    const turned = read()
    click()
    return { before, line, after: turned.stance, phase: turned.phase, opened: read().phase }
  })
  assert.match(edge.line, /绿屏开门/)
  assert.doesNotMatch(edge.line, /走近/)
  assert.ok(Math.abs(edge.before.x - 1.15) < 0.02)
  assert.equal(edge.before.x, edge.after.x)
  assert.equal(edge.before.z, edge.after.z)
  assert.equal(edge.phase, 'prep')
  assert.equal(edge.opened, 'service')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

import { followGuide } from './follow-guide.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  p.setDefaultTimeout(6000)
  const pause = async () => {
    await p.evaluate(() => document.exitPointerLock())
    await p.waitForSelector('#practicePanel:visible')
  }
  const press = async (id) => {
    await Promise.all([
      p.waitForEvent('load'),
      p.evaluate((id) => document.querySelector(id).click(), id),
    ])
    await p.waitForSelector('#practicePanel:visible')
  }
  const db = () => p.evaluate(() => ({ ...localStorage }))
  await p.evaluate(() => step(0.5))
  await pause()
  await press('#trial')
  const before = await db()
  assert.equal(await p.evaluate(() => history.state.teaPractice), before.tea1)
  assert.equal(await p.isVisible('#saves'), false)
  await enter()
  await p.evaluate(() => {
    point(-0.525, 1.678, -0.135)
    click()
    click()
    click()
    step(2.1)
  })
  await p.keyboard.down('d')
  await p.evaluate(() => step(1.2))
  await p.keyboard.up('d')
  await p.keyboard.press('v')
  await pause()
  const note = () => p.textContent('#trialNote')
  console.log(await note())
  assert.match(await note(), /新增烧水费 0[.][0-9]+/)
  await p.screenshot({ path: 'practice-pause.jpg', quality: 90 })
  assert.doesNotMatch(await note(), /练了 0 秒/)
  assert.deepEqual(await db(), before)
  await press('#trial')
  assert.match(await note(), /练了 0 秒/)
  assert.doesNotMatch(await note(), /新增烧水费/)
  assert.deepEqual(await db(), before)
  for (const delay of [3, 0]) {
    await enter()
    await p.evaluate((delay) => {
      step(delay)
    }, delay)
    const trail = await followGuide(p, false)
    console.log(trail.slice(-4))
    await p.evaluate(() => {
      step(0.1)
    })
    await pause()
    console.log(await note())
    assert.match(await note(), /交 1 杯/)
    assert.deepEqual(await db(), before)
    const log = await p.textContent('#trialLog')
    console.log(log)
    assert.match(log, /首次交付 1 杯用时 .*开门前 .*开门后/)
    if (delay) await press('#trial')
    else {
      assert.match(log, /上次 · 首次交付/)
      const [now, last] = Array.from(log.matchAll(/用时 ([0-9.]+)/g), (m) =>
        Number(m[1]),
      )
      assert.ok(Math.abs(last - now - 3) < 0.3)
      const [later, earlier] = Array.from(
        log.matchAll(/开门前 ([0-9.]+) 秒，开门后 ([0-9.]+)/g),
        (m) => [Number(m[1]), Number(m[2])],
      )
      assert.ok(Math.abs(earlier[0] - later[0] - 3) < 0.3)
      assert.ok(Math.abs(earlier[1] - later[1]) < 0.3)
      assert.ok(
        await p.evaluate(
          () =>
            document.querySelector('#trialLog').getBoundingClientRect()
              .bottom <=
            document.querySelector('#intro article').getBoundingClientRect()
              .bottom,
        ),
      )
      await p.screenshot({ path: 'practice-first.jpg', quality: 90 })
    }
  }
  await press('#returnShop')
  assert.equal(await p.isVisible('#practiceFlag'), false)
  assert.equal(await p.isVisible('#saves'), true)
  assert.deepEqual(
    JSON.parse((await db()).tea1).stance,
    JSON.parse(before.tea1).stance,
  )
  await enter()
  await p.evaluate(() => step(0.5))
  await pause()
  assert.ok(JSON.parse((await db()).tea1).time > JSON.parse(before.tea1).time)
  await p.evaluate(() => (localStorage.tea1 = 'another tab'))
  await p.evaluate(() => document.querySelector('#trial').click())
  assert.match(await note(), /留在店内/)
  assert.equal((await db()).tea1, 'another tab')
  assert.deepEqual(errors, [])
  console.log('试做隔离、重练、回店续存与多页冲突通过')
} finally {
  await browser.close()
}

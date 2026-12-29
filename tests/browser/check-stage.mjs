import { rush } from '../../tools/sim/simulate-guided-rush.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop } from './browser-fixture.mjs'
import { festivalMorning } from '../../tools/sim/simulate-festival.mjs'
import { startShift } from '../../tools/sim/simulate-sports.mjs'
import { act } from '../../src/shop.js'

const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const melon = process.argv.includes('--melon')
  let s
  if (melon) {
    rush(
      30,
      'single',
      0.3,
      false,
      undefined,
      false,
      undefined,
      false,
      undefined,
      {
        stage: 'right',
        observe: (state, id) => {
          if (!s && id === '五连杯') s = structuredClone(state)
        },
      },
    )
    assert.equal(s.melon, 5)
  } else {
    s = festivalMorning()
    startShift(s)
    s.tea = 3000
    s.teaDate = 345
    for (const id of ['订干珠', '订奶']) act(s, id, 0)
  }
  await p.evaluate((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
    window.onpagehide = null
  }, s)
  async function resume() {
    await p.reload()
    await enter()
    await p.evaluate(() => step(0.03))
    if (await p.locator('#coach').isHidden()) await p.keyboard.press('h')
  }
  async function hint(pattern) {
    await p.evaluate(() => step(0.05))
    assert.ok(await p.locator('#coach').isVisible())
    assert.match(await p.locator('#coach').innerText(), pattern)
  }
  await resume()
  await hint(/拿杯.*右排连贴/)
  for (const next of [
    /五连杯.*改左排/,
    /五连杯.*恢复单杯/,
    /拿杯.*右排连贴/,
    /五连杯.*改左排/,
  ]) {
    await p.keyboard.press('n')
    await hint(next)
  }
  await p.evaluate(() => {
    point(-2.16, 1.44, 0.045)
    click()
    point(-2.7, 1.56, 0.59)
    click(2)
    point(0.76, 0.94, 0.42)
    click()
  })
  await hint(/右键补贴/)
  await p.keyboard.press('n')
  await resume()
  await hint(/右键补贴/)
  await p.evaluate(() => click(2))
  await hint(/2\/(100|30)[\s\S]*右排按住双键/)
  const t = await p.evaluate(() => {
    point(1.08, 0.94, 0.42)
    onmousedown({ button: 0 })
    onmousedown({ button: 2 })
    step(0.02)
    onkeydown({ code: 'KeyD' })
    step(0.43)
    onkeyup({ code: 'KeyD' })
    onmouseup()
    return read()
  })
  assert.deepEqual(
    t.slots.slice(8, 13).map((c) => c?.label?.n),
    [1, 2, 3, 4, 5],
  )
  assert.equal(t.ledger.flows.杯材, -150)
  for (const side of ['right', 'left']) {
    await p.evaluate(
      ({ s, side }) => {
        window.onpagehide = null
        localStorage.tea1 = JSON.stringify(s)
        localStorage.coach = 'off'
        localStorage.stageCups = side
      },
      { s, side },
    )
    await resume()
    await p.evaluate((side) => {
      point(-2.16, 1.44, 0.045)
      click()
      point(-2.7, 1.56, 0.59)
      click(2)
      point(side === 'left' ? -2.04 : 0.76, 0.94, 0.42)
      onmousedown({ button: 0 })
      onmousedown({ button: 2 })
      step(0.04)
    }, side)
    await hint(/点 T 扫下一杯/)
    const start = side === 'left' ? 3 : 8
    if (side === 'right') {
      if (!melon) await p.screenshot({ path: 'row-turn.jpg', quality: 94 })
      const cancelled = await p.evaluate(() => {
        onkeydown({ code: 'KeyT' })
        onkeyup({ code: 'KeyT' })
        onmouseup({ button: 2 })
        step(0.24)
        onmouseup()
        return read()
      })
      assert.equal(cancelled.slots[9], null)
      assert.equal(cancelled.hands[0].count, 4)
      await p.evaluate(() => {
        point(1.08, 0.94, 0.42)
        onmousedown({ button: 0 })
        onmousedown({ button: 2 })
        step(0.03)
      })
    }
    for (let i = side === 'left' ? 1 : 2; i < 5; i++) {
      await hint(/点 T 扫下一杯/)
      await p.keyboard.press('t')
      const state = await p.evaluate(() => {
        step(0.21)
        return read()
      })
      assert.deepEqual(
        state.slots.slice(start, start + 5).map((c) => c?.label?.n ?? 0),
        Array.from({ length: 5 }, (_, k) => (k <= i ? k + 1 : 0)),
      )
    }
    await p.evaluate(() => onmouseup())
    if (melon) {
      await hint(/端五份瓜/)
      await p.evaluate((side) => {
        const pose = read().stance
        onmousemove({
          movementX: pose.yaw / 0.002,
          movementY:
            (pose.pitch + Math.atan2(1.57 - 0.94, 1.54 - 0.42)) / 0.002,
        })
        point(-1.54, 1.44, 0.045)
        click()
        point(side === 'left' ? -2.04 : 0.76, 1.06, 0.42)
        onkeydown({ code: 'ShiftLeft' })
        onmousedown({ button: 0 })
        onkeyup({ code: 'ShiftLeft' })
        step(0.04)
      }, side)
      for (let i = 1; i < 5; i++) {
        await hint(/端盆手别松.*点 T 扫下一杯/)
        await p.keyboard.press('t')
        const row = await p.evaluate((start) => {
          step(0.22)
          return read().slots.slice(start, start + 5)
        }, start)
        assert.deepEqual(
          row.map((c) => !!c.fruit),
          row.map((_, k) => k <= i),
        )
        if (side === 'left' && i === 2)
          await p.screenshot({ path: 'melon-stage.jpg', quality: 94 })
      }
      const end = await p.evaluate(() => {
        onmouseup()
        return read()
      })
      assert.equal(end.hands[0].count, 0)
      assert.deepEqual(
        end.slots.slice(start, start + 5).map((c) => c.until),
        s.fruitDates,
      )
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

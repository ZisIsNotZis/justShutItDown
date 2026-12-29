import { stagedIceRoute } from '../../tools/sim/simulate-twin-route.mjs'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  for (const twin of [true, false]) {
    const { p, enter, errors } = await openShop(browser)
    const { s } = stagedIceRoute('双口')
    if (!twin) s.twinIce.front = true
    await p.evaluate((s) => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
      localStorage.coach = 'off'
    }, s)
    await p.reload()
    await enter()
    await p.evaluate((twin) => {
      onkeydown({ code: 'KeyH', preventDefault() {} })
      let yaw = 0
      function turn(a) {
        onmousemove({ movementX: (a - yaw) / 0.002, movementY: 0 })
        yaw = a
      }
      function aim(x, y, z, where = 2.46) {
        turn(0)
        point(where, y, 1.54 - Math.hypot(x - where, 1.54 - z))
        turn(Math.atan2(x - where, 1.54 - z))
        step(0.25)
      }
      const hint = () => document.querySelector('#coach').innerText
      const check = (ok, msg) => {
        if (!ok)
          throw Error(
            msg +
              ' ' +
              hint() +
              ' ' +
              document.querySelector('#tips').innerText,
          )
      }
      const blender = () => aim(2.85, 1.44, 3.18)
      window.loadPair = (i) => {
        if (i) {
          aim(1.72, 1.06, 0.42)
          click()
        }
        aim(i ? 2.04 : 1.4, 1.06, 0.42)
        click(2)
        if (!twin) {
          check(
            hint().includes('补冰') && !hint().includes('双口'),
            'front guidance',
          )
          aim(1.1, 1.386, 0.272)
          for (const key of [0, 2])
            for (let j = 0; j < 3; j++) {
              click(key)
              step(0.23)
            }
          check(
            read().hands.every((c) => c.ice === 3),
            'front',
          )
          return
        }
        check(hint().includes('空格'), 'pair')
        aim(-2.76, 1.014, 2.892, -2.76)
        onkeydown({ code: 'Space' })
        onkeyup({ code: 'Space' })
        step(0.36)
        check(
          read().hands.every((c) => c.ice === 3),
          'ice',
        )
      }
      window.finishCup = (i) => {
        const button = i % 2 ? 2 : 0
        blender()
        step(Math.max(0, (read().blender.until ?? 0) - read().time + 0.01))
        click(button)
        step(5.5)
        check(read().blender.mix?.slushUntil, 'mix')
        click(button)
        step(1)
        if (!button) check(hint().includes('先封冰沙'), 'handoff')
        aim(1.72, 1.36, -0.125)
        click(button)
        check(read().hands[button / 2]?.lid, 'lid')
        aim(3.47, 1.002, 0.367)
        click(button)
        check(read().bays.甲位?.cups.length === i + 1, 'pack')
        blender()
        click(button)
        check(read().blender.dirty, 'rinse')
        return read().time
      }
    }, twin)
    const times = []
    for (let i = 0; i < 4; i++) {
      if (!(i % 2)) await p.evaluate((i) => loadPair(i), i)
      times.push(await p.evaluate((i) => finishCup(i), i))
      if (!i && twin)
        await p.screenshot({ path: 'twin-relay.jpg', quality: 94 })
    }
    const end = await p.evaluate(() => {
      step(5)
      return read()
    })
    console.log(
      twin ? '双口' : '前台',
      times.map((t) => +(t - s.time).toFixed(2)),
      end.served,
      end.ledger.flows.售茶,
    )
    assert.equal(end.served, 4)
    assert.equal(end.ledger.flows.售茶, 4800)
    assert.equal(end.ledger.twinPress ?? 0, twin ? 2 : 0)
    assert.deepEqual(errors, [])
    await p.close()
  }
} finally {
  await browser.close()
}

import { openShop } from './browser-fixture.mjs'
import { fresh, act, tick } from '../../src/shop.js'
import { prepareFive, heatWater } from '../../src/simulate-prep.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const s = fresh()
  s.money = 170
  s.book.visits = 3
  for (const id of ['定量阀', '动线屏', '当班手环']) act(s, id, 0)
  heatWater(s)
  act(s, '茶包', 0)
  act(s, '泡茶', 0)
  prepareFive(s)
  tick(s, s.brew)
  act(s, '泡茶', 0)
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  tick(s, 1)
  assert.equal(s.book.queue[0].qty, 5)
  const { p, enter, errors } = await openShop(browser)
  await p.addInitScript((s) => {
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
    localStorage.teaQuality = 'low'
  }, s)
  const results = []
  for (const mode of ['感应换杯', '守候', '交错', '换杯先开阀']) {
    await p.reload()
    await enter()
    if (mode === '感应换杯') {
      await p.evaluate(() => {
        point(0.235, 1.316, 0.142)
        click()
        point(0, 1.316, 0.142)
        if (!read().sensor) throw Error('未启用感应')
      })
      await p.screenshot({ path: 'sensor.jpg' })
    }
    const result = await p.evaluate((mode) => {
      let yaw = 0,
        pitch =
          mode === '感应换杯' ? Math.atan2(1.57 - 1.316, 1.54 - 0.142) : 0.43,
        x = 0
      function turn(y, a) {
        onmousemove({
          movementX: (y - yaw) / 0.002,
          movementY: (a - pitch) / 0.002,
        })
        yaw = y
        pitch = a
      }
      function move(to) {
        turn(0, pitch)
        const code = to > x ? 'KeyD' : 'KeyA'
        onkeydown({ code })
        step(Math.abs(to - x) / 2.25)
        onkeyup({ code })
        x = to
      }
      function hit(tx, y = 1.105, z = 0.272, button = 0) {
        const dx = tx - x,
          dz = 1.54 - z
        turn(Math.atan2(dx, dz), Math.atan2(1.57 - y, Math.hypot(dx, dz)))
        step(0.15)
        click(button)
      }
      function prepCup() {
        move(-1.8)
        hit(-1.78)
        hit(-2.7, 1.56, 0.594)
        hit(-2.4)
        hit(-1.1)
        for (let j = 1; j < 4; j++) {
          step(0.24)
          click()
        }
        const c = read().hands[0]
        if (!c?.label || c.hits !== 4) throw Error('prep ' + JSON.stringify(c))
        move(0)
      }
      function start() {
        hit(0, 0.94, 0.27)
        if (mode !== '感应换杯') hit(0, 1.407, 0.314)
        if (!read().open) throw Error('valve ' + JSON.stringify(read().hands))
      }
      function collect() {
        const s = read()
        if (s.open) step((300 - s.slots[1].tea) / 80 + 0.01)
        hit(0, 1.06, 0.27, 2)
        if (!read().hands[1]?.tea) throw Error('collect')
      }
      function finish() {
        move(1.65)
        for (const tx of [1.1, 1.72, 2.34]) hit(tx, 1.105, 0.272, 2)
        if (read().hands[1])
          throw Error('finish ' + JSON.stringify(read().hands))
      }
      const initial = read().bands[0].current
      const before = read().time
      for (let i = 0; i < 5; i++) {
        if (!read().hands[0] && !read().slots[1]) prepCup()
        if (!read().slots[1]) start()
        if (mode !== '守候' && i < 4) prepCup()
        collect()
        if ((mode === '换杯先开阀' || mode === '感应换杯') && i < 4) start()
        finish()
        if (mode === '交错' && i < 4) move(0)
      }
      const s = read()
      return {
        mode,
        time: s.time - before,
        walk: s.bands[0].current.metres - initial.metres,
        free: s.bands[0].current.distances[0] - initial.distances[0],
        served: s.served,
        stops: s.valveStop?.seq,
        spill: s.spill,
      }
    }, mode)
    console.log(result)
    assert.equal(result.served, 5)
    assert.equal(result.stops, 5)
    assert.equal(result.spill, 0)
    results.push(result)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

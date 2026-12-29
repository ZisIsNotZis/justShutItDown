import { followGuide } from './follow-guide.mjs'
import { chromium } from 'playwright'
import { openShop } from './browser-fixture.mjs'
import assert from 'node:assert/strict'
import { openingShop } from '../../src/shop.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const times = []
  const small = process.argv.includes('--small')
  const closing = small || process.argv.includes('--close')
  for (const extra of closing ? [true] : [false, true]) {
    const { p, enter, errors } = await openShop(browser)
    const initial = openingShop(42)
    initial.money = 100
    initial.ledger.opening = initial.money * 100
    initial.book.visits = 3
    await p.evaluate((s) => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
      localStorage.coach = 'off'
    }, initial)
    await p.reload()
    await enter()
    await p.evaluate(
      ({ extra, small }) => {
        const log = []
        const mark = (name) => {
          const s = read()
          log.push([
            name,
            s.time.toFixed(2),
            s.hands.map((c) => c && [c.tool, c.count, c.tea]),
            s.slots
              .slice(3, 8)
              .map(
                (c) =>
                  c && [
                    c.label?.n,
                    c.hits,
                    Math.round(c.tea),
                    +!!c.ice,
                    +!!c.lid,
                  ],
              ),
            document.querySelector('#tips').textContent.slice(0, 58),
          ])
        }
        const tap = (x, y, z, h = 0) => {
          point(x, y, z)
          click(h)
        }
        tap(-0.525, 1.678, -0.135)
        receiveOpening()
        step(1)
        if (small) {
          tap(0.625, 1.078, 0.052)
          click()
        } else tap(0.625, 1.43, 0.052)
        tap(0, 1.58)
        if (small) tap(-0.525, 1.678, -0.135)
        prep()
        step(2)
        tap(0, 1.58)
        tap(2.34, 1.68, -0.29)
        click()
        const valve = () => tap(0.067, 0.695, 0.622)
        const dock = () => tap(0.067, 0.33, 0.68)
        valve()
        click()
        const opened = read().time - 0.01
        mark('开阀')
        const pad = (i, y = 1.06) => point(-2.04 + i * 0.32, y, 0.42)
        const sweep = (from, to, hands, y) => {
          pad(from, y)
          for (const button of hands) onmousedown({ button })
          pad(to, y)
          onmouseup()
        }
        tap(-2.7, 1.56, 0.594)
        tap(-2.16, 1.44, 0.045, 2)
        sweep(0, 4, [0, 2], 0.94)
        mark('杯签')
        const basin = () => tap(-1.54, 1.44, 0.045)
        basin()
        sweep(4, 0, [0])
        basin()
        mark('加瓜')
        point(0.067, 0.695, 0.622)
        step(opened + 6 - read().time)
        click()
        mark('关阀')
        const rod = () => tap(-0.92, 1.44, 0.045)
        rod()
        for (let i = 0; i < 5; i++) {
          pad(i)
          onmousedown({ button: 0 })
          step(0.75)
          onmouseup()
        }
        rod()
        mark('捣瓜')
        dock()
        for (let i = 4; i >= 0; i--) {
          pad(i)
          onkeydown({ code: 'KeyQ' })
          step(1.25)
          onkeyup({ code: 'KeyQ' })
        }
        dock()
        mark('分茶')
        const doser = () => tap(1.1, 1.56, -0.14)
        const bin = () => tap(1.1, 1.386, 0.272)
        doser()
        if (extra) {
          onkeydown({ code: 'ShiftLeft' })
          click()
          onkeyup({ code: 'ShiftLeft' })
        }
        bin()
        tap(1.72, 1.36, -0.125, 2)
        pad(4)
        window.finishFive = () => {
          sweep(4, 0, [0, 2])
          mark('扫冰')
          if (!read().slots[3]?.ice) {
            point(1.1, 1.386, 0.272)
            onkeydown({ code: 'ShiftLeft' })
            click()
            onkeyup({ code: 'ShiftLeft' })
            sweep(0, 0, [0, 2])
          }
          doser()
          mark('扣盖')
          tap(2.39, 0.72, 0.643)
          click(2)
          sweep(0, 3, [0])
          pad(4)
          click(2)
          mark('装袋')
          tap(3.47, 1.002, 0.367)
          tap(4.04, 1.002, 0.367, 2)
          step(6.1)
          const s = read()
          return {
            log,
            served: s.served,
            spill: s.spill,
            ledger: s.ledger,
            time: s.time,
            ice: s.ice,
            hands: s.hands,
          }
        }
      },
      { extra, small },
    )
    if (extra && !closing)
      await p.screenshot({ path: 'five-ice.jpg', quality: 92 })
    const result = await p.evaluate(() => finishFive())
    console.log(
      extra,
      result.time,
      result.log.map(([stage, time]) => [stage, time]),
    )
    if (result.served !== 5) console.log(JSON.stringify(result.log))
    assert.deepEqual(errors, [])
    assert.equal(result.served, 5)
    assert.equal(result.ledger.flows.售茶, 3500)
    assert.equal(result.ledger.groups[1].paid, 5)
    assert.equal(result.spill, 0)
    assert.equal(result.ice.bin, 7)
    assert.equal(result.ledger.wasteIce || 0, 0)
    assert.equal(result.ledger.groups[1].bags, 2)
    assert.deepEqual(result.hands, [null, null])
    const stage = (name) => result.log.find((row) => row[0] === name)
    assert.deepEqual(
      stage('杯签')[3].map((c) => c[0]),
      [1, 2, 3, 4, 5],
    )
    assert.deepEqual(
      stage('分茶')[3].map((c) => c.slice(1, 3)),
      Array(5).fill([4, 300]),
    )
    assert.equal(
      stage('扫冰')[3].filter((c) => c[3] && c[4]).length,
      extra ? 5 : 4,
    )
    if (closing) {
      await p.exposeFunction('captureCheckout', () =>
        p
          .screenshot({
            path: small ? 'five-small-preview.jpg' : 'five-preview.jpg',
            quality: 92,
          })
          .then(() => true),
      )
      await p.keyboard.press('c')
      const trail = await followGuide(p, true, false, 140)
      const end = await p.evaluate(() => read())
      const d = end.history[0]
      console.log(
        trail.at(-1),
        end.phase,
        end.time,
        d.opening,
        d.closing,
        d.flows,
      )
      assert.ok(
        trail
          .at(-1)
          .includes(
            '将弃茶 ' +
              d.closingTea +
              ' ml、热水 ' +
              Math.round(d.drainedWater * 1000) +
              ' ml',
          ),
      )
      assert.equal(d.opening, 10000)
      assert.equal(
        d.closing,
        d.opening + Object.values(d.flows).reduce((n, v) => n + v, 0),
      )
      assert.equal(d.closingTea, small ? 500 : 1500)
      assert.equal(d.wasteIce, 7)
      if (small) {
        assert.ok(d.drainedWater < 3)
        assert.ok(d.net > 1736)
      } else assert.equal(d.drainedWater, 5)
      assert.equal(d.won, true)
      assert.equal(end.phase, 'closed')
      await p.screenshot({
        path: small ? 'five-small-close.jpg' : 'five-close.jpg',
        quality: 92,
      })
      await p.reload()
      await enter()
      await p.keyboard.press('Enter')
      const next = await p.evaluate(() => {
        step(0.1)
        return read()
      })
      console.log(next.day, next.jug, next.doserClip, next.ice)
      assert.equal(next.day, 2)
      assert.equal(next.phase, 'prep')
      assert.equal(next.doserClip, '装好')
      assert.equal(next.ice.bin, 0)
      assert.equal(next.jug.dock.tea, 0)
      assert.equal(next.jug.dock.until, undefined)
      assert.equal(next.ledger.opening, d.closing)
      assert.deepEqual(next.history[0], d)
      assert.equal(next.wins, 1)
      assert.deepEqual(errors, [])
    }
    times.push(result.time)
    await p.close()
  }
  if (!closing) assert.ok(times[1] < times[0])
} finally {
  await browser.close()
}

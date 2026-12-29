import { readFileSync } from 'node:fs'
import { act } from '../../src/shop.js'
import { schedule } from '../../src/pickup.js'
import { bookedShop } from '../../tools/sim/simulate-slush.mjs'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const html = readFileSync(
    new URL('../../dashboard.html', import.meta.url),
    'utf8',
  )
  const measures = JSON.parse(html.match(/id="melt-measures">([^<]+)</)[1])
  const results = []
  const trial = ['oldIce', 'swapIce', 'relay', 'solo'].includes(process.argv[2])
  const routes = trial
    ? [process.argv[2]]
    : ['serial', 'staged', 'early', 'late', 'sweep', 'pivot', 'pivotSweep']
  if (process.argv[2]) assert.ok(routes.includes(process.argv[2]))
  for (const route of routes.filter(
    (r) => !process.argv[2] || r === process.argv[2],
  )) {
    const stage = route !== 'serial'
    const pivot = route.startsWith('pivot')
    const sweep = route === 'sweep' || route === 'pivotSweep'
    const late = trial || route === 'late' || sweep || pivot
    const pause = late || route === 'early' ? 20 : 0
    const shop = bookedShop()
    const parallel = route === 'relay'
    const paired = parallel || route === 'solo'
    if (paired) {
      act(shop, '加装洗缸', 1)
      assert.ok(shop.blender.sprayer)
    }
    if (trial) shop.ice.binAges = Array(12).fill(60)
    await p.evaluate((s) => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
      localStorage.coach = 'off'
    }, shop)
    await p.reload()
    await enter()
    await p.evaluate(
      ({ stage, late, sweep, pivot, trial, route, parallel, paired }) => {
        if (stage) onkeydown({ code: 'KeyH', preventDefault() {} })
        const start = read().time
        const check = (ok, k) => {
          if (!ok)
            throw Error(
              k +
                JSON.stringify([
                  read().hands,
                  document.querySelector('#tips').textContent,
                ]),
            )
        }
        let x = 0,
          distance = 0
        let yaw = 0
        const look = (angle) => {
          onmousemove({ movementX: (angle - yaw) / 0.002, movementY: 0 })
          yaw = angle
        }
        const aim = (...pos) => {
          look(0)
          distance += Math.abs(pos[0] - x)
          x = pos[0]
          point(...pos)
          step(0.15)
        }
        const turn = () => {
          onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
          step(0.32)
        }
        const reach = (where, y, z) => {
          if (!pivot) return aim(where, y, z)
          const anchor = 1.72,
            dx = where - anchor
          distance += Math.abs(x - anchor)
          x = anchor
          point(anchor, y, 1.54 - Math.hypot(dx, 1.54 - z))
          look(Math.atan2(dx, 1.54 - z))
          step(0.15)
        }
        let first = true
        const addIce = (button = 0) => {
          if (trial && first) {
            first = false
            const coach = () => document.querySelector('#coach').innerText
            check(coach().includes('可撤掉'), coach())
            if (route !== 'oldIce') {
              aim(1.1, 1.257, 0.272)
              click(2)
              check(read().ice.wash && coach().includes('提一桶'), coach())
              aim(-2.64, 1.07, 3.08 - 2.915)
              turn()
              click(2)
              turn()
              check(read().hands[1]?.count === 12, 'bucket')
              aim(1.1, 1.386, 0.272)
              click(2)
              check(read().ice.bin === 12, 'refill')
            }
          }
          reach(1.1, 1.386, 0.272)
          for (let i = 0; i < 3; i++) {
            click(button)
            step(0.16)
          }
        }
        const draw = (skipIce = false) => {
          aim(-1.78, 1.1)
          click()
          aim(-2.7, 1.56, 0.594)
          click()
          aim(-2.4, 1.1)
          click()
          aim(0, 0.94)
          click()
          aim(0, 1.41)
          click()
          step(1.865)
          click()
          aim(0, 1.06)
          click()
          aim(0.21, 1.07, 0.216)
          turn()
          click()
          turn()
          if (trial) finishDose(0)
          if (!skipIce) addIce()
          const c = read().hands[0]
          check(
            (skipIce ? !c.ice : c.ice === 3) &&
              c.fruit &&
              c.sugar === 1 &&
              c.label?.drink === 'slush' &&
              Math.abs(c.tea - 150) < 1,
            'draw',
          )
        }
        const pad = (i) => [1.4, 1.72, 2.04][i]
        if (stage)
          for (let i = 0; i < 3; i++) {
            draw(late)
            aim(pad(i), 0.94, 0.42)
            check(
              document.querySelector('#coach').innerText.includes('先备齐'),
              'coach',
            )
            click()
            check(!read().hands[0], 'stage')
          }
        const times = []
        window.make = (i) => {
          if (paired) {
            const h = parallel ? i % 2 : 0
            const button = 2 * h
            if (!i) draw()
            else if (!parallel) {
              aim(pad(i - 1), 1.06, 0.42)
              click()
              addIce()
            }
            aim(2.85, 1.44, -0.1)
            turn()
            click(button)
            const until = read().time + 5.5
            if (parallel && i < 3) {
              step(1)
              const hint = () => document.querySelector('#coach').innerText
              check(hint().includes('趁搅打取下一杯'), hint())
              turn()
              aim(pad(i), 1.06, 0.42)
              click(2 - button)
              check(hint().includes('给下一杯补冰'), hint())
              addIce(2 - button)
              check(read().hands[1 - h]?.ice === 3, 'next base')

              aim(2.85, 1.44, -0.1)
              turn()
            }
            step(Math.max(0, until - read().time))
            check(!!read().blender.mix?.slushUntil, 'mix')
            const advice = () => document.querySelector('#coach').innerText
            if (parallel && i < 3)
              check(
                advice().includes((h ? '右键' : '左键') + '用空杯接回'),
                advice(),
              )
            click(button)
            step(1)
            if (parallel && i < 3)
              check(advice().includes('先封冰沙'), advice())
            window.finishPair = () => {
              turn()
              const pivotAt = (where, y, z) => {
                const anchor = 2.46,
                  dx = where - anchor
                look(0)
                distance += Math.abs(x - anchor)
                x = anchor
                point(anchor, y, 1.54 - Math.hypot(dx, 1.54 - z))
                look(Math.atan2(dx, 1.54 - z))
                step(0.32)
              }
              pivotAt(1.72, 1.36, -0.125)
              click(button)
              check(read().hands[h]?.lid, 'pivot cap')
              pivotAt(3.47, 1.002, 0.367)
              click(button)
              check(read().bays.甲位.cups.length === i + 1, 'pivot bag')
              times.push(read().bays.甲位.placed - start)
              if (parallel && i < 3)
                step(Math.max(0, (read().blender.until ?? 0) - read().time))
              return { times, distance }
            }
            if (parallel && !i) return
            return finishPair()
          }
          if (!i && sweep) {
            draw(true)
            const hook = () => {
              reach(1.1, 1.56, -0.14)
              click(2)
            }
            const fill = () => {
              reach(1.1, 1.386, 0.272)
              click(2)
              check(read().hands[1]?.count === 4, 'fill')
            }
            const tip = (n, expected, next) => {
              reach(pad(n), 1.06, 0.42)
              check(
                !document.querySelector('#tips').textContent.includes('分茶 ·'),
                'mixed tea prompt',
              )
              check(
                document
                  .querySelector('#coach')
                  .innerText.includes('从 ' + (n + 1) + ' 号杯'),
                'resume sweep',
              )
              onmousedown({ button: 2 })
              if (next) {
                reach(pad(n + 1), 1.06, 0.42)
                check(Number(read().slots[11 + n]?.ice) === next, 'next ' + n)
              }
              onmouseup()
              step(0.01)
              check(Number(read().slots[10 + n]?.ice) === expected, 'pad ' + n)
            }
            hook()
            fill()
            onkeydown({ code: 'KeyE', preventDefault() {} })
            onkeyup({ code: 'KeyE' })
            step(0.32)
            check(read().hands[0].ice === 3, 'hand')
            tip(0, 1)
            fill()
            tip(0, 3, 2)
            fill()
            tip(1, 3, 3)
            hook()
            check(!read().hands[1] && !read().ledger.wasteIce, 'hook')
          } else if (!stage || !i) draw()
          else {
            reach(pad(i - 1), 1.06, 0.42)
            click()
            if (late && !sweep) addIce()
            check(read().hands[0]?.ice === 3, 'take')
          }
          aim(2.85, 1.44, -0.1)
          turn()
          click()
          step(5.5)
          check(!!read().blender.mix?.slushUntil, 'mix')
          click()
          step(1)
          click(2)
          turn()
          aim(1.72, 1.36, -0.125)
          click()
          check(read().hands[0]?.lid, 'cap')
          aim(3.47, 1.002, 0.367)
          click()
          const s = read()
          check(s.bays.甲位?.cups.length === i + 1, 'bag')
          times.push(s.bays.甲位.placed - start)
          return { times, distance }
        }
      },
      { stage, late, sweep, pivot, trial, route, parallel, paired },
    )
    if (pause) await p.evaluate((t) => step(t), pause)
    if (route === 'late')
      await p.screenshot({ path: 'slush-base.jpg', quality: 92 })
    let times
    for (let i = 0; i < 4; i++) {
      times = await p.evaluate((i) => make(i), i)
      if (parallel && !i) {
        const tips = await p.locator('#tips').innerText()
        assert.match(tips, /左手 #1 · 4.*还剩/)
        assert.match(tips, /右手 #1 · 1.*三份冰齐/)
        await p.screenshot({ path: 'slush-relay.jpg', quality: 94 })
        times = await p.evaluate(() => finishPair())
      }
    }
    await p.screenshot({
      path: 'melt-' + route + '.jpg',
      quality: 90,
    })
    const bag = await p.evaluate(() => read())
    const job = schedule(bag)[0]
    const end = await p.evaluate(() => {
      step(4)
      return read()
    })

    assert.equal(end.ice.bin, 0)
    assert.equal(
      end.served,
      route === 'early' || route === 'serial' || route === 'oldIce' ? 0 : 4,
    )
    assert.equal(end.ledger.errors, end.served ? 0 : 1)
    results.push({
      route,
      cups: bag.bays.甲位.cups.map((c) => [
        c.label.n,
        +(c.slushUntil - job.at).toFixed(2),
      ]),
      travel: +times.distance.toFixed(2),
      placed: times.times.map((t) => +t.toFixed(2)),

      sold: end.served,
    })
    console.log(JSON.stringify(results.at(-1)))
    if (trial) {
      assert.equal(end.ledger.wasteIce ?? 0, route !== 'oldIce' ? 12 : 0)
      continue
    }
    const expected = measures.find((r) => r.route === route)
    const actual = results.at(-1)
    // The total for bag placement can fall on a half-centisecond.
    // Keep cup margins, travel, order and sales exact.
    assert.deepEqual({ ...actual, placed: expected.placed }, expected)
    assert.equal(actual.placed.length, expected.placed.length)
    actual.placed.forEach((at, i) =>
      assert.ok(
        Math.abs(at - expected.placed[i]) <= 0.01 + 1e-8,
        route + ' bag ' + i + ' at ' + at,
      ),
    )
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

import { openShop } from './browser-fixture.mjs'
import { fresh, act } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const b = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(b)
  const s = fresh()
  s.ice.bin = 0
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  const o = s.book.queue[0]
  Object.assign(o, { qty: 5, left: 5, drink: 'melon', ice: true })
  s.printer.roll = []
  for (const single of [true, false])
    for (const side of ['左', '右'])
      for (const route of ['提桶', '拿盖']) {
        s.slots.fill(null)
        for (let i = 0; i < 5; i++)
          s.slots[(side === '左' ? 3 : 8) + i] = {
            ...cup(),
            tea: 300,
            fruit: true,
            hits: 4,
            until: 150,
            label: { id: o.id, n: i + 1, qty: 5, drink: 'melon', ice: true },
          }
        await p.evaluate((s) => {
          localStorage.tea1 = JSON.stringify(s)
          window.onpagehide = null
        }, s)
        await p.reload()
        await enter()
        const r = await p.evaluate(
          ({ side, route, single }) => {
            let x = 0,
              meters = 0
            const go = (a, y, z) => {
              meters += Math.abs(a - x)
              x = a
              point(a, y, z)
            }
            const hook = () => go(1.1, 1.56, -0.14)
            const bin = () => go(1.1, 1.386, 0.272)
            const lids = () => go(1.72, 1.36, -0.125)
            const bag = () => go(2.39, 0.72, 0.643)
            const pad = (a) => go(a, 1.06, 0.42)
            const turn = () => {
              onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
              step(0.05)
            }
            const scoop = () => {
              onkeydown({ code: 'KeyQ' })
              onkeyup({ code: 'KeyQ' })
              step(0.02)
            }
            const topOff = (f) => {
              if (single) onkeydown({ code: 'ShiftLeft' })
              f()
              if (single) onkeyup({ code: 'ShiftLeft' })
            }
            const xs =
              side === '左'
                ? [-2.04, -1.72, -1.4, -1.08, -0.76]
                : [0.76, 1.08, 1.4, 1.72, 2.04]
            const sweep = (arr, buttons) => {
              pad(arr[0])
              for (const button of buttons) onmousedown({ button })
              step(0.02)
              for (const a of arr.slice(1)) pad(a)
              onmouseup()
            }
            const check = (ok, where) => {
              if (!ok)
                throw Error(
                  where +
                    JSON.stringify([
                      read().hands,
                      read()
                        .slots.filter(Boolean)
                        .map((c) => [c.ice, c.lid]),
                    ]),
                )
            }
            const start = read().time
            hook()
            click()
            go(-2.64, 1.22, -0.05)
            turn()
            click(2)
            turn()
            check(read().hands[1]?.count === 12, '取桶')
            if (route === '提桶') {
              scoop()
              sweep(xs.slice(0, 4), [0])
              topOff(scoop)
              pad(xs[4])
              click()
              bin()
              click(2)
              hook()
              click()
              lids()
              click(2)
            } else {
              bin()
              click(2)
              click()
              lids()
              click(2)
              sweep(xs.slice(0, 4), [0, 2])
              bin()
              topOff(() => click())
              sweep(xs.slice(4), [0, 2])
              hook()
              click()
            }
            check(read().slots.filter((c) => c?.ice).length === 5, '落冰')

            bag()
            click()
            sweep(xs.slice(0, 4), route === '提桶' ? [2, 0] : [0])
            check(read().hands[0]?.cups?.length === 4, '装袋')
            pad(xs[4])
            click(2)
            if (route === '提桶') click(2)
            go(2.34, 1.1)
            click()
            click(2)
            const end = read()
            check(end.served === 5, '交付')
            return {
              meters,
              seconds: end.time - start,
              hands: end.hands,
              waste: end.ledger.wasteIce,
              bin: end.ice.bin,
              reserve: end.ice.reserve,
            }
          },
          { side, route, single },
        )
        assert.deepEqual(r.hands, [null, null])
        assert.equal(r.bin + r.reserve + r.waste, 19)
        assert.equal(r.waste, single ? 0 : 3)
        console.log(single, side, route, JSON.stringify(r))
      }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}

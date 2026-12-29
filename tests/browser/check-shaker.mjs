import { openShop, reloadShop } from './browser-fixture.mjs'
import { fresh, act } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const paired = process.argv.includes('--pair')
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const base = fresh()
  base.money = 100
  await reloadShop(p, base, null)
  await enter()
  const bought = await p.evaluate(() => {
    point(0.69, 0.69, 0.615)
    click()
    return read()
  })
  assert.equal(bought.money, 32)
  for (const far of [false, true])
    for (const machine of [false, true]) {
      const s = structuredClone(machine ? bought : base)
      act(s, '接单开关', 0)
      act(s, '接单开关', 0)
      const o = s.book.queue[0]
      Object.assign(o, {
        drink: 'latte',
        sugar: 1,
        ice: false,
        qty: 4,
        left: 4,
      })
      s.printer.roll = []
      const drinks = Array.from({ length: 4 }, (_, i) => ({
        ...cup(),
        tea: 220,
        milk: 130,
        sugar: 1,
        lid: true,
        until: 150,
        label: {
          id: o.id,
          n: i + 1,
          qty: 4,
          drink: o.drink,
          ice: false,
          sugar: 1,
        },
      }))
      s.hands = drinks.slice(0, 2)
      s.slots[8] = drinks[2]
      s.slots[9] = drinks[3]
      await reloadShop(p, s, null)
      await enter()
      const started = await p.evaluate(
        ({ machine, far, paired }) => {
          window.together = () => {
            onkeydown({ code: 'Space' })
            onkeyup({ code: 'Space' })
            step(0.01)
          }
          point(far ? -1.78 : 1.72, 0.94, 0.42)
          const start = read().time
          window.shake = (walk = false) => {
            onkeydown({ code: 'KeyQ' })
            onkeydown({ code: 'KeyE' })
            if (walk) point(1.72, 0.94, 0.42)
            for (let j = 0; j < 60; j++) {
              if (read().hands.every((c) => c?.shakes >= 4)) break
              step(0.02)
            }
            onkeyup({ code: 'KeyQ' })
            onkeyup({ code: 'KeyE' })
          }
          if (!machine) shake(far)
          else if (far) point(1.72, 0.94, 0.42)
          if (paired) together()
          else {
            click()
            point(2.04, 0.94, 0.42)
            click(2)
          }
          step(0.045)
          return { start, s: read() }
        },
        { machine, far, paired },
      )
      assert.deepEqual(
        started.s.hands,
        [null, null],
        JSON.stringify(started.s.hands),
      )
      if (machine) {
        assert.deepEqual(Object.keys(started.s.shaker.jobs), ['11', '12'])
        if (!paired) await p.screenshot({ path: 'shaker.jpg' })
      }
      if (paired) await p.evaluate(() => point(0.76, 1.06, 0.42))
      if (paired && machine && !far) {
        assert.match(await p.locator('#tips').innerText(), /空格/)
        await p.screenshot({ path: 'paired.jpg', quality: 92 })
      }
      const result = await p.evaluate((paired) => {
        if (paired) {
          together()
          shake()
          point(0.76, 0.94, 0.42)
          together()
        } else {
          point(1.08, 1.06, 0.42)
          click(2)
          point(0.76, 1.06, 0.42)
          click()
          shake()
          point(0.76, 0.94, 0.42)
          click()
          point(1.08, 0.94, 0.42)
          click(2)
        }
        point(2.39, 0.72, 0.643)
        click()
        for (const x of [2.04, 1.72, 1.08, 0.76]) {
          point(x, 1.06, 0.42)
          click()
        }
        point(2.34, 1.1)
        click()
        return read()
      }, paired)
      assert.equal(
        result.served,
        4,
        JSON.stringify([
          result.hands,
          result.slots.slice(8, 13),
          result.book.reviews,
        ]),
      )
      assert.equal(result.ledger.flows.售茶, 3600)
      assert.equal(result.ledger.errors, 0)
      if (machine) assert.equal(result.shaker.finished, 2)
      console.log(
        far ? '左侧出发' : '机旁出发',
        machine ? '机摇两杯、手摇两杯' : '两轮双手摇',
        (result.time - started.start).toFixed(3),
        '秒',
      )
    }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

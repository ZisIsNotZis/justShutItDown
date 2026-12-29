import { department } from '../../tools/meeting-fixture.mjs'
import { open } from '../../tools/sim/simulate-office.mjs'
import { act } from '../../src/shop.js'
import { openShop, reloadShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  for (const mode of [
    'release',
    'gap',
    'low',
    'right',
    'left',
    'outside',
    'capsFirst',
    'middle',
    'start',
    'raw',
    'unsigned',
    'short',
  ]) {
    const s = department()
    act(s, '制冰机', 0)
    act(s, '加冰', 0)
    open(s)
    const slots = mode === 'start' ? [12, 11, 10, 9, 8] : [12, 11, 9, 8, 10]
    for (const i of slots) {
      act(s, '取杯', 0)
      if (!['unsigned', 'gap'].includes(mode) || i !== 9) act(s, '标签机', 0)
      Object.assign(s.hands[0], {
        fruit: true,
        hits: 4,
        tea: 300,
        until: s.time + 130,
      })
      act(s, i, 0)
    }
    if (['low', 'short'].includes(mode)) s.ice.bin = 2
    await reloadShop(p, s)
    await enter()
    if (mode === 'middle') {
      await p.evaluate(() => {
        point(1.4, 1.08, 0.42)
        step(0.25)
      })
      await p.screenshot({ path: 'ice-fold.jpg', quality: 94 })
    }
    const row = await p.evaluate((mode) => {
      const ice = mode === 'start' ? 2 : 0
      point(1.1, 1.56, -0.14)
      click(ice)
      point(1.1, 1.386, 0.272)
      click(ice)
      point(1.72, 1.36, -0.125)
      click(2 - ice)
      const start = mode === 'start' || mode === 'right'
      const outside = mode === 'outside' || mode === 'capsFirst'
      point(start ? 0.76 : outside ? 2.31 : 2.04, 1.06, 0.42)
      if (mode !== 'raw') onkeydown({ code: 'ShiftLeft' })
      const first = mode === 'capsFirst' ? 2 - ice : ice
      const keyHands = ['right', 'release'].includes(mode)
      const hold = button => keyHands
        ? onkeydown({ code: button ? 'Period' : 'Comma' })
        : onmousedown({ button })
      const drop = () => {
        if (!keyHands) return onmouseup()
        onkeyup({ code: 'Comma' })
        onkeyup({ code: 'Period' })
      }
      hold(first)
      onkeyup({ code: 'ShiftLeft' })
      hold(2 - first)
      step(0.02)
      if (['left', 'right', 'release', 'gap', 'low'].includes(mode)) {
        for (let n = 0; n < 4; n++) {
          onkeydown({ code: 'KeyT' })
          if (mode === 'release') drop()
          step(0.22)
          onkeyup({ code: 'KeyT' })
          if (mode === 'release') break
        }
      } else point(start ? 2.04 : 0.76, 1.06, 0.42)
      drop()
      step(0.25)
      return read()
    }, mode)
    const cups = row.slots.slice(8, 13)
    console.log(
      mode,
      cups.map((c) => [c.label?.n, c.ice, c.lid]),
      row.hands,
    )
    if (mode === 'raw') {
      assert.ok(cups[2].ice)
      assert.ok(!cups[0].lid)
      continue
    }
    for (const [i, c] of cups.entries()) {
      const skipped =
        !c.label ||
        (['low', 'short', 'gap'].includes(mode) && i < 2) ||
        (mode === 'release' && i < 4)
      assert.equal(!!c.lid, !skipped)
      assert.equal(!!c.ice, !skipped && c.label.ice)
    }
    if (mode === 'middle') {
      await p.evaluate(() => {
        point(1.1, 1.56, -0.14)
        click()
        point(1.4, 1.08, 0.42)
        step(0.25)
      })
      await p.screenshot({ path: 'ice-pass.jpg', quality: 94 })
      const sale = await p.evaluate(() => {
        point(2.39, 0.72, 0.643)
        click()
        point(2.04, 1.06, 0.42)
        onmousedown({ button: 0 })
        point(1.08, 1.06, 0.42)
        onmouseup()
        point(2.34, 1.1)
        click()
        const caps = read().ledger.groups[4].caps
        point(0.76, 1.06, 0.42)
        click()
        point(3.67, 1.48, -0.495)
        click()
        return { caps, state: read() }
      })
      assert.deepEqual(
        sale.caps.map((l) => l.n),
        [1, 2, 5, 3],
      )
      assert.equal(sale.caps[2].ice, false)
      assert.equal(sale.state.ledger.flows.售茶, 3500)
      assert.equal(sale.state.book.office.qty, 30)
      console.log('先交 1、2、5、3，再交 4，收齐 35 元')
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

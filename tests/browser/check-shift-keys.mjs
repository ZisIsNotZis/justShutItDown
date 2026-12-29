import { career } from '../../tools/sim/simulate-career.mjs'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  await p.evaluate(
    (s) => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
    },
    career({ firstPace: 2 }).s,
  )
  await p.reload()
  await enter()
  async function read(key) {
    if (key) await p.keyboard.press(key)
    const state = await p.evaluate(() => {
      step(0.04)
      const r = document.querySelector('#balance')
      const f = r.querySelector('footer')
      return {
        y: r.scrollTop,
        bottom: r.scrollHeight - r.scrollTop - r.clientHeight,
        gap:
          r.getBoundingClientRect().bottom - f.getBoundingClientRect().bottom,
        width: r.scrollWidth - r.clientWidth,
        hint: f.innerText,
        label: r.innerText.slice(0, 30),
      }
    })
    assert.ok(Math.abs(state.gap) < 2, JSON.stringify(state))
    assert.equal(state.width, 0)
    assert.match(state.hint, /Enter/)
    return state
  }
  for (const [width, height] of [
    [1280, 720],
    [800, 450],
    [390, 640],
  ]) {
    await p.setViewportSize({ width, height })
    const top = await read('Home')
    assert.equal(top.y, 0)
    if (width === 800)
      await p.screenshot({ path: 'shift-keys.jpg', quality: 94 })
    const next = await read('PageDown')
    assert.ok(next.y > 0)
    assert.ok((await read('PageUp')).y < next.y)
    assert.ok(Math.abs((await read('End')).bottom) < 2)
    assert.match((await read('ArrowUp')).label, /连麦记录/)
    assert.equal((await read('ArrowDown')).y, 0)
    assert.match((await read('t')).hint, /日结/)
    await read('t')
    console.log(width, height, top.hint)
  }
  await p.keyboard.press('Enter')
  assert.equal(
    await p.evaluate(() => {
      step(0.1)
      return read().phase
    }),
    'prep',
  )
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

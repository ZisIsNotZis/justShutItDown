import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, errors } = await openShop(browser)
  const initial = await p.evaluate(() => {
    step(0.12)
    point(-0.525, 1.678, -0.135)
    unpackBoiler()
    click()
    // Walk the wrong way, then face the receiving counter.
    point(1.65, 1.57)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.1)
    return document.querySelector('#coach strong').textContent
  })
  console.log(initial)
  assert.match(initial, /按 D 右移.*后场茶盒/)
  await p.screenshot({ path: 'approach.jpg', quality: 92 })
  const result = await p.evaluate(() => {
    const coach = document.querySelector('#coach')
    const keys = []
    for (let i = 0; i < 28; i++) {
      const k = coach.innerText.match(/按 ([AWSD]) /)?.[1]
      if (!k) break
      keys.push(k)
      const code = 'Key' + k
      onkeydown({ code })
      step(0.12)
      onkeyup({ code })
    }
    const before = coach.innerText
    onkeydown({ code: 'KeyT' })
    onkeyup({ code: 'KeyT' })
    step(0.3)
    const aligned = coach.classList.contains('aligned')
    click()
    step(0.15)
    return {
      keys,
      before,
      aligned,
      tool: read().hands[0]?.tool,
      next: coach.innerText,
    }
  })
  console.log(result)
  assert.ok(result.aligned)
  assert.equal(result.tool, '茶盒')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

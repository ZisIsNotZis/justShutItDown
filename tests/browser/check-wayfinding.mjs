import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, errors, enter } = await openShop(browser)
  for (const [width, height] of [
    [1280, 720],
    [960, 720],
    [800, 450],
    [1920, 800],
  ]) {
    await p.setViewportSize({ width, height })
    await p.evaluate(() => step(0.1))
    await p.waitForTimeout(80)
    const first = await p.evaluate(() => {
      step(0.08)
      const marker = document.querySelector('#marker')
      const m = marker.getBoundingClientRect()
      const badge = getComputedStyle(marker, '::after')
      const edge = m.y + parseFloat(badge.top)
      const badgeVisible =
        marker.dataset.badge === 'T' &&
        badge.content !== 'none' &&
        edge >= 0 &&
        edge + parseFloat(badge.height) <= innerHeight
      const covered = ['#coach', '#info', '#tips'].filter((selector) => {
        const c = document.querySelector(selector).getBoundingClientRect()
        const middle = m.left + m.width / 2
        const half = parseFloat(badge.width) / 2 + 2
        return (
          (c.right > m.left &&
            c.left < m.right &&
            c.bottom > m.top &&
            c.top < m.bottom) ||
          (c.right > middle - half &&
            c.left < middle + half &&
            c.bottom > edge - 2 &&
            c.top < edge + parseFloat(badge.height) + 2)
        )
      })
      return {
        width: m.width,
        height: m.height,
        x: m.left,
        y: m.top,
        badgeVisible,
        covered,
      }
    })
    console.log(width, first)
    assert.ok(
      first.width > 40 && first.height >= 28 && first.x >= 0 && first.y >= 0,
    )
    assert.ok(first.badgeVisible)
    assert.deepEqual(first.covered, [])
    if (width === 1280)
      await p.screenshot({ path: 'boiler-focus.jpg', quality: 94 })
  }
  await p.setViewportSize({ width: 1280, height: 720 })
  await p.evaluate(() => point(-0.525, 1.678, -0.135))
  assert.ok(await p.locator('#dot.aligned').count())
  assert.ok(await p.locator('#marker').isHidden())
  await p.evaluate(() => {
    unpackBoiler()
    click()
  })
  await p.evaluate(() => step(0.2))
  assert.ok(await p.locator('#turn.left').isVisible())
  await p.screenshot({ path: 'tea-turn.jpg', quality: 94 })
  await p.keyboard.press('h')
  await p.evaluate(() => step(0.1))
  assert.ok(await p.locator('#turn').isHidden())
  await p.keyboard.press('h')
  await p.evaluate(() => {
    onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
    step(0.1)
  })
  assert.ok(await p.locator('#turn').isHidden())
  assert.ok(await p.locator('#marker').isVisible())
  await p.evaluate(() => {
    onmousemove({ movementX: 0, movementY: -155 })
    step(0.1)
  })
  assert.match(await p.locator('#coach').innerText(), /低头/)
  await p.evaluate(() => {
    onmousemove({ movementX: 0, movementY: 375 })
    step(0.12)
  })
  await p.screenshot({ path: 'tea-dock-focus.jpg', quality: 94 })
  const receipt = await p.evaluate(() => {
    onkeydown({ code: 'KeyD' })
    step(0.995 / 2.25)
    onkeyup({ code: 'KeyD' })
    click()
    step(0.2)
    return read().hands[0]
  })
  assert.equal(receipt?.tool, '茶盒')
  await p.screenshot({ path: 'tea-carton-grip.jpg', quality: 94 })
  // A partly stocked rack has room for six bags. Keep the other nine.
  await p.evaluate(() => {
    const state = read()
    state.leaves.packets = 3
    delete state.stance
    onpagehide = null
    localStorage.tea1 = JSON.stringify(state)
  })
  await p.reload()
  await enter()
  const remaining = await p.evaluate(() => {
    point(0.625, 1.43, 0.052)
    click()
    step(0.12)
    return read().hands[0].litres
  })
  assert.equal(remaining, 9)
  await p.screenshot({ path: 'tea-carton-rest.jpg', quality: 94 })
  const ret = await p.evaluate(() => {
    point(-1.52, 0.712, 3.08 - 2.9)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.07)
    click()
    const n = read().leaves.dockBags
    click(2)
    step(0.1)
    return [n, read().hands[1]?.litres]
  })
  assert.deepEqual(ret, [9, 9])
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

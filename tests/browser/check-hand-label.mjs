import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { openShop } from './browser-fixture.mjs'
import { fresh, act, tick } from '../../src/shop.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  for (const h of [0, 1]) {
    const s = fresh()
    s.book.visits = 3
    act(s, '接单开关', 0)
    act(s, '接单开关', 0)
    tick(s, 17)
    const { p, enter, errors } = await openShop(browser)
    await p.route(/\/main\.js(\?.*)?$/, async (route) => {
      const response = await route.fetch()
      await route.fulfill({
        response,
        body: (await response.text()) + '\nwindow.ticketView={cam,printer}\n',
      })
    })
    await p.evaluate((s) => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
      localStorage.coach = 'continuous'
    }, s)
    await p.reload()
    await enter()
    async function checkStrip(count) {
      for (const [width, height] of [
        [1024, 768],
        [1280, 720],
        [1200, 760],
      ]) {
        await p.setViewportSize({ width, height })
        await p.waitForFunction(
          () =>
            Math.abs(ticketView.cam.aspect - innerWidth / innerHeight) < 0.001,
          null,
          { polling: 50 },
        )
        for (const zoom of [true, false]) {
          const report = await p.evaluate(
            ({ h, zoom }) => {
              const { cam, printer } = ticketView
              if (zoom) onkeydown({ code: 'KeyL' })
              else onkeyup({ code: 'KeyL' })
              step(0.4)
              const box = document
                .querySelector('#tips')
                .getBoundingClientRect()
              const corners = []
              printer.grips[h].traverseVisible((obj) => {
                if (!obj.isMesh) return
                const attr = obj.geometry.attributes.position
                for (let i = 0; i < attr.count; i++) {
                  const v = obj
                    .localToWorld(
                      obj.position.clone().fromBufferAttribute(attr, i),
                    )
                    .project(cam)
                  corners.push([
                    ((1 + v.x) * innerWidth) / 2,
                    ((1 - v.y) * innerHeight) / 2,
                  ])
                }
              })
              const xs = corners.map((v) => v[0]),
                ys = corners.map((v) => v[1])
              const overlaps = ['coach', 'turn', 'marker', 'info'].filter(
                (id) => {
                  const el = document.getElementById(id)
                  const r = el.getBoundingClientRect()
                  return (
                    !el.hidden &&
                    r.right > Math.min(...xs) &&
                    r.left < Math.max(...xs) &&
                    r.bottom > Math.min(...ys) &&
                    r.top < Math.max(...ys)
                  )
                },
              )
              return {
                overlaps,
                coach: document.getElementById('coach').innerText,
                vertices: corners.length,
                margin: Math.min(
                  ...corners.map(([x, y]) =>
                    Math.min(
                      x,
                      innerWidth - x,
                      y,
                      innerHeight - y,
                      h ? x - box.right : box.left - x,
                    ),
                  ),
                ),
                zoom: cam.zoom,
              }
            },
            { h, zoom },
          )
          console.log(h, count, width, zoom, report)
          if (zoom && h && width === 1024 && count === 5)
            await p.screenshot({ path: 'strip-close.jpg', quality: 93 })
          assert.deepEqual(report.overlaps, [])
          assert.match(
            report.coach,
            count === 5 ? (h ? /E 贴到手中杯/ : /Q 贴到手中杯/) : /放回余签/,
          )
          assert.equal(report.vertices, 4 * count)
          assert.equal(report.zoom, zoom ? 1.55 : 1)
          assert.ok(report.margin > 2)
        }
      }
    }
    const prompt = await p.evaluate((h) => {
      point(-2.7, 1.56, 0.594)
      click(2 * h)
      step(0.2)
      const coach = document.querySelector('#coach').innerText
      if (!coach.includes(h ? '左键取空杯' : '右键取空杯')) throw Error(coach)
      point(-1.78, 1.285)
      click(2 - 2 * h)
      step(0.36)
      return document.querySelector('#tips').innerText
    }, h)
    assert.match(prompt, h ? /E 贴到手中杯/ : /Q 贴到手中杯/)
    await checkStrip(5)
    if (!h) await p.screenshot({ path: 'hand-label.jpg', quality: 93 })
    await p.evaluate((h) => {
      const code = h ? 'KeyE' : 'KeyQ'
      onkeydown({ code })
      onkeydown({ code, repeat: true })
      onkeyup({ code })
      step(0.11)
    }, h)
    if (!h) await p.screenshot({ path: 'hand-stick.jpg', quality: 93 })
    const after = await p.evaluate((h) => {
      step(0.4)
      point(-1.1, 1.28)
      return read()
    }, h)
    assert.deepEqual(
      after.hands[h].strip.map((l) => l.n),
      [2, 3, 4, 5],
    )
    assert.equal(after.hands[1 - h].label.n, 1)
    if (!h) await p.screenshot({ path: 'hand-ticket.jpg', quality: 93 })
    await checkStrip(4)
    const result = await p.evaluate((h) => {
      const { cam } = ticketView
      const yaw = cam.rotation.y
      cam.rotation.y += Math.PI
      step(0.2)
      const direction = document.querySelector('#coach').innerText
      const hidden = document.querySelector('#turn').hidden
      cam.rotation.y = yaw
      point(-2.7, 1.56, 0.594)
      click(2 * h)
      step(0.4)
      return {
        direction,
        hidden,
        state: read(),
        reset: !document
          .querySelector('#coach')
          .classList.contains('betweenHands'),
      }
    }, h)
    assert.match(result.direction, /往[左右]转/)
    assert.ok(result.hidden && result.reset)
    assert.equal(result.state.hands[h], null)
    assert.equal(result.state.hands[1 - h].label.n, 1)
    assert.equal(result.state.printer.roll.length, 4)
    assert.deepEqual(errors, [])
    await p.close()
  }
} finally {
  await browser.close()
}

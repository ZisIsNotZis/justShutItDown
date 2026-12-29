import { chromium } from 'playwright'
import { jointMorning } from '../../tools/sim/simulate-200.mjs'
import { act, tick } from '../../src/shop.js'
import { moveStation, printerTravel, printerHome } from '../../src/layout.js'
import { rush } from '../../tools/sim/simulate-party.mjs'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await browser.newPage({ viewport: { width: 1200, height: 760 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const joint = process.argv.includes('--joint')
  const state = joint ? jointMorning() : rush()
  if (joint) {
    moveStation(state, '标签机')
    for (const id of ['接校庆', '接单开关', '接单开关']) act(state, id, 0)
    tick(state, 33)
  }
  const count = joint ? 200 : 148
  assert.equal(state.printer.roll.length, count)
  await p.addInitScript((s) => {
    if (!localStorage.tea1) localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, state)
  await p.route(/\/main\.js(\?.*)?$/, async (route) => {
    const response = await route.fetch()
    await route.fulfill({
      response,
      body:
        (await response.text()) +
        `
  window.inspectShop={r,cam,scene,s,printer,tick}
  `,
    })
  })
  await p.goto('http://localhost:5173')
  await p.waitForFunction(() => window.inspectShop)
  await p.locator('#start').click({ force: true })
  await p.waitForFunction(() => document.pointerLockElement)
  await p.evaluate(() => {
    const { cam, scene } = inspectShop
    cam.position.set(inspectShop.s.printerNear ? 0.5 : -0.93, 1.57, 1.72)
    cam.rotation.x = -1.44
    scene.traverse((m) => {
      if (m.name === '标签纸带') window.rollMesh = m
    })
  })
  await p.waitForFunction(
    (n) => window.rollMesh?.geometry.drawRange.count === n * 6,
    count,
  )
  await p.screenshot({ path: joint ? 'joint-roll.jpg' : 'rush-roll.jpg' })
  const data = await p.evaluate(async (total) => {
    const { r, s, printer } = inspectShop
    const g = rollMesh.geometry,
      pos = g.attributes.position,
      gl = r.getContext()
    const bounds = [0, 1, 2].map((k) => {
      const a = Array.from(pos.array.slice(0, total * 12)).filter(
        (_, i) => i % 3 === k,
      )
      return [Math.min(...a), Math.max(...a)]
    })
    const uv = g.attributes.uv
    for (let i = 0; i < total; i++) {
      const a = i * 4
      const dz = pos.getZ(a + 2) - pos.getZ(a)
      if (dz && (uv.getY(a) - uv.getY(a + 2)) * dz <= 0)
        throw Error('镜像 ' + i)
      if (i && Math.abs(pos.getX(a + 2) - pos.getX(a - 4)) > 0.00001)
        throw Error('断纸 ' + i)
    }
    const version = pos.version
    const samples = []
    const wait = () => new Promise((resolve) => requestAnimationFrame(resolve))
    let prev = await wait()
    for (let i = 0; i < 24; i++) {
      const t = await wait()
      samples.push(t - prev)
      prev = t
    }
    const updates = pos.version - version
    const roll = s.printer.roll
    const { cam } = inspectShop
    const original = cam.position.clone()
    const toe = (total - 17) * 4 + 2
    const startX = pos.getX(toe)
    const step = () => {
      inspectShop.tick(s, 0.01, cam.position)
      printer.update(s, () => {})
    }
    cam.position.x = startX + rollMesh.position.x
    cam.position.z = pos.getZ(toe)
    step()
    cam.position.x += 0.16
    step()
    const drag = pos.getX(toe) - startX
    if (drag < 0.04) throw Error('脚边纸带未移动 ' + drag)
    const saved = JSON.stringify(s.paperCreases)
    if (!saved) throw Error('脚印未落入门店')
    const stable = pos.version
    step()
    if (pos.version !== stable) throw Error('原地重复变形')
    s.printer.roll = roll.slice(1)
    step()
    if (Math.abs(pos.getX(toe - 4) - startX - drag) > 1e-5)
      throw Error('撕签后纸褶跳动')
    for (let i = 4; i < (total - 1) * 4; i += 4) {
      for (const axis of ['getX', 'getY', 'getZ'])
        if (Math.abs(pos[axis](i + 2) - pos[axis](i - 4)) > 1e-5)
          throw Error('踩断纸带 ' + i)
    }
    cam.position.copy(original)
    const costs = []
    for (const count of [0, total, total, 0]) {
      s.printer.roll = roll.slice(0, count)
      printer.showClip(s)
      printer.update(s, () => {})
      const start = performance.now()
      for (let i = 0; i < 500; i++) {
        printer.showClip(s)
        printer.update(s, () => {})
      }
      costs.push([count, (performance.now() - start) / 500])
    }
    s.printer.roll = roll
    samples.sort((a, b) => a - b)
    return {
      bounds, drag, saved,
      updates,
      costs,
      medianMs: samples[12],
      p95Ms: samples[22],
      renderer: gl.getParameter(
        gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL,
      ),
      calls: r.info.render.calls,
    }
  }, count)
  console.log(data)
  assert.deepEqual(errors, [])
  assert.equal(data.updates, 0)
  assert.ok(data.bounds[2][0] > 0.56 && data.bounds[2][1] < 2.55)
  if (joint) {
    const x = await p.evaluate(() => rollMesh.position.x)
    assert.ok(data.bounds[0][1] + x < 4.2)
    assert.equal(x, printerTravel)
    assert.ok(Math.abs(data.bounds[0][0] - (printerHome - 0.112)) < 0.05)
  } else {
    await p.evaluate(() => {
      const { cam } = inspectShop
      cam.position.set(-2.7, 1.57, 1.54)
      cam.rotation.x = 0
    })
    for (const scale of [1, 0.75, 0.75, 1]) {
      if ((await p.evaluate(() => inspectShop.r.getPixelRatio())) !== scale)
        await p.keyboard.press('v')
      const front = await p.evaluate(async () => {
        const samples = []
        const wait = () =>
          new Promise((resolve) => requestAnimationFrame(resolve))
        for (let i = 0; i < 8; i++) await wait()
        let prev = await wait()
        for (let i = 0; i < 36; i++) {
          const t = await wait()
          samples.push(t - prev)
          prev = t
        }
        samples.sort((a, b) => a - b)
        return {
          medianMs: samples[18],
          p95Ms: samples[34],
          width: inspectShop.r.domElement.width,
          calls: inspectShop.r.info.render.calls,
        }
      })
      console.log('正对取签工位', front)
      assert.equal(front.width, 1200 * scale)
      if (scale === 0.75) await p.screenshot({ path: 'rush-clip.jpg' })
    }
    await p.keyboard.press('v')
    await p.evaluate(() => {
      inspectShop.cam.rotation.x = Math.atan2(1.814 - 1.57, 1.54 - 0.56)
    })
    await p.waitForFunction(() =>
      document.querySelector('#tips').textContent.includes('滚轮翻签'),
    )
    await p.mouse.click(600, 380)
    await p.waitForFunction(() => inspectShop.s.hands[0]?.count === 5)
    assert.deepEqual(
      await p.evaluate(() => inspectShop.s.hands[0].strip.map((l) => l.n)),
      [1, 2, 3, 4, 5],
    )
    await p.reload()
    await p.waitForFunction(() => window.inspectShop)
    assert.equal(await p.evaluate(() => inspectShop.r.getPixelRatio()), 0.75)
    assert.equal(await p.evaluate(() => JSON.stringify(inspectShop.s.paperCreases)), data.saved)
    assert.deepEqual(errors, [])
  }
} finally {
  await browser.close()
}

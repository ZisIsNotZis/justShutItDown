import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { rush } from '../../tools/sim/simulate-party.mjs'
import { counterMotion } from '../../tools/counter-motion.mjs'
import { writeFile } from 'node:fs/promises'
import { cup, pads } from '../../src/prep.js'
import { jointMorning } from '../../tools/sim/simulate-200.mjs'
import { act, tick } from '../../src/shop.js'
import { createServer } from 'vite'
import { fileURLToPath } from 'node:url'
const motion = process.argv.includes('--motion')
const loaded = motion || process.argv.includes('--loaded')
const joint = loaded || process.argv.includes('--joint')
const shop = joint ? jointMorning() : rush()
if (joint) {
  for (const id of [
    '接校庆',
    '备茶桶',
    '空桶自补',
    '定量阀',
    '备桶提篮器',
    '请店员',
    '请备料员',
    '接单开关',
    '接单开关',
  ])
    act(shop, id, 0)
  assert.equal(shop.printer.roll.length, 200)
  tick(shop, 33)
  assert.ok(shop.printer.roll.every((l) => l.at <= shop.time))
  if (loaded) {
    act(shop, '整包杯', 0)
    act(shop, '取杯', 0)
    const order = shop.book.queue.find((o) => o.event === '校庆')
    for (let n = 1; n <= 8; n++) {
      const bay = n <= 4 ? '甲位' : '乙位'
      if (n % 4 === 1) {
        act(shop, '打包袋', 0)
        act(shop, bay, 0)
      }
      act(shop, '取杯', 0)
      act(shop, '选签' + order.id + '/' + n, 0)
      assert.equal(shop.hands[0].label?.n, n)
      Object.assign(shop.hands[0], { tea: 380, lid: true, until: 300 })
      act(shop, bay, 0)
      assert.equal(shop.hands[0], null)
    }
    for (let i = 3; i < 13; i++) {
      act(shop, '取杯', 0)
      act(shop, '标签机', 0)
      Object.assign(shop.hands[0], {
        tea: 300,
        fruit: true,
        hits: 2,
        ice: true,
        until: 300,
      })
      act(shop, i, 0)
      assert.equal(shop.hands[0], null)
    }
  }
} else
  shop.slots = shop.slots.map((_, i) =>
    i >= 13
      ? null
      : {
          ...cup(),
          tea: 300,
          fruit: true,
          hits: i % 5,
          ice: 1,
          label: shop.printer.roll.shift(),
          until: 300,
        },
  )
let dev
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  if (!process.env.TEA_TEST_URL) {
    dev = await createServer({
      root: fileURLToPath(new URL('../..', import.meta.url)),
      server: {
        host: '127.0.0.1',
        port: 0,
        open: false,
        hmr: false,
        watch: null,
      },
    })
    await dev.listen()
    process.env.TEA_TEST_URL =
      'http://127.0.0.1:' + dev.httpServer.address().port
  }
  const p = await browser.newPage({ viewport: { width: 1200, height: 760 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(
    ({ s, edges }) => {
      localStorage.teaEdges = edges
      localStorage.tea1 = JSON.stringify(s)
      localStorage.coach = 'off'
    },
    { s: shop, edges: process.argv.includes('--no-aa') ? 'off' : 'on' },
  )
  await p.route('**/main.js*', async (route) => {
    const response = await route.fetch()
    const body = (await response.text())
      .replace(
        'c.width = w <= 0.64 ? 384 : w <= 1 ? 512 : 768',
        process.argv.includes('--full-signs') ? 'c.width = 768' : '$&',
      )
      .replace(
        'function frame(now) {',
        'function frame(now) {const begin=performance.now()',
      )
      .replace(
        'r.render(scene, cam)',
        `const rt=performance.now();r.render(scene, cam)
window.timing=[rt-begin,performance.now()-rt,r.info.render.calls,r.info.render.triangles]`,
      )
    await route.fulfill({
      response,
      body: body + '\nwindow.inspectShop={r,cam,scene,s}',
    })
  })
  await p.goto(process.env.TEA_TEST_URL ?? 'http://localhost:5173')
  await p.waitForFunction(() => window.timing)
  const opening =
    motion &&
    (await p.evaluate(async () => {
      const { r } = inspectShop
      const before = r.info.memory.textures
      await new Promise((resolve) => setTimeout(resolve, 1500))
      return { before, after: r.info.memory.textures }
    }))
  const auto = process.argv.includes('--adaptive')
  if (auto) await p.locator('#adaptive').check()
  const clickAt = performance.now()
  await p.locator('#start').click({ force: true })
  await p.waitForFunction(() => document.pointerLockElement)
  if (motion) {
    opening.lockMs = performance.now() - clickAt
    console.log(opening)
  }
  const stats = await p.evaluate(() => {
    const { scene, s, r } = inspectShop,
      gl = r.getContext()
    const geo = new Set(),
      mat = new Set()
    const signs = new Set()
    let nodes = 0
    scene.traverse((m) => {
      nodes++
      if (m.geometry) geo.add(m.geometry)
      if (m.material) mat.add(m.material)
      if (m.material?.map?.isCanvasTexture) signs.add(m.material.map.image)
    })
    let bytes = 0
    for (const g of geo)
      for (const a of [...Object.values(g.attributes), g.index])
        bytes += a?.array?.byteLength ?? 0
    return {
      bytes,
      canvasPixels: [...signs].reduce((n, c) => n + c.width * c.height, 0),
      nodes,
      geometries: geo.size,
      materials: mat.size,
      printed: s.printer.roll.length,
      issued: s.printer.roll.filter((l) => l.at <= s.time).length,
      cups: s.slots.filter(Boolean).length,
      renderer: gl.getParameter(
        gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL ??
          gl.RENDERER,
      ),
    }
  })
  console.log(stats)
  if (loaded) assert.equal(stats.issued, 182)
  assert.equal(stats.cups, loaded ? 10 : joint ? 0 : 13)
  assert.equal(stats.printed, loaded ? 182 : joint ? 200 : 135)
  assert.ok(stats.geometries < stats.nodes / 2)
  if (!motion)
    console.log(
      'view scale medianMs p95Ms updateMs renderSubmitMs calls triangles uploadedGeometries textures served x cups packed',
    )
  if (process.argv.includes('--low')) await p.keyboard.press('v')
  if (motion) {
    const result = await p.evaluate(counterMotion, {
      pads,
      laps: process.argv.includes('--smoke') ? 1 : 3,
    })
    assert.equal(result.cups, 10)
    assert.equal(result.labels, 182)
    assert.equal(result.packed, 8)
    if (auto) {
      assert.ok(result.rows.every(row => [1,0.875,0.75,0.625].includes(row[6])))
      console.log('scales', Object.fromEntries([...new Set(result.rows.map(row=>row[6]))].map(k=>[k,result.rows.filter(row=>row[6]===k).length])))
    } else assert.equal(result.scale, process.argv.includes('--low') ? 0.75 : 1)
    if (process.argv.includes('--no-aa')) assert.equal(result.samples, 0)
    await writeFile(
      'motion.json',
      JSON.stringify({ stats, opening, ...result }),
    )
    await p.screenshot({ path: 'motion.png' })
    console.log('samples', result.samples, 'time', result.time)
    console.log(
      'action frames medianMs p95Ms updateMs renderSubmitMs calls triangles',
    )
    for (const name of ['walk', 'turn', 'pick', 'place', 'all']) {
      const rows = result.rows.filter(
        (row) => name === 'all' || row[0] === name,
      )
      const q = (i, p = 0.5) =>
        rows
          .map((row) => row[i])
          .sort((a, b) => a - b)
          [Math.ceil(p * rows.length) - 1].toFixed(2)
      console.log(name, rows.length, q(1), q(1, 0.95), q(2), q(3), q(4), q(5))
    }
  } else
    for (const view of loaded
      ? ['front', 'pickup', 'labels', 'front', 'pickup', 'labels']
      : ['front', 'rear', 'front', 'rear']) {
      const report = await p.evaluate(
        async ({ view, loaded }) => {
          const { cam, r, s } = inspectShop
          if (loaded) {
            cam.position.x = { front: 0, pickup: 3.37, labels: -2.8 }[view]
            cam.position.z = 1.54
          }
          cam.rotation.set(
            view === 'pickup' ? -0.52 : -0.3,
            view === 'rear' ? Math.PI : 0,
            0,
            'YXZ',
          )
          const frame = () =>
            new Promise((resolve) => requestAnimationFrame(resolve))
          for (let i = 0; i < 10; i++) await frame()
          let t = await frame()
          const rows = []
          for (let i = 0; i < 36; i++) {
            const next = await frame()
            rows.push([next - t, ...timing])
            t = next
          }
          const quantile = (i, q = 0.5) =>
            Number(
              rows
                .map((row) => row[i])
                .sort((a, b) => a - b)
                [Math.ceil(rows.length * q) - 1].toFixed(2),
            )
          return [
            view,
            r.getPixelRatio(),
            quantile(0),
            quantile(0, 0.95),
            quantile(1),
            quantile(2),
            quantile(3),
            quantile(4),
            r.info.memory.geometries,
            r.info.memory.textures,
            s.served,
            cam.position.x.toFixed(2),
            s.slots.filter(Boolean).length,
            Object.values(s.bays).reduce(
              (a, b) => a + (b?.cups.length ?? 0),
              0,
            ),
          ]
        },
        { view, loaded },
      )
      console.log(report.join(' '))
      if (loaded)
        assert.deepEqual(report.slice(-4), [
          0,
          { front: 0, pickup: 3.37, labels: -2.8 }[view].toFixed(2),
          10,
          8,
        ])
      if (process.argv.includes('--profile'))
        console.log(
          await p.evaluate(() => {
            const { r, scene } = inspectShop
            const l = r.renderLists.get(scene, 0),
              stats = {}
            for (const row of [...l.opaque, ...l.transparent]) {
              const { geometry: g, material: m, object: o } = row
              const k = [
                g.type,
                m.type,
                m.map ? 'map' : 'flat',
                m.transparent ? 'alpha' : 'solid',
              ].join('/')
              const v = (stats[k] ??= [0, 0])
              v[0]++
              v[1] +=
                Math.round(
                  (g.index?.count ?? g.attributes.position.count) / 3,
                ) * (o.isInstancedMesh ? o.count : 1)
            }
            return Object.entries(stats)
              .sort((a, b) => b[1][0] - a[1][0])
              .slice(0, 10)
          }),
        )
      await p.screenshot({ path: 'frame-' + view + '.png' })
    }
  assert.deepEqual(errors, [])
} finally {
  await dev?.close()
  await browser.close()
}

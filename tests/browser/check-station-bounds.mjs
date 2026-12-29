import { fresh, act } from '../../src/shop.js'
import { createServer } from 'vite'
import { readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
let source, dev
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  if (!process.env.TEA_TEST_URL) {
    dev = await createServer({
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
  const { p, enter } = await openShop(browser)
  await p.emulateMedia({ reducedMotion: 'no-preference' })
  await p.route('**/main.js*', async (route) => {
    const r = await route.fetch()
    await route.fulfill({
      response: r,
      body: (await r.text()) + '\nwindow.bench = {s,scene,targets,T,targetOn,showCartons}',
    })
  })
  await p.reload()
  await enter()
  const boxes = await p.evaluate(() => {
    const { s, scene, targets, T } = window.bench
    const jug = { tool: '分茶壶', tea: 0 }
    s.jug = { dock: jug }
    step(0.1)
    const byId = {}
    function measure(only) {
      if (!only) scene.updateMatrixWorld(true)
      for (const m of targets) {
        const id = m.userData.id
        if (typeof id !== 'string' || (only && !only.has(id))) continue
        if (only) m.updateWorldMatrix(true, false)
        const box = (byId[id] ??= new T.Box3())
        m.geometry.computeBoundingBox()
        box.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld))
      }
    }
    // Measure after both jug models have left their hidden origin.
    s.jug = { sink: jug }
    // Width and centre are piecewise linear in the share from the jug.
    // Capture each endpoint and the midpoint at maximum spread.
    for (const share of [0, 0.5, 1]) {
      s.clean.floorTea = 2200
      s.clean.jugFloor = 2200 * share
      step(0.1)
      measure()
    }
    // Include hinged lids and the settling cardboard, even when the
    // initial shop has both machines sealed. Don't advance the shop clock.
    const ids = new Set(['珍珠锅', '珍珠锅纸板', '烧水机纸板'])
    for (const stage of [1, 0]) {
      const state = { cartons: { 烧水机: stage, 珍珠锅: stage } }
      for (let i = 0; i <= 54; i++) {
        window.bench.showCartons(state, i ? 0.01 : 0)
        measure(ids)
      }
    }
    return Object.fromEntries(
      Object.entries(byId).map(([k, b]) => [
        k,
        [...b.min.toArray(), ...b.max.toArray()].map((n) =>
          Number(n.toFixed(3)),
        ),
      ]),
    )
  })
  const state = fresh()
  state.money = 1200
  state.jug = { dock: { tool: '分茶壶', tea: 0 } }
  for (const id of ['请店员', '请备料员', '五杯锤', '摇茶机', '撑袋架'])
    act(state, id, 0)
  act(state, '动线屏', 0)
  for (const lid of ['装压盖', '压盖开关']) {
    if (lid === '压盖开关') act(state, '装压盖', 0)
    state.monitor.channel = lid === '压盖开关' ? 1 : 0
    state.redStock = state.monitor.channel ? { count: 0, eta: 0 } : { count: 4 }
    const ids = [
      '动线留样',
      state.monitor.channel ? '工位路程' : '接杯明细',
      '洗锤头',
      '单杯感应',
      '定时洗锤',
      '店员补瓜',
      '店员管茶',
      '定量壶嘴',
      '接杯区域',
      lid,
      '整摞袋',
    ]
    const misses = await p.evaluate(
      ({ state, boxes, ids }) => {
        const { s, scene, T, targets, targetOn } = window.bench
        // The browser starts with delivery cartons. Exercise the unpacked
        // shop, including the refill switch normally hidden by cardboard.
        delete s.cartons
        Object.assign(s, state)
        step(0.01)
        scene.updateMatrixWorld(true)
        const misses = []
        for (const id of ids) {
          const [x, y, z, X, Y, Z] = boxes[id]
          const eye = new T.Vector3((x + X) / 2, 1.57, 1.54)
          for (const u of [0.25, 0.5, 0.75]) {
            const aim = new T.Vector3(x + (X - x) * u, (y + Y) / 2, (z + Z) / 2)
            const hit = targetOn(new T.Raycaster(eye, aim.sub(eye).normalize()))
            if (hit !== id) misses.push({ id, u, hit })
          }
        }
        // Each visible action needs at least one unobstructed face from
        // across the aisle, even if several parts share its interaction id.
        const actions = new Map()
        for (const m of targets) {
          if (!m.visible || !m.parent.visible) continue
          const id = m.userData.id
          if (actions.get(id) === true) continue
          const centre = new T.Box3().setFromObject(m).getCenter(new T.Vector3())
          const eye = new T.Vector3(T.MathUtils.clamp(centre.x, -4.3, 4.3), 1.57, 1.54)
          const hit = targetOn(new T.Raycaster(eye, centre.sub(eye).normalize()))
          actions.set(id, hit === id ? true : {id, hit})
        }
        for (const result of actions.values())
          if (result !== true) misses.push(result)
        return misses
      },
      { state, boxes, ids },
    )
    assert.deepEqual(misses, [])
  }
  const dynamic = new Set(
    '左一 左二 右一 右二 后台 加瓜 加冰 取杯 封杯 冰斗 撤冰清洗 标签机 急单先印 选签夹 茶阀 杯签感应 烧水机 补水开关 接单开关'.split(
      ' ',
    ),
  )
  const rows = Object.entries(boxes)
    .filter(([id]) => !dynamic.has(id) && !/^上架|^下架/.test(id))
    .map(([id, b]) => '  ' + JSON.stringify(id) + ': ' + JSON.stringify(b))
  assert(rows.length > 100)
  source = '{\n' + rows.join(',\n') + '\n}\n'
} finally {
  await dev?.close()
  await browser.close()
}
const file = new URL('../../src/station-bounds.json', import.meta.url)
if (process.argv.includes('--write')) await writeFile(file, source)
else
  assert.equal(
    await readFile(file, 'utf8'),
    source,
    '固定工位模型变化，检查后运行 node check-station-bounds.mjs --write',
  )

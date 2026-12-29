import test from 'node:test'
import assert from 'node:assert/strict'
import { deliveryView } from '../../src/delivery.js'
import { fresh, act, tick, openingShop } from '../../src/shop.js'

function screen(s) {
  const meshes = []
  const draw = deliveryView((x, y, z, width, height, depth, color, site) => {
    const mesh = {
      site,
      material: {
        emissive: {
          setHex(value) {
            mesh.light = value
          },
        },
      },
    }
    meshes.push(mesh)
    return mesh
  })
  return { meshes, update: (active = true) => draw(s, null, active) }
}
test('收货灯只随硬件出现，开局库存、退箱和读档不重响', () => {
  const s = openingShop(1)
  const { meshes, update } = screen(s)
  assert.equal(update(), '')
  assert.ok(meshes.every((m) => !m.visible))
  s.rack = true
  assert.equal(update(), '')
  assert.equal(meshes[5].light, 0x25e596)
  act(s, '收货', 0)
  update()
  assert.equal(meshes[5].light, 0)
  act(s, '收货', 0)
  assert.equal(update(), '')
  assert.equal(meshes[5].light, 0x25e596)
})
test('两席独立听铃，收走货物立即清字幕，退回不触发新配送', () => {
  const s = fresh()
  s.rack = true
  act(s, '订茶', 0)
  const a = screen(s),
    b = screen(s)
  a.update()
  b.update()
  assert.equal(a.meshes[1].light, 0xff8b14)
  tick(s, 18)
  assert.match(a.update(), /茶包到收茶台/)
  assert.match(b.update(), /茶包到收茶台/)
  assert.equal(screen(s).update(), '')
  act(s, '收茶', 0)
  assert.equal(a.update(), '')
  act(s, '收茶', 0)
  assert.equal(a.update(), '')
  tick(s, 3)
  assert.equal(b.update(), '')
})
test('暂停期间或隔日送达只亮灯，仍在路上的新货会报到', () => {
  const s = fresh()
  s.rack = true
  act(s, '订奶', 0)
  act(s, '订瓜', 0)
  const { update } = screen(s)
  update()
  tick(s, 18)
  assert.equal(update(false), '')
  assert.equal(update(), '')
  tick(s, 6)
  assert.match(update(), /鲜奶/)
  tick(s, 3)
  assert.equal(update(), '')
  act(s, '订茶', 0)
  update()
  act(s, '打烊', 0)
  act(s, '次日', 0)
  assert.equal(s.day, 2)
  assert.equal(update(), '')
})
test('上层收杯架随订货亮灯，开封取走后只认架上余包', () => {
  const s = fresh()
  s.rack = true
  const { update, meshes } = screen(s)
  act(s, '订杯', 0)
  update()
  assert.equal(meshes.findLast((m) => m.site === '收杯').light, 0xff8b14)
  tick(s, 18)
  assert.match(update(), /空杯到收茶台上层/)
  assert.equal(meshes.findLast((m) => m.site === '收杯').light, 0x25e596)
  act(s, '收杯', 0)
  assert.equal(s.cupDock.packs, 2)
  assert.equal(screen(s).update(), '')
})
test('收袋与收杯指示灯独立，两手取空熄灯，退袋不重响', () => {
  const s = fresh()
  s.rack = true
  act(s, '撑袋架', 0)
  const { meshes, update } = screen(s)
  const light = (id) => meshes.findLast((m) => m.site === id).light
  act(s, '订袋', 0)
  update()
  assert.equal(light('收袋'), 0xff8b14)
  assert.equal(light('收杯'), 0)
  tick(s, 18)
  assert.match(update(), /预付袋/)
  act(s, '收袋', 0)
  update()
  assert.equal(light('收袋'), 0x25e596)
  act(s, '收袋', 1)
  update()
  assert.equal(light('收袋'), 0)
  act(s, '收袋', 1)
  assert.equal(update(), '')
})

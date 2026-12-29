import test from 'node:test'
import assert from 'node:assert/strict'
import { Object3D } from 'three'
import { cartonView } from '../../src/unpack-view.js'
import { cartonNoise } from '../../src/carton-audio.js'

function scene(reduced = false) {
  const parts = []
  function box(x, y, z, w, h, d, color, id) {
    const m = new Object3D()
    m.position.set(x, y, z)
    parts.push({ m, id, color, w, d })
    return m
  }
  const draw = cartonView(box, () => new Object3D(), null, { matches: reduced })
  return { draw, visible: () => parts.filter((p) => p.m.visible) }
}

test('旧档不补外箱，读档直接显示已开的盖，减少动态效果跳到相同终态', () => {
  const normal = scene()
  normal.draw({}, 0)
  assert.equal(normal.visible().length, 0)
  const s = { cartons: { 烧水机: 1, 珍珠锅: 1 } }
  normal.draw(s, 0)
  const quiet = scene(true)
  quiet.draw({ cartons: { 烧水机: 2, 珍珠锅: 2 } }, 0)
  quiet.draw(s, 0)
  for (const view of [normal, quiet]) {
    assert.ok(view.visible().every((p) => p.id))
    const flaps = view.visible().filter((p) => p.color === 0xe7b374)
    assert.equal(flaps.length, 4)
    assert.ok(flaps.every((p) => Math.abs(p.m.rotation.z) === 0.93))
  }
})

test('前后封条朝通道卷起，活动胶带不接管瞄准，快速抬箱、取纸立即清掉残影', () => {
  for (const id of ['烧水机', '珍珠锅']) {
    const { draw, visible } = scene()
    const s = { cartons: { [id]: 2 } }
    draw(s, 0)
    const tab = visible().find((p) => p.color === 0xd43d22).m.position
    s.cartons[id] = 1
    draw(s, 0.14)
    const tail = visible().find((p) => p.color === 0xd43d22)
    assert.equal(tail.id, undefined)
    const sign = id === '烧水机' ? 1 : -1
    assert.ok(sign * (tail.m.position.z - tab.z) > 0.1)
    assert.ok(sign * (tail.m.position.x - tab.x) > 0.1)
    s.cartons[id] = 0
    draw(s, 0.01)
    assert.deepEqual(
      visible().map((p) => p.id),
      Array(3).fill(id + '纸板'),
    )
    delete s.cartons[id]
    draw(s, 0.01)
    assert.equal(visible().length, 0)
  }
})

test('撕条和压箱在常见采样率均有余量，压箱的主要撞击晚于起手', () => {
  for (const sampleRate of [44100, 48000]) {
    const ctx = {
      sampleRate,
      createBuffer: (_, n) => ({
        getChannelData: () => (samples = new Float32Array(n)),
      }),
    }
    let samples
    for (const tear of [true, false]) {
      cartonNoise(ctx, tear)
      const peak = samples.reduce(
        (a, v, i) => (Math.abs(v) > Math.abs(samples[a]) ? i : a),
        0,
      )
      assert.ok(samples.every((x) => Math.abs(x) < 0.5))
      assert.ok(Math.abs(samples[peak]) > 0.05)
      if (!tear) assert.ok(peak > sampleRate * 0.1)
    }
  }
})

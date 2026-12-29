import test from 'node:test'
import assert from 'node:assert/strict'
import { shakeSound, shakeSamples } from '../../src/shake-audio.js'
test('冰已化、去冰和打碎后都不响整冰，同一声部复用缓存', () => {
  const samples = []
  const node = {
    connect() {
      return this
    },
    pan: {},
    start() {
      samples.push(this.buffer.data)
    },
  }
  const ctx = {
    sampleRate: 48000,
    createBuffer: () => ({
      copyToChannel(data) {
        this.data = data
      },
    }),
    createStereoPanner: () => node,
    createBufferSource: () => node,
  }
  for (const c of [
    { ice: 1, iceAt: [0] },
    { ice: 0 },
    { ice: 1, blended: true },
    { ice: 1, iceAt: [129] },
  ])
    shakeSound(ctx, 0, { ...c, shakenAt: 130, shakes: 2 })
  assert.equal(samples[0], samples[1])
  assert.equal(samples[1], samples[2])
  assert.notDeepEqual(samples[2], samples[3])
})
test('第四摇收杯有余响，常见采样率下双手叠加留出余量', () => {
  for (const rate of [24000, 44100, 48000]) {
    const a = shakeSamples(rate, 0, 4, true)
    const b = shakeSamples(rate, 1, 4, true)
    assert.ok(a.every((v, i) => Math.abs(v) + Math.abs(b[i]) < 0.8))
    const tail = Math.floor(rate * 0.24)
    assert.ok(a.slice(tail).some((x) => Math.abs(x) > 0.001))
    assert.ok(
      shakeSamples(rate, 0, 3, true)
        .slice(tail)
        .every((x) => x === 0),
    )
  }
})

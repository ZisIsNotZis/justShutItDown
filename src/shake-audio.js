import { handPeriod } from './drinks.js'
import { frozenScoops } from './cup-ice.js'

// Two reversals per stroke. Water rushes against the lid, then the base.
// Give each hand a different noise seed so simultaneous strokes don't phase-lock.
export function shakeSamples(rate, h, stroke, ice) {
  const data = new Float32Array(Math.ceil(rate * (handPeriod + 0.052)))
  let seed = 317 + stroke * 73 + h * 167
  const noise = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2147483648 - 1
  const tau = 2 * Math.PI
  for (let j = 0; j < 2; j++) {
    const stop = j === 1 && stroke % 4 === 0
    const start = Math.round(rate * (0.009 + (j * handPeriod) / 2))
    const pitch = (j ? 187 : 275) + noise() * 23
    const duration = stop ? 0.15 : 0.107
    let low = 0,
      mid = 0
    for (let i = 0; i < rate * duration && start + i < data.length; i++) {
      const t = i / rate,
        x = t / duration
      const n = noise()
      low += (n - low) * (1 - Math.exp((-tau * 430) / rate))
      mid += (n - mid) * (1 - Math.exp((-tau * (2900 - 1300 * x)) / rate))
      const splash = Math.sin(Math.PI * x) ** 2
      const thud =
        Math.sin(tau * pitch * t * (1 - 0.34 * x)) *
        Math.exp(-t * (stop ? 37 : 75))
      data[start + i] +=
        splash * (0.21 * low + 0.082 * (mid - low)) +
        (stop ? 0.132 : 0.078) * thud * (1 - x)
    }
    if (!ice) continue
    for (let k = 0; k < 3; k++) {
      const hit =
        start + Math.round(rate * (0.011 + 0.014 * k + 0.005 * noise()))
      const hz = 1460 + 480 * k + noise() * 290
      for (let i = 0; i < rate * 0.055 && hit + i < data.length; i++) {
        const t = i / rate
        data[hit + i] +=
          0.051 *
          (1 - k * 0.21) *
          Math.exp(-95 * t) *
          (Math.sin(tau * hz * t) + 0.64 * Math.sin(tau * hz * 1.61 * t))
      }
    }
  }
  return data
}

const banks = new WeakMap()
export function shakeSound(ctx, h, c, at = ctx.currentTime) {
  const ice = !c.blended && frozenScoops(c, c.shakenAt) > 0.05
  const key = [h, c.shakes, ice].join('/')
  if (!banks.has(ctx)) banks.set(ctx, new Map())
  const bank = banks.get(ctx)
  if (!bank.has(key)) {
    const samples = shakeSamples(ctx.sampleRate, h, c.shakes, ice)
    const buffer = ctx.createBuffer(1, samples.length, ctx.sampleRate)
    buffer.copyToChannel(samples, 0)
    bank.set(key, buffer)
  }
  const source = ctx.createBufferSource()
  source.buffer = bank.get(key)
  const pan = ctx.createStereoPanner()
  pan.pan.value = h ? 0.54 : -0.54
  source.connect(pan).connect(ctx.destination)
  source.start(at)
}

import { stationAudio } from './station-audio.js'

// Short adhesive snaps during the pull, two resonances when the folds meet.
export function cartonNoise(ctx, tear) {
  const rate = ctx.sampleRate
  const buffer = ctx.createBuffer(
    1,
    Math.round(rate * (tear ? 0.27 : 0.32)),
    rate,
  )
  const samples = buffer.getChannelData(0)
  let seed = 172,
    last = 0,
    body = 0
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const noise = seed / 2147483648 - 1
    body += (1 - Math.exp(-4200 / rate)) * (noise - body)
    if (tear) {
      const grain = Math.sin(2 * Math.PI * (42 * t + 118 * t * t))
      const pull = Math.min(1, t * 160, (0.27 - t) * 24)
      samples[i] =
        pull *
        (0.38 + 0.62 * grain ** 4) *
        (0.036 * (noise - last) + 0.08 * body)
    } else {
      const fold = Math.max(0, t - 0.105)
      const thud = Math.min(1, fold * 300) * Math.exp(-31 * fold)
      samples[i] =
        0.15 * body * Math.sin(Math.PI * Math.min(1, t / 0.155)) +
        thud *
          (0.12 * Math.sin(2 * Math.PI * 112 * fold) +
            0.055 * Math.sin(2 * Math.PI * 207 * fold) +
            0.18 * body)
    }
    last = noise
  }
  return buffer
}

export function cartonSound(ctx, camera, x, z, tear) {
  const bus = stationAudio(ctx)
  bus.locate(camera, x, z)
  const src = ctx.createBufferSource()
  src.buffer = cartonNoise(ctx, tear)
  src.connect(bus.input)
  src.onended = () => {
    src.disconnect()
    bus.disconnect()
  }
  src.start()
}

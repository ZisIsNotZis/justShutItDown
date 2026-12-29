import { stationAudio } from './station-audio.js'
import { printerHome, printerTravel } from './layout.js'

// A short roller stroke with a ratchet at the last perforation.
// Cache PCM, not source nodes. A long roll uses the same two buffers.
function stroke(ctx, last) {
  const rate = ctx.sampleRate
  const buffer = ctx.createBuffer(
    1,
    Math.round(rate * (last ? 0.145 : 0.115)),
    rate,
  )
  const data = buffer.getChannelData(0)
  let phase = 0,
    seed = 29,
    prev = 0
  for (let i = 0; i < data.length; i++) {
    const t = i / rate
    const drive = Math.max(0, Math.min(1, t / 0.012, (0.115 - t) / 0.023))
    phase += (2 * Math.PI * (390 + 210 * drive)) / rate
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const noise = seed / 2147483648 - 1
    const rasp = noise - prev
    prev = noise
    data[i] =
      drive *
      (0.008 * Math.sin(phase) +
        0.005 * Math.sin(phase * 3) +
        0.01 * rasp * (0.65 + 0.35 * Math.cos(phase / 6)))
    if (last && t > 0.103) {
      const u = t - 0.103
      data[i] +=
        Math.exp(-145 * u) *
        (0.065 * Math.sin(2 * Math.PI * 310 * u) + 0.04 * noise)
    }
  }
  return buffer
}
export function printerAudio(ctx) {
  const bus = stationAudio(ctx)
  const strokes = [stroke(ctx, false), stroke(ctx, true)]
  return (cam, near, last) => {
    bus.locate(cam, printerHome + (near ? printerTravel : 0), 0.607)
    const source = ctx.createBufferSource()
    source.buffer = strokes[Number(last)]
    source.connect(bus.input)
    source.start()
  }
}

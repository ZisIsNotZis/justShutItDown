import { jugCapacity } from './jug.js'
import { volume } from './drinks.js'

// A smaller air pocket raises the resonance. A miss loses the narrow
// resonance and splashes across a much broader band of frequencies.
export function tapAudio(ctx, output = ctx.destination) {
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = 2 * Math.random() - 1
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  const gain = ctx.createGain()
  gain.gain.value = 0
  filter.connect(gain).connect(output)
  let source
  return {
    update(cup, fine, jug = false, floor = false) {
      const now = ctx.currentTime
      if (!source) {
        source = ctx.createBufferSource()
        source.buffer = noise
        source.loop = true
        source.connect(filter)
        source.start()
      }
      const fill = jug ? (cup.tea / jugCapacity) * 500 : cup ? volume(cup) : 0
      const spill = !cup || cup.lid || fill >= 500 - 1e-6
      const pitch = spill
        ? floor
          ? 2900
          : jug
            ? 1550
            : 2250
        : (jug ? 275 : 470) / Math.sqrt(1 - fill / 550)
      filter.frequency.setTargetAtTime(pitch, now, 0.04)
      filter.Q.setTargetAtTime(spill ? 0.55 : 5, now, 0.025)
      const level =
        (spill ? (floor ? 0.12 : 0.095) : jug ? 0.315 : 0.21) *
        (fine ? 0.55 : 1)
      gain.gain.setTargetAtTime(level, now, 0.025)
    },
    stop() {
      if (!source) return
      gain.gain.setTargetAtTime(0, ctx.currentTime, 0.008)
      source.stop(ctx.currentTime + 0.045)
      source = null
    },
  }
}

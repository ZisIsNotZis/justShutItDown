import { capacity, secondsPerLitre } from './boiler.js'
import { stationAudio } from './station-audio.js'

// Sample the actual reservoir. Never replay a switch or delivery on resume.
export function boilerEvents() {
  let day, litres, on, hold
  return (s) => {
    if (!s || s.phase === 'closed') {
      day = undefined
      return
    }
    const b = s.boiler
    const running = b.on && !b.hold && b.litres < capacity
    const changed = day === s.day && (on !== b.on || hold !== !!b.hold)
    const filled = day === s.day && b.litres > litres && b.on
    day = s.day
    litres = b.litres
    on = b.on
    hold = !!b.hold
    return { running, changed, filled }
  }
}

function bubble(ctx, output, hz, delay, duration, level) {
  const t = ctx.currentTime + delay
  const osc = ctx.createOscillator(),
    gain = ctx.createGain()
  osc.connect(gain).connect(output)
  osc.frequency.setValueAtTime(hz, t)
  osc.frequency.exponentialRampToValueAtTime(hz * 1.72, t + duration * 0.55)
  gain.gain.setValueAtTime(0, t)
  gain.gain.linearRampToValueAtTime(level, t + 0.004)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  osc.start(t)
  osc.stop(t + duration)
}

function startHiss(ctx, output, noise) {
  const source = ctx.createBufferSource(),
    tone = ctx.createBiquadFilter(),
    gain = ctx.createGain()
  source.buffer = noise
  source.loop = true
  tone.type = 'bandpass'
  tone.Q.value = 1.3
  source.connect(tone).connect(gain).connect(output)
  gain.gain.value = 0
  gain.gain.setTargetAtTime(0.05, ctx.currentTime, 0.09)
  source.start()
  return {
    heat(progress) {
      tone.frequency.setTargetAtTime(
        410 + (930 * progress) / secondsPerLitre,
        ctx.currentTime,
        0.065,
      )
    },
    stop() {
      gain.gain.setTargetAtTime(0, ctx.currentTime, 0.018)
      source.stop(ctx.currentTime + 0.14)
    },
  }
}

export function boilerAudio() {
  const sample = boilerEvents()
  let bus,
    hiss,
    noise,
    until = 0
  return (s, cam, ctx) => {
    const event = sample(ctx ? s : null)
    if (!event?.running && hiss) {
      hiss.stop()
      hiss = null
    }
    if (!event) return
    const { running, changed, filled } = event
    if (!running && !changed && !filled && ctx.currentTime >= until) return
    bus ??= stationAudio(ctx)
    bus.locate(cam, -0.525, -0.17)
    if (changed) {
      bubble(ctx, bus.input, 154, 0.001, 0.04, 0.11)
      bubble(ctx, bus.input, 940, 0.012, 0.026, 0.046)
      until = ctx.currentTime + 0.08
    }
    if (filled) {
      const n = s.boiler.litres,
        hz = 155 + n * 51
      bubble(ctx, bus.input, hz, 0, 0.19, 0.085)
      bubble(ctx, bus.input, hz * 1.27, 0.064, 0.125, 0.043)
      if (n === capacity) bubble(ctx, bus.input, 142, 0.17, 0.08, 0.074)
      until = ctx.currentTime + 0.26
    }
    if (running) {
      if (!noise) {
        noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
        const data = noise.getChannelData(0)
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      }
      hiss ??= startHiss(ctx, bus.input, noise)
      hiss.heat(s.boiler.progress)
    }
  }
}

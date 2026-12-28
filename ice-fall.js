import { solidFraction } from './cup-ice.js'
import { stationMix } from './station-audio.js'

// One timestamp per portion. The ice may already have aged in a bucket.
// A single dump from the divided scoop fans out into successive impacts.
export function releaseIce(s, c, index) {
  const falls = (c.iceFalls ??= [])
  const at = s.time
  const delay = falls.filter((e) => e?.at === at).length * 0.055
  s.iceSerial = (s.iceSerial ?? 0) + 1
  falls[index] = { at, delay, seq: s.iceSerial }
}

const flight = 0.155
const stagger = 0.018
export const handRelease = 0.105
export function tipFraction(c, age, at) {
  if (!c || c.tool || age < 0 || age > 0.45) return 0
  const last = c.iceFalls?.at(-1)
  const end = last?.at === at ? last.delay + 2 * stagger : 0.16
  const phase = Math.max(0, Math.min(1, age / 0.14, 1 - (age - end) / 0.16))
  return Math.sin((phase * Math.PI) / 2)
}
export function fallPose(c, i, now, pose) {
  const event = c.iceFalls?.[Math.floor(i / 3)]
  if (!event || c.lid) return
  const j = i % 3
  const elapsed = now - event.at - event.delay - j * stagger
  if (elapsed >= flight + 0.135) return
  if (elapsed < 0) {
    pose.scale.setScalar(0)
    return
  }
  if (elapsed < flight) {
    const u = elapsed / flight
    const height = 0.39 - pose.position.y
    pose.position.y += height * (1 - u * u)
    pose.position.x *= 0.72 + 0.28 * u
    pose.position.z *= 0.72 + 0.28 * u
    pose.rotation.x += (1 - u) * (j % 2 ? -1.65 : 1.4)
    pose.rotation.z += (1 - u) * 0.8
  } else {
    const u = (elapsed - flight) / 0.135
    pose.position.y +=
      Math.min(0.022, 0.249 - pose.position.y) * 4 * u * (1 - u)
  }
}

// Sharp edge contact followed by a damped cup knock and a short wet tail.
export function iceSamples(rate, variant) {
  const data = new Float32Array(Math.ceil(rate * 0.18))
  let seed = 317 + variant * 719
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2147483648 - 1
  for (let j = 0; j < 3; j++) {
    const offset = Math.round(j * stagger * rate)
    const pitch = 1730 + 530 * j + random() * 350
    let water = 0
    for (let i = 0; i + offset < data.length; i++) {
      const t = i / rate
      const phase = 2 * Math.PI * t
      const noise = random()
      water = 0.8 * water + 0.2 * noise
      data[offset + i] +=
        (1 - 0.14 * j) *
        (Math.exp(-78 * t) *
          (0.082 * Math.sin(phase * pitch) +
            0.041 * Math.sin(phase * pitch * 1.49) +
            0.08 * noise) +
          Math.exp(-32 * t) *
            (0.052 * Math.sin(phase * (330 + j * 42 - 320 * t)) + 0.13 * water))
    }
  }
  return data
}
const banks = new WeakMap()
export function playIce(ctx, seq, pan, level, solid, when) {
  const key = seq % 9
  if (!banks.has(ctx)) banks.set(ctx, [])
  const bank = banks.get(ctx)
  if (!bank[key]) {
    const data = iceSamples(ctx.sampleRate, key)
    const buffer = ctx.createBuffer(1, data.length, ctx.sampleRate)
    buffer.copyToChannel(data, 0)
    bank[key] = buffer
  }
  const source = ctx.createBufferSource(),
    gain = ctx.createGain(),
    stereo = ctx.createStereoPanner()
  source.buffer = bank[key]
  gain.gain.value = level * Math.sqrt(solid)
  stereo.pan.value = pan
  source.connect(gain).connect(stereo).connect(ctx.destination)
  source.start(when)
}

// Compare authoritative event serials, not object identity. Moving a cup,
// restoring a save or receiving a repeated network snapshot is silent.
export function iceListener(s, pads, cam, play = playIce) {
  let heard = s.iceSerial ?? 0
  return (ctx, peer) => {
    const newest = s.iceSerial ?? 0
    const before = heard
    heard = newest
    if (!ctx || before >= newest) return
    const clock = ctx.currentTime
    function hear(c, h, pad) {
      c?.iceFalls?.forEach((e, i) => {
        if (!e || e.seq <= before || s.time - e.at > 0.4 || e.at > s.time)
          return
        const solid = solidFraction(c, i, s.time)
        if (!solid) return
        const mix = pad
          ? stationMix(cam, ...pad)
          : { pan: h ? 0.54 : -0.54, level: 1 }
        play(
          ctx,
          e.seq,
          mix.pan,
          mix.level,
          solid,
          clock + Math.max(0, e.at + e.delay + flight - s.time),
        )
      })
    }
    s.hands.forEach((c, h) => hear(c, h))
    s.slots.forEach((c, i) => hear(c, null, pads[i]))
    for (const actor of [s.partner, s.staff, s.prepper]) {
      const pos = actor === s.partner ? peer : actor
      actor?.hands?.forEach((c) => hear(c, null, [pos?.x ?? 0, pos?.z ?? 0]))
    }
  }
}

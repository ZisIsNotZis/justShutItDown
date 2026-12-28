import { boilSeconds, coatInterval } from './drinks.js'

const turn = Math.PI * 2
export const beadsPerScoop = 15
const clamp = (v) => Math.max(0, Math.min(1, v))

// Use the accepted stroke, not mouse-down time. Each manual stroke advances
// one third turn. A pause, load or change of operator keeps its endpoint.
export function potMotion(s) {
  const p = s.kitchen.pot
  const boiling = p.stage === 'boiling'
  const fold = p.stage === 'coating' || p.stage === 'ready'
  const age = s.time - ((boiling ? p.last : p.foldAt) ?? -10)
  const active =
    boiling || p.stage === 'coating' || (fold && age < coatInterval)
  const part = clamp(age / (boiling ? 0.2 : coatInterval))
  const ease = part * part * (3 - 2 * part)
  const count = boiling
    ? p.stirs
    : (p.folds ?? (fold && p.stage === 'ready' ? 2 : 0))
  const manual = count ? count - 1 + ease : 0
  const auto = boiling
    ? s.time - p.end + boilSeconds
    : Math.min(2, (s.time - (p.strainedAt ?? s.time)) / coatInterval)
  const cycles = s.stirrer ? (p.stage === 'ready' ? 2 : auto) : manual / 3
  const angle = cycles * turn - Math.PI / 2
  const speed = active ? (s.stirrer ? 1 : Math.sin(Math.PI * part)) : 0
  return {
    angle,
    speed,
    boiling,
    show: boiling || p.stage === 'coating' || (fold && age < coatInterval),
    grip: !s.stirrer && active && age >= 0 && age < coatInterval,
    folds: fold ? (s.stirrer ? cycles : manual) : 0,
    swirl: boiling || fold ? cycles * turn * 0.67 : 0,
  }
}

// Concentric rings keep the last serving inside the scoopable area. With
// insufficient agitation the same beads form dense, stacked clusters.
export function beadPose(i, p, motion, time, height, out) {
  if (p.stage === 'clumped') {
    const group = Math.floor(i / 30),
      k = i % 30
    const layer = k < 17 ? 0 : k < 27 ? 1 : 2
    const n = k - [0, 17, 27][layer]
    const a = 2.4 * n + layer * 0.82 + group * 1.3
    const b = (turn * group) / 3 + 0.32
    const r = 0.0195 * Math.sqrt(n + 0.3)
    out.x = 0.104 * Math.cos(b) + r * Math.cos(a)
    out.z = 0.104 * Math.sin(b) + r * Math.sin(a)
    out.y = 0.028 * layer + 0.006 * Math.sin(i * 7)
    return out
  }
  const ring = Math.ceil((Math.sqrt(1 + (4 * i) / 3) - 1) / 2)
  const a =
    ((i - 1 - 3 * (ring - 1) * ring) * turn) / (6 * ring || 1) +
    ring * 0.41 +
    motion.swirl
  const r = 0.041 * ring + 0.003 * Math.sin(i * 12)
  out.x = r * Math.cos(a)
  out.z = r * Math.sin(a)
  out.y =
    height +
    (motion.boiling ? 0.021 * Math.abs(Math.sin(i * 7 + time * 6)) : 0) +
    0.012 * motion.speed * Math.sin(a - motion.angle) +
    0.003 * Math.sin(i * 13)
  return out
}

// Short filtered swishes with a wooden tap at the end of each real stroke.
export function stirSound(audio, fold, count, output = audio.destination) {
  const at = audio.currentTime
  const duration = fold ? 0.16 : 0.19
  const noise = audio.createBuffer(
    1,
    Math.round(audio.sampleRate * duration),
    audio.sampleRate,
  )
  const samples = noise.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  const src = audio.createBufferSource(),
    filter = audio.createBiquadFilter(),
    gain = audio.createGain()
  src.buffer = noise
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(fold ? 620 : 1280, at)
  filter.frequency.exponentialRampToValueAtTime(fold ? 220 : 370, at + duration)
  gain.gain.setValueAtTime(0.001, at)
  gain.gain.linearRampToValueAtTime(0.13, at + 0.037)
  gain.gain.exponentialRampToValueAtTime(0.001, at + duration)
  src.connect(filter).connect(gain).connect(output)
  src.start(at)
  const tap = audio.createOscillator(),
    amp = audio.createGain()
  const t = at + 0.11
  tap.type = 'triangle'
  tap.frequency.setValueAtTime((fold ? 320 : 490) + count * 62, t)
  tap.frequency.exponentialRampToValueAtTime(155, t + 0.062)
  amp.gain.setValueAtTime(0.048, t)
  amp.gain.exponentialRampToValueAtTime(0.001, t + 0.068)
  tap.connect(amp).connect(output)
  tap.start(t)
  tap.stop(t + 0.07)
}

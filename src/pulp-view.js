import { melonHits } from './lemon.js'
import { scoopTime, pieceDelay, slideFromSpoon } from './scoop-motion.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { stationAudio } from './station-audio.js'

// Shared cut faces. Keep the tint identical on coincident triangle corners.
const flesh = new RoundedBoxGeometry(0.063, 0.074, 0.062, 1, 0.008)
const vertices = flesh.attributes.position
const shades = []
for (let i = 0; i < vertices.count; i++) {
  const x = vertices.getX(i),
    y = vertices.getY(i),
    z = vertices.getZ(i)
  const grain = 0.5 + 0.5 * Math.sin(92 * x + 67 * y - 106 * z)
  shades.push(
    0.84 + 0.16 * grain,
    0.35 + 0.5 * grain + 4 * y,
    0.38 + 0.5 * grain + 4 * y,
  )
}
flesh.setAttribute('color', new T.Float32BufferAttribute(shades, 3))
const cuts = [0xff6960, 0xf94442, 0xff5347, 0xee3934].map(
  (color) =>
    new T.MeshStandardMaterial({ color, roughness: 0.36, vertexColors: true }),
)
export function melonChunks(group) {
  return cuts.map((material, j) => {
    const part = new T.Mesh(flesh, material)
    part.position.z = (Math.floor(j / 2) - 0.5) * 0.068
    part.rotation.y = (j - 1.5) * 0.067
    group.add(part)
    return part
  })
}
const contact = new T.Vector3()

// The cup carries the impact through a handoff. Fragments are visual samples
// of the same 100 ml portion, never extra inventory.
export function impactAge(s, c) {
  const hit = c?.impact
  return hit?.day === s.day && s.time >= hit.at ? s.time - hit.at : Infinity
}

const geometry = new T.DodecahedronGeometry(0.009)
const material = new T.MeshStandardMaterial({ roughness: 0.5 })
const matrix = new T.Matrix4()
const scale = new T.Vector3()
const color = new T.Color()

// One cue per physical serving, even when the cup changes hands or
// a network snapshot replaces its JS object during the fall.
const landed = new Map()
function melonSound(audio, s, drop, elapsed, output) {
  if (!audio || drop?.day !== s.day || !(elapsed >= 0.25 && elapsed < 0.39))
    return
  const stamp = drop.day + '/' + drop.at
  if (landed.get(drop.pad) === stamp) return
  landed.set(drop.pad, stamp)
  const destination = output(audio)
  for (const [i, hz] of [285, 466, 340].entries()) {
    const osc = audio.createOscillator(),
      gain = audio.createGain(),
      at = audio.currentTime + i * 0.019
    osc.frequency.setValueAtTime(hz, at)
    osc.frequency.exponentialRampToValueAtTime(78, at + 0.064)
    gain.gain.setValueAtTime(0.065, at)
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.071)
    osc.connect(gain).connect(destination)
    osc.start(at)
    osc.stop(at + 0.073)
  }
}

// Each cut scatters eight pieces. Precompute their first contact with the
// cup wall, then reflect their normal velocity with a damped rebound.
const paths = Array.from({ length: 32 }, (_, j) => {
  const n = j % 8,
    cut = j >> 3
  const x = (cut % 2 ? 1 : -1) * 0.032,
    z = (cut < 2 ? -1 : 1) * 0.032
  const angle = Math.atan2(z, x) + (n - 3.5) * 0.69
  const dx = Math.cos(angle),
    dz = Math.sin(angle)
  const dot = x * dx + z * dz
  const distance = Math.sqrt(dot * dot + 0.077 ** 2 - x * x - z * z) - dot
  const nx = (x + distance * dx) / 0.077,
    nz = (z + distance * dz) / 0.077
  const normal = dx * nx + dz * nz
  const travel = 0.11 + 0.048 * Math.cos(j * 3.52)
  return {
    x,
    z,
    dx,
    dz,
    distance,
    travel,
    rx: 0.34 * (dx - 1.58 * normal * nx),
    rz: 0.34 * (dz - 1.58 * normal * nz),
    duration: 0.17 + 0.067 * (n / 7),
    size: 0.75 + 0.35 * Math.sin(j * 7.9) ** 2,
  }
})
export function pulpView(group, chunks, camera) {
  let bus
  function output(audio) {
    if (!camera) return audio.destination
    bus ??= stationAudio(audio)
    group.getWorldPosition(contact)
    bus.locate(camera, contact.x, contact.z)
    return bus.input
  }
  const pulp = new T.InstancedMesh(geometry, material, 32)
  // Include all layers and motion, even when the first frame is nearly empty.
  pulp.boundingSphere = new T.Sphere(new T.Vector3(0, 0.16, 0), 0.26)
  group.add(pulp)
  for (let j = 0; j < 32; j++) {
    pulp.setColorAt(
      j,
      color.set([0xff9074, 0xd92d31, 0xffc090, 0xef382d][j % 4]),
    )
  }
  let previous = ''
  return (s, c, base, audio) => {
    const age = impactAge(s, c)
    const hits = c.fruit ? Math.min(4, melonHits(c)) : 0
    const pulse = age < 0.24 ? Math.sin((Math.PI * age) / 0.24) : 0
    const key = hits + '/' + base + '/' + Number(!!c.fruit)
    // A successful scoop commits immediately. Keep the settling motion
    // on the recipient cup, and interrupt it on the first impact.
    const drop = c.dropFruit
    const delay = drop?.bin ? scoopTime : 0.085
    const elapsed = s.time - drop?.at - delay
    if (!hits && !c.lid && drop) melonSound(audio, s, drop, elapsed, output)
    const falling =
      !hits &&
      !c.lid &&
      drop?.day === s.day &&
      elapsed >= -delay &&
      elapsed < 0.32
    const moving = falling || age < 0.24
    if (!moving && key === previous) return
    previous = moving ? '' : key
    chunks.forEach((m, j) => {
      m.visible =
        !!c.fruit && j >= hits && (!falling || elapsed >= j * pieceDelay)
      m.scale.y = 1 + 0.055 * Math.cos(j * 4) - 0.24 * pulse
      const t = falling ? Math.max(0, elapsed - j * pieceDelay) : 1
      const height = Math.max(0, 0.338 - 4.905 * t * t)
      const rebound =
        t > 0.263 && t < 0.283
          ? 0.009 * Math.sin(((t - 0.263) * Math.PI) / 0.02)
          : 0
      m.position.x =
        ((j % 2) - 0.5) * 0.068 * (1 - height) +
        (falling ? drop.side * 0.09 * height : 0)
      m.position.y = base + 0.046 + 0.005 * pulse + height + rebound
      m.position.z = (Math.floor(j / 2) - 0.5) * 0.068
      if (falling && drop.bin && t < 0.1)
        slideFromSpoon(m.position, drop.side, j, t)
      m.rotation.z = (j % 2 ? 1 : -1) * (0.18 * pulse + height * 1.35)
    })
    pulp.visible = hits > 0
    if (!hits) return
    pulp.count = hits * 8
    for (let j = 0; j < pulp.count; j++) {
      const a = j * 2.4
      const p = paths[j]
      const t = j >= pulp.count - 8 ? Math.min(1, age / p.duration) : 1
      const d = p.travel * t * (2 - t)
      const before = Math.min(p.distance, d),
        after = d - before
      const x = p.x + p.dx * before + p.rx * after
      const z = p.z + p.dz * before + p.rz * after
      // Use the same compressed clock for ascent and descent.
      const arc = 4 * t * (1 - t)
      const y =
        0.01 * hits +
        0.005 * Math.sin(j * 3.3) +
        arc * (0.105 + 0.065 * Math.sin(j * 4.1) ** 2) +
        (j < pulp.count - 8 ? 0.012 * pulse : 0)
      matrix.makeRotationZ(a + t * 4)
      matrix.scale(
        scale.set(p.size, p.size * (0.72 + 0.42 * arc), p.size * 0.88),
      )
      matrix.setPosition(x, base + y, z)
      pulp.setMatrixAt(j, matrix)
    }
    pulp.instanceMatrix.needsUpdate = true
  }
}

export function thump(
  audio,
  hits,
  machine = false,
  edge = false,
  output = audio.destination,
) {
  const at = audio.currentTime
  function note(start, end, delay, length, level, type) {
    const osc = audio.createOscillator(),
      gain = audio.createGain()
    const t = at + delay
    osc.type = type
    osc.frequency.setValueAtTime(start, t)
    osc.frequency.exponentialRampToValueAtTime(end, t + length)
    gain.gain.setValueAtTime(level, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + length)
    osc.connect(gain).connect(output)
    osc.start(t)
    osc.stop(t + length + 0.002)
  }
  if (edge) note(1780, 790, 0.016, 0.073, 0.052, 'triangle')
  const n = Math.min(hits, 4)
  note((machine ? 202 : 175) - n * 12, 53, 0, 0.11, 0.15, 'sine')
  note(960 - 110 * n, 180, 0.004, 0.035, 0.06 - 0.009 * n, 'triangle')
  for (let i = 0; i < n; i++)
    note(295 + i * 80, 590 + i * 130, 0.02 + i * 0.019, 0.037, 0.025, 'sine')
}

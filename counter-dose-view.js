import { tipMissing } from './sugar-tip.js'
import * as T from 'three'
import { rear } from './drinks.js'
import { doseFrame, redOutlet, outletZ as z } from './counter-dose.js'

const base = 1.012
function sound(audio, milk) {
  const osc = audio.createOscillator(),
    gain = audio.createGain()
  const at = audio.currentTime
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(milk ? 175 : 390, at)
  osc.frequency.exponentialRampToValueAtTime(
    milk ? 360 : 95,
    at + (milk ? 0.18 : 0.055),
  )
  gain.gain.setValueAtTime(0.001, at)
  gain.gain.linearRampToValueAtTime(0.115, at + 0.009)
  gain.gain.exponentialRampToValueAtTime(0.001, at + (milk ? 0.23 : 0.09))
  osc.connect(gain).connect(audio.destination)
  osc.start(at)
  osc.stop(at + 0.25)
}
export function counterDoseView(cam, box, round) {
  const heard = {}
  const outlets = {}
  const point = new T.Vector3()
  for (const [field, x] of [
    ['milk', rear.鲜奶],
    ['sugar', rear.糖泵],
    ['tea', redOutlet],
  ]) {
    const milk = field === 'milk'
    const tea = field === 'tea'
    const id = tea ? '接红茶' : milk ? '鲜奶' : '糖泵'
    const tint = tea ? 0xb64c17 : milk ? 0xfff6dd : 0xfca326
    const y = tea ? 1.398 : milk ? 1.454 : 1.48
    const pipe = box(
      x,
      y,
      tea || milk ? 2.8 : 2.925,
      milk ? 0.068 : 0.095,
      0.054,
      tea ? 0.31 : milk ? 0.34 : 0.59,
      tea ? 0x6d3925 : milk ? 0x267999 : 0xfff0cf,
      id,
    )
    const tip = round(x, y - 0.051, z, 0.032, 0.065, 0x203e3b, id)
    const stream = round(x, 0, z, milk ? 0.017 : 0.01, 1, tint)
    stream.material.emissive.setHex(milk ? 0x656052 : 0x833200)
    const ring = round(x, 0, z, 0.041, 0.005, tint)
    outlets[field] = { pipe, tip, stream, ring, x, y }
  }
  const bead = round(rear.糖泵, 1.393, z, 0.023, 0.018, 0xe58c14, '糖泵')
  const taps = Object.values(outlets)
  function advance(s) {
    for (const { pipe, tip, stream, ring, y } of taps) {
      pipe.position.y = y
      tip.position.y = y - 0.051
      stream.visible = ring.visible = false
    }
    outlets.sugar.tip.visible = !tipMissing(s)
    bead.visible = s.clean.tip === 'dirty' && !(s.outlets?.sugar > s.time)
    const jobs = [
      ...s.hands,
      ...(s.partner?.hands ?? [null, null]),
      ...(s.staff?.hands ?? []),
    ].map((c) => doseFrame(c, s.time))
    if (!jobs.some(Boolean)) {
      heard.milk = heard.sugar = null
    }
    return jobs
  }
  function pose(model, job, depth, audio) {
    if (!job?.extension) return
    const milk = job.field === 'milk'
    const { x, y, pipe, tip, stream, ring } = outlets[job.field]
    if (job.traverse == null) point.set(x, base, z)
    else {
      const t = job.traverse
      point.set(
        rear.鲜奶 + (rear.糖泵 - rear.鲜奶) * t,
        base,
        z - 0.08 * Math.sin(Math.PI * t),
      )
    }
    model.position.lerp(
      (model.parent ?? cam).worldToLocal(point),
      job.extension,
    )
    if (job.phase == null) return
    const beat = job.start + (milk ? 0 : Math.floor(job.amount) - job.from)
    if (audio && job.field !== 'tea' && heard[job.field] !== beat) {
      sound(audio, milk)
      heard[job.field] = beat
    }
    const flow = Math.sin(Math.PI * job.phase)
    const press = milk || job.field === 'tea' ? 0 : 0.064 * flow
    pipe.position.y = y - press
    tip.position.y = y - press - 0.051
    const bottom = base + depth + 0.003
    const top = y - press - 0.083
    stream.visible = ring.visible = true
    stream.scale.set(0.54 + 0.46 * flow, top - bottom, 0.54 + 0.46 * flow)
    stream.position.y = (top + bottom) / 2
    ring.scale.setScalar(0.4 + 0.6 * flow)
    ring.position.y = bottom
  }
  return { advance, pose }
}

import {
  blackStage,
  redLiftLeft,
  redWarning,
  redX,
  redZ,
} from './black-pot-state.js'
import { liftRemaining, liftWarning } from './brew.js'
import { stationAudio } from './station-audio.js'

// Only sample active play. A restored urgent batch gets one reminder,
// never the earlier ready chime or an alarm for an already lost batch.
export function brewEvents() {
  let day, brewing, flowing, warned
  return (s, tank) => {
    if (day !== s.day || !tank) {
      day = s.day
      brewing = flowing = false
      warned = null
      if (!tank) return
    }
    const left = liftRemaining(tank, s.time)
    let event
    if (left > 0 && left <= liftWarning && warned !== tank.steepedAt) {
      warned = tank.steepedAt
      event = 'urgent'
    } else if (brewing && !tank.brew) {
      if (left > liftWarning) event = 'ready'
      else if (tank.autoLift && tank.leaves.spent) event = 'lifted'
    } else if (flowing && !tank.flow && s.tea > 0) event = 'arrived'
    brewing = !!tank.brew
    flowing = !!tank.flow
    return event
  }
}
function ring(ctx, output, event, reserve) {
  const start = ctx.currentTime
  function note(hz, delay, duration, level = 0.06) {
    const t = start + delay,
      osc = ctx.createOscillator(),
      gain = ctx.createGain()
    osc.frequency.value = hz
    osc.connect(gain).connect(output)
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.linearRampToValueAtTime(level, t + 0.005)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    osc.start(t)
    osc.stop(t + duration)
  }
  if (event === 'urgent') {
    for (let i = 0; i < 3; i++) note(reserve ? 1240 : 830, i * 0.14, 0.13, 0.09)
  } else if (event === 'lifted') {
    note(reserve ? 490 : 350, 0, 0.24)
  } else if (event === 'arrived') {
    note(520, 0, 0.22)
    note(780, 0.13, 0.32)
  } else {
    note(reserve ? 1040 : 690, 0, 0.3)
    note(reserve ? 780 : 1035, 0.15, 0.3)
  }
}
export function brewAudio(reserve = false) {
  const read = brewEvents()
  let bus,
    until = 0
  return (s, cam, ctx) => {
    if (!ctx) return
    const event = read(s, reserve ? s.reserve : s)
    if (event) {
      bus ??= stationAudio(ctx)
      ring(ctx, bus.input, event, reserve)
      until = ctx.currentTime + 0.46
    }
    if (bus && ctx.currentTime < until)
      bus.locate(cam, reserve ? 0.68 : 0, -0.24)
  }
}

// The short rear-pot window fits entirely inside the front tanks' warning
// interval. Give it its own two deadlines and remember actual brew batches.
export function redEvents() {
  let day, ready, warned
  return (s) => {
    if (blackStage(s) !== '提篮') return
    const first = day !== s.day || ready !== s.blackPot.ready
    if (first) {
      day = s.day
      ready = s.blackPot.ready
      warned = false
    }
    if (redLiftLeft(s) <= redWarning) {
      if (warned) return
      warned = true
      return 'urgent'
    }
    if (first) return 'ready'
  }
}

// A metal timer strike with a short, inharmonic overtone. Keep the low
// component audible behind the player, below both front-tank alarms.
export function redAudio() {
  const read = redEvents()
  let bus,
    until = 0
  return (s, cam, ctx) => {
    if (!ctx) return
    const event = read(s)
    if (event) {
      bus ??= stationAudio(ctx)
      const urgent = event === 'urgent'
      const now = ctx.currentTime
      for (const delay of urgent ? [0, 0.19] : [0]) {
        const at = now + delay
        for (const [hz, peak, duration] of [
          [465, 0.12, urgent ? 0.16 : 0.48],
          [1376, 0.067, urgent ? 0.12 : 0.25],
          [2360, 0.032, 0.064],
        ]) {
          const tone = ctx.createOscillator()
          const gain = ctx.createGain()
          tone.frequency.value = hz
          gain.gain.setValueAtTime(0, at)
          gain.gain.linearRampToValueAtTime(peak, at + 0.003)
          gain.gain.exponentialRampToValueAtTime(0.0001, at + duration)
          tone.connect(gain).connect(bus.input)
          tone.start(at)
          tone.stop(at + duration)
        }
      }
      until = now + 0.5
    }
    if (bus && ctx.currentTime < until) bus.locate(cam, redX, redZ)
  }
}

// The counter and rear bench are close enough that even a spill behind
// the listener must stay audible. Leave some signal in the far ear.
export function stationMix(camera, x, z) {
  const dx = x - camera.position.x,
    dz = z - camera.position.z
  const yaw = camera.rotation.y
  const cos = Math.cos(yaw),
    sin = Math.sin(yaw)
  const range = Math.hypot(dx, dz)
  const radius = Math.max(0.65, range)
  const side = (dx * cos - dz * sin) / radius
  const rear = Math.max(0, (dx * sin + dz * cos) / radius)
  return {
    pan: 0.78 * side,
    level: (1 - 0.18 * rear) / (1 + 0.22 * Math.max(0, range - 1.25)),
    cutoff: 17000 - 13500 * rear,
  }
}
export function stationAudio(ctx) {
  const input = ctx.createGain()
  const tone = ctx.createBiquadFilter()
  tone.type = 'lowpass'
  tone.Q.value = -3
  const stereo = ctx.createStereoPanner()
  input.connect(tone).connect(stereo).connect(ctx.destination)
  let last
  return {
    input,
    disconnect() {
      input.disconnect()
      tone.disconnect()
      stereo.disconnect()
    },
    locate(camera, x, z) {
      const { pan, level, cutoff } = stationMix(camera, x, z)
      if (
        last &&
        last.pan === pan &&
        last.level === level &&
        last.cutoff === cutoff
      )
        return
      const now = ctx.currentTime
      for (const [param, value] of [
        [stereo.pan, pan],
        [input.gain, level],
        [tone.frequency, Math.min(cutoff, ctx.sampleRate * 0.47)],
      ]) {
        if (last) param.setTargetAtTime(value, now, 0.035)
        else param.setValueAtTime(value, now)
      }
      last = { pan, level, cutoff }
    },
  }
}

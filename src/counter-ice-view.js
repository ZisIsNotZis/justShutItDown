import {
  iceKey,
  iceSeconds,
  iceQuota,
  iceStop,
  makerPrice,
} from './counter-ice.js'
export function makerView(box, sign) {
  const x = 1.1
  for (const side of [-1, 1])
    box(x + side * 0.195, 2.23, -0.37, 0.035, 0.08, 0.64, 0x506872)
  const body = [
    box(x, 2.23, -0.293, 0.56, 0.29, 0.63, 0xd5e9ed, iceKey),
    box(x, 2.23, 0.03, 0.52, 0.221, 0.04, 0x153949, iceKey),
    box(x - 0.082, 2.03, -0.017, 0.148, 0.117, 0.12, 0x265872, iceKey),
    box(x - 0.082, 1.976, -0.014, 0.11, 0.032, 0.112, 0x143342, iceKey),
  ]
  for (let i = 0; i < 4; i++)
    body.push(
      box(
        x + 0.19,
        2.17 + i * 0.041,
        0.054,
        0.085,
        0.016,
        0.014,
        0x92b4c1,
        iceKey,
      ),
    )
  const offer = sign(
    '台上制冰 ¥' + makerPrice,
    x,
    2.23,
    -0.045,
    0.55,
    0.155,
    '#215e82',
    '#fff5d2',
    iceKey,
  )
  const display = sign(
    '制冰',
    x - 0.05,
    2.23,
    0.055,
    0.36,
    0.155,
    '#143542',
    '#fff',
    iceKey,
  )
  const drop = box(x - 0.082, 1.9, 0, 0.09, 0.09, 0.09, 0x9ee5ff)
  const map = display.material.map,
    c = map.image,
    ctx = c.getContext('2d')
  let prev, day, made
  return (s, audio, peer) => {
    const m = s.maker
    offer.visible = !m
    for (const part of body) part.visible = !!m
    display.visible = !!m
    drop.visible = false
    if (!m) return
    const stop = peer === '加冰' ? '对准右一' : iceStop(s)
    const left = iceSeconds - m.progress
    const state = !m.on
      ? m.left === 0
        ? '定量结束'
        : '点此开机'
      : stop || '落冰 ' + Math.ceil(left) + 's'
    const label = state + iceQuota(m)
    if (label !== prev) {
      ctx.fillStyle = !m.on ? '#465765' : stop ? '#944527' : '#006453'
      ctx.fillRect(0, 0, c.width, c.height)
      ctx.fillStyle = '#fff7d9'
      ctx.font = '900 ' + (c.width * 118) / 768 + 'px sans-serif'
      ctx.fillText(state, c.width / 2, c.height * 0.27, c.width * 0.95)
      ctx.fillStyle = '#ffe18b'
      ctx.fillText(iceQuota(m), c.width / 2, c.height * 0.73, c.width * 0.95)
      map.needsUpdate = true
      prev = label
    }
    if (m.on && !stop && left <= 0.4) {
      const t = 0.4 - left
      drop.visible = true
      drop.position.y = 1.93 - 4.9 * t * t
      drop.rotation.x = t * 6
      drop.rotation.z = t * 3
    }
    const n = s.ledger.madeIce ?? 0
    if (day === s.day && n > made && audio) {
      for (const [i, hz] of [1530, 2340, 1120].entries()) {
        const osc = audio.createOscillator(),
          amp = audio.createGain(),
          at = audio.currentTime + i * 0.043
        osc.frequency.value = hz
        amp.gain.setValueAtTime(0.035, at)
        amp.gain.exponentialRampToValueAtTime(0.001, at + 0.09)
        osc.connect(amp).connect(audio.destination)
        osc.start(at)
        osc.stop(at + 0.1)
      }
    }
    if (day === s.day && n > made && audio && m.left === 0) {
      // Distinct end-of-run chime after the last clatter.
      const at = audio.currentTime + 0.19
      const tone = audio.createOscillator(),
        gain = audio.createGain()
      tone.frequency.setValueAtTime(784, at)
      tone.frequency.setValueAtTime(1047, at + 0.11)
      gain.gain.setValueAtTime(0.042, at)
      gain.gain.exponentialRampToValueAtTime(0.001, at + 0.4)
      tone.connect(gain).connect(audio.destination)
      tone.start(at)
      tone.stop(at + 0.41)
    }
    day = s.day
    made = n
  }
}

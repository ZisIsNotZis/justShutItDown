// Each client watches the shop clock. A box put back by hand has no inbound leg.
export const deliveries = [
  {
    site: '收茶',
    caption: '茶包到收茶台',
    stock: (s) => s.leaves,
    ready: (s) => s.leaves.eta === 0,
    notes: [659, 988],
    light: [-1.52, 0.817, 2.903, 0.54],
  },
  {
    site: '收奶',
    caption: '鲜奶到台下冷柜',
    stock: (s) => s.dairy,
    ready: (s) => s.dairy.dock.length > 0,
    notes: [880, 659, 880],
    light: [-1.52, 0.55, 2.783, 0.36],
  },
  {
    site: '收货',
    caption: '瓜箱到后门',
    stock: (s) => s.supply,
    ready: (s) => s.supply.eta === 0,
    notes: [392, 262],
    light: [-3.82, 1.84, 3.46, 0.85],
  },
  {
    site: '收干珠',
    caption: '干珠到制冰机旁',
    stock: (s) => s.dry,
    ready: (s) => s.dry.eta === 0,
    notes: [494, 494, 740],
    light: [-2.055, 0.762, 2.91, 0.315],
  },
  {
    site: '收杯',
    caption: '空杯到收茶台上层',
    stock: (s) => s.cupDock,
    ready: (s) => !!s.cupDock?.packs && !s.cupDock.eta,
    notes: [784, 1047, 784],
    light: [-1.52, 1.12, 2.903, 0.51],
  },
  {
    site: '收袋',
    caption: '预付袋到收杯架上方',
    stock: (s) => s.bagDock,
    ready: (s) => !!s.bagDock?.left && !s.bagDock.eta,
    notes: [659, 784, 1047],
    light: [-1.52, 1.65, 2.903, 0.51],
  },
  {
    site: '取小瓜',
    caption: '小瓜到后门黄篮',
    stock: (s) => s.supply.mini,
    ready: (s) => s.supply.mini?.eta === 0,
    notes: [523, 392, 523],
    light: [-3.08, 1.643, 3.015, 0.39],
  },
]

export function deliveryChime(audio, notes, start = audio.currentTime) {
  for (const [i, hz] of notes.entries()) {
    const t = start + i * 0.108
    const tone = audio.createOscillator(),
      amp = audio.createGain()
    tone.frequency.value = hz
    amp.gain.setValueAtTime(0, t)
    amp.gain.linearRampToValueAtTime(0.09, t + 0.008)
    amp.gain.exponentialRampToValueAtTime(0.0001, t + 0.25)
    tone.connect(amp).connect(audio.destination)
    tone.start(t)
    tone.stop(t + 0.26)
  }
  return start + notes.length * 0.108 + 0.09
}

export function deliveryView(box) {
  const readers = deliveries.map((d) => {
    const [x, y, z, w] = d.light
    const housing = box(x, y, z, w, 0.048, 0.028, 0x193738, d.site)
    const strip = box(
      x,
      y,
      z - 0.016,
      w - 0.028,
      0.026,
      0.008,
      0x182c30,
      d.site,
    )
    return { d, housing, strip, waiting: false, until: 0, state: null }
  })
  let day,
    next = 0
  return (s, audio, active) => {
    const enabled = !!s.rack && active && s.phase !== 'closed'
    let caption = ''
    for (const reader of readers) {
      const { d, housing, strip } = reader
      const ready = d.ready(s),
        waiting = d.stock(s)?.eta > 0
      housing.visible = strip.visible = !!s.rack
      if (!enabled || s.day !== day || !ready) reader.until = 0
      else if (reader.waiting) {
        reader.until = s.time + 3
        if (audio)
          next = deliveryChime(
            audio,
            d.notes,
            Math.max(audio.currentTime, next),
          )
      }
      reader.waiting = enabled && waiting
      if (reader.until > s.time)
        caption += (caption ? ' · ' : '到货铃  ') + d.caption
      const state = ready ? 0x25e596 : waiting ? 0xff8b14 : 0
      if (reader.state !== state) {
        strip.material.emissive.setHex(state)
        reader.state = state
      }
    }
    day = s.day
    return caption ? caption + '\n' : ''
  }
}

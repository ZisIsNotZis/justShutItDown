import * as T from 'three'
import { cardText, clips, dock, pageOf, pages } from './handbook.js'

export function pageMaterial() {
  const canvas = document.createElement('canvas')
  canvas.width = 640
  canvas.height = 840
  const g = canvas.getContext('2d')
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const material = new T.MeshBasicMaterial({ map })
  const ink = '#173e39',
    red = '#aa361e',
    gold = '#ffd46b'
  function rect(x, y, w, h, color) {
    g.fillStyle = color
    g.fillRect(x, y, w, h)
  }
  function text(str, x, y, size, color = ink, max = 554) {
    g.fillStyle = color
    g.font = '900 ' + size + 'px sans-serif'
    g.fillText(str, x, y, max)
  }
  function update(key, note) {
    const [title, measure, steps, tip] = cardText(key)
    rect(0, 0, 640, 840, '#fff6d8')
    rect(0, 0, 640, 106, ink)
    if (note) {
      rect(0, 0, 640, 106, red)
      text('抄签  ' + note, 26, 73, 42, '#fff6d8', 588)
    } else {
      text('一 口 瓜 田    /    值 班 手 册', 36, 78, 32, gold, 418)
      text(
        String(pages.indexOf(key) + 1).padStart(2, '0') + ' / ' + pages.length,
        476,
        78,
        32,
        '#fff8df',
        140,
      )
    }
    text(title, 30, 190, 68)
    rect(26, 218, 588, 86, gold)
    text(measure, 46, 278, 47, red)
    steps.forEach((line, i) => {
      const y = 370 + i * 78
      rect(32, y - 34, 40, 40, ink)
      text(String(i + 1), 42, y - 2, 28, '#fff8df')
      text(line, 89, y, 42, ink, 522)
      rect(30, y + 22, 580, 2, '#d7cdb3')
    })
    text(tip, 34, 781, 35, red)
    map.needsUpdate = true
  }
  return { material, update }
}

export function bookModel(parent, box, round, material) {
  const group = new T.Group()
  parent.add(group)
  box(0, 0, 0, 0.276, 0.36, 0.012, 0xab4627, null, group)
  box(0.002, 0.001, 0.008, 0.261, 0.343, 0.009, 0xe2c692, null, group)
  const page = new T.Mesh(new T.PlaneGeometry(0.256, 0.336), material)
  page.position.z = 0.013
  group.add(page)
  for (let i = -2; i <= 2; i++)
    round(
      i * 0.048,
      0.171,
      0.008,
      0.004,
      0.032,
      0xf5c761,
      null,
      group,
    ).rotation.x = 0.67
  return group
}

export function handbookView(scene, cam, box, round, sign) {
  const sheet = pageMaterial()
  const racks = Object.entries(clips).map(([id, [x, y, z]]) => {
    const rear = z > 1,
      dir = rear ? -1 : 1
    box(x, y, z - dir * 0.027, 0.316, 0.399, 0.025, 0x0e5245, id)
    const tab = sign(
      id + ' · 配方册',
      x,
      y + 0.239,
      z,
      0.42,
      0.083,
      '#a33721',
      '#fff6cb',
      id,
    )
    if (rear) tab.rotation.y = Math.PI
    const hook = sign(
      '点此挂回',
      x,
      y,
      z - dir * 0.011,
      0.27,
      0.078,
      '#0e5245',
      '#ffdf81',
      id,
    )
    if (rear) hook.rotation.y = Math.PI
    const book = bookModel(scene, box, round, sheet.material)
    book.position.set(x, y, z)
    book.rotation.y = rear ? Math.PI : 0
    return { id, book, hook }
  })
  // Read the same painted page at arm's length without changing who holds it.
  const detail = sheet.material.map.image
  detail.id = 'page-detail'
  detail.style.cssText =
    'display:none;pointer-events:none;position:fixed;right:5vw;top:21vh;width:min(37vw,42vh);box-shadow:0 6px 24px #3218;border:4px solid #ab4627'
  document.body.append(detail)
  let focus = 0
  const held = bookModel(cam, box, round, sheet.material)
  const handle = round(0, -0.213, 0, 0.022, 0.14, 0x9b411e, null, held)
  let last,
    lastNote,
    turn = 0
  return (s, dt, target) => {
    const key = pageOf(s)
    const note = s.handbook?.note
    if (last !== key || lastNote !== note) {
      lastNote = note
      sheet.update(key, note)
      turn = last?.length ? 1 : 0
      last = key
    }
    turn = Math.max(0, turn - dt * 6)
    const swing = Math.sin(turn * Math.PI)
    const station = dock(s)
    focus = station && target === station ? focus + dt : 0
    const visible = focus >= 0.16
    if (visible !== (detail.style.display === 'block'))
      detail.style.display = visible ? 'block' : 'none'
    for (const { id, book, hook } of racks) {
      book.visible = id === station
      hook.visible = !book.visible
      book.rotation.x = (id === '前台夹' ? 1 : -1) * swing * 0.08
    }
    const h = s.hands.findIndex((c) => c?.tool === '配方册')
    held.visible = h >= 0
    if (h < 0) return
    const side = h ? 1 : -1
    const scale = Math.min(1, cam.aspect / 0.99)
    held.scale.setScalar(scale)
    held.position.set(side * Math.min(0.262, cam.aspect * 0.164), -0.092, -0.54)
    held.rotation.set(
      -0.08,
      side * (-0.16 + 0.1 * swing),
      side * (0.018 + 0.03 * swing),
    )
    handle.position.x = side * 0.067
    return held
  }
}

export function paperSound(audio) {
  if (!audio) return
  const buffer = audio.createBuffer(
    1,
    Math.floor(audio.sampleRate * 0.16),
    audio.sampleRate,
  )
  const samples = buffer.getChannelData(0)
  for (let i = 0; i < samples.length; i++) {
    const t = i / samples.length
    samples[i] =
      (Math.random() - 0.5) *
      Math.sin(t * Math.PI) *
      (0.6 + 0.4 * Math.sin(t * 10))
  }
  const source = audio.createBufferSource(),
    filter = audio.createBiquadFilter(),
    gain = audio.createGain()
  source.buffer = buffer
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(1750, audio.currentTime)
  filter.frequency.linearRampToValueAtTime(4600, audio.currentTime + 0.16)
  gain.gain.value = 0.18
  source.connect(filter).connect(gain).connect(audio.destination)
  source.start()
}

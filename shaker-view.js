import { filmRoll, foil } from './film-view.js'
import { filmSeconds, rollSize, rollPlaces, spareRolls } from './film.js'
import { stationPoint } from './layout.js'
import { feedSize, feedName, feedPrice, pressSeconds } from './lid-feed.js'
import * as T from 'three'

import { pads } from './prep.js'
import { shakerLight, shakerPads, shakerPrice, shakerHeight } from './shaker.js'

function beat(audio, frequency, done, delay = 0) {
  if (!audio) return
  const osc = audio.createOscillator(),
    gain = audio.createGain(),
    t = audio.currentTime + delay
  const length = done ? 0.23 : 0.093
  osc.type = done ? 'sine' : 'triangle'
  osc.frequency.setValueAtTime(frequency, t)
  if (!done) osc.frequency.exponentialRampToValueAtTime(68, t + length)
  gain.gain.setValueAtTime(done ? 0.04 : 0.075, t)
  gain.gain.exponentialRampToValueAtTime(0.001, t + length)
  osc.connect(gain).connect(audio.destination)
  osc.start()
  osc.stop(t + length)
}
function pressHead(scene, box, round, sign, i, x, z) {
  const id = feedName(i)
  const frame = new T.Group()
  scene.add(frame)
  const ink = 0x124744,
    red = 0xe3562a,
    steel = 0xc5dcd0
  const plaques = [
    ['缺盖', '#b63822'],
    ['余一', '#925600'],
    ['盖仓', '#07564a'],
    ['封膜', '#006b75'],
    ['余膜少', '#a35713'],
    ['膜尽', '#b63822'],
    ['换膜中', '#006b75'],
  ].map(([label, bg]) =>
    sign(id[0] + label, x, 1.552, z + 0.138, 0.263, 0.076, bg, '#fff4c3', id),
  )
  box(x, 1.55, z, 0.289, 0.093, 0.269, ink, id, frame)
  for (const side of [-1, 1]) {
    box(
      x + side * 0.131,
      1.324,
      z - 0.095,
      0.023,
      0.373,
      0.038,
      steel,
      i,
      frame,
    )
    box(x + side * 0.124, 1.684, z, 0.018, 0.195, 0.045, ink, id, frame)
  }
  const caps = Array.from({ length: feedSize }, (_, k) =>
    round(x, 1.615 + k * 0.03, z, 0.11, 0.022, 0xffefc8, id, frame),
  )
  const spool = filmRoll(frame, round, x, 1.697, z, true)
  const strip = box(x, 1.61, z + 0.085, 0.197, 0.16, 0.003, foil, null, frame)
  const piston = round(x, 1.48, z, 0.043, 0.1, steel, id, frame)
  const face = round(x, 1.449, z, 0.103, 0.033, red, id, frame)
  const crown = round(x, 1.42, z, 0.107, 0.022, 0xffefc8, null, frame)
  const lamp = box(x, 1.598, z + 0.136, 0.203, 0.014, 0.008, ink, id, frame)
  let wasDown = false,
    previousCount
  return (s, job, audio) => {
    const feed = s.shaker?.feed
    const film = feed?.film?.[i] && feed[i] > 0
    frame.visible = !!feed
    const loading = s.staff?.task === '换卷膜' && s.staff.target === id
    let plaque = feed ? Math.min(2, feed[i]) : 0
    if (feed?.film?.[i])
      plaque = film ? (feed[i] <= 3 ? 4 : 3) : loading ? 6 : 5
    plaques.forEach((m, k) => (m.visible = !!feed && k === plaque))
    if (previousCount > 0 && feed?.[i] === 0 && job?.press) {
      const tone = i === 11 ? 620 : 840
      beat(audio, tone, true)
      beat(audio, tone * 0.65, true, 0.14)
    }
    previousCount = feed?.[i]
    if (!feed) {
      wasDown = false
      return
    }
    caps.forEach((m, k) => (m.visible = !film && k < feed[i]))
    const t = job?.press
      ? Math.min(
          1,
          (s.time - job.start) / (job.film ? filmSeconds : pressSeconds),
        )
      : 0
    spool.show(
      feed.film?.[i] ? feed[i] + (job?.film ? 1 - t : 0) : null,
      (rollSize - feed[i] - (job?.film ? 1 - t : 0)) * 2,
    )
    strip.visible = !!(film || job?.film)
    strip.scale.y = 0.7 + Math.min(1, t * 3) * 0.35
    crown.scale.y = job?.film ? 0.14 : 1
    crown.material.color.setHex(job?.film ? foil : 0xffefc8)
    const down = t > 0.66
    if (down && !wasDown) beat(audio, 132, false)
    wasDown = down
    const p = Math.min(
      1,
      Math.max(0, (t - 0.12) / 0.54),
      Math.max(0, (1 - t) / 0.22),
    )
    const drop = 0.177 * p * p * (3 - 2 * p)
    piston.position.y = 1.48 - drop / 2
    piston.scale.y = 1 + drop / 0.1
    face.position.y = 1.449 - drop
    crown.visible = !!job?.press
    crown.position.y = down ? 1.243 : 1.42 - drop
    lamp.material.emissive.set(
      feed.paused
        ? 0x212625
        : feed[i] === 1
          ? 0xff9700
          : feed[i]
            ? 0x00bc75
            : 0xec3510,
    )
  }
}
export function shakerView(scene, box, round, sign, padModels) {
  const tag = (text, bg) =>
    sign(text, 0.69, 0.69, 0.615, 0.65, 0.155, bg, '#fff8d9', '摇茶机')
  const offer = tag('双头摇茶 ¥' + shakerPrice, '#ad4126')
  const installed = tag('即摇 · 右键换预订', '#174940')
  const booking = tag('预订 · 提前16秒摇', '#105898')
  // With the towers installed the clamp can hide both rear rack signs.
  // Expose its front lip only while the lid rack actually sits behind it.
  const rackLip = sign(
    '封杯 · 取五盖',
    1.72,
    0.811,
    0.624,
    0.44,
    0.103,
    '#ffd162',
    '#163d33',
    '封杯',
  )
  const rackBase = box(1.72, 0.811, 0.601, 0.47, 0.128, 0.04, 0x174940, '封杯')
  const add = sign(
    '加装压盖 ¥' + feedPrice,
    1.88,
    0.49,
    0.616,
    0.45,
    0.132,
    '#aa3925',
    '#ffefb9',
    '装压盖',
  )
  const log = sign(
    '压盖开 · 可改封膜',
    1.88,
    0.49,
    0.616,
    0.45,
    0.132,
    '#134644',
    '#ffefb9',
    '压盖开关',
  )
  const filmKey = sign(
    '左停机 · 右取膜',
    1.88,
    0.49,
    0.616,
    0.45,
    0.132,
    '#006478',
    '#fff8dc',
    '压盖开关',
  )
  const spares = Array.from({ length: rollPlaces }, (_, i) =>
    filmRoll(scene, round, 1.766 + (i % 2) * 0.228, 0.126 + Math.floor(i / 2) * 0.19, 0.535, true, '卷膜架'))
  const shelves = [0.03, 0.22].map(y =>
    box(1.88, y, 0.535, 0.466, 0.012, 0.186, 0x134644))
  const paused = sign(
    '压盖停 · 点我恢复',
    1.88,
    0.49,
    0.616,
    0.45,
    0.132,
    '#a73318',
    '#ffefb9',
    '压盖开关',
  )
  const frame = new T.Group()
  scene.add(frame)
  const ink = 0x143c39,
    steel = 0xd5e2d9,
    yellow = 0xffad32
  const stations = shakerPads.map((i, j) => {
    const [x, z] = pads[i]
    box(x, 0.934, z, 0.302, 0.037, 0.292, ink, i, frame)
    const light = box(x, 0.935, z + 0.149, 0.218, 0.025, 0.011, ink, i, frame)
    const guides = [-1, 1].map((side) => {
      box(
        x + side * 0.137,
        1.058,
        z - 0.052,
        0.026,
        0.229,
        0.039,
        steel,
        i,
        frame,
      )
      const block = box(
        x + side * 0.137,
        1.04,
        z - 0.052,
        0.038,
        0.067,
        0.054,
        ink,
        i,
        frame,
      )
      const grip = box(x, 1.04, z, 0.024, 0.073, 0.127, yellow, i, frame)
      return (lift, active) => {
        grip.position.x = x + side * (active ? 0.108 : 0.131)
        grip.position.y = block.position.y = 1.04 + lift
      }
    })
    const head = pressHead(scene, box, round, sign, i, x, z)
    let last = null,
      priorLight
    return (s, audio) => {
      const job = s.shaker?.jobs[i]
      head(s, job, audio)
      if (!s.shaker) {
        priorLight = last = null
        return
      }
      const lift = shakerHeight(s, i)
      padModels[i].position.y = 0.938 + lift
      guides.forEach((update) => update(lift, !!job))
      const state = shakerLight(s, i)
      if (state !== priorLight) {
        if (state === 'thin' && priorLight === 'ready') {
          beat(audio, 640 + j * 100, true)
          beat(audio, 320 + j * 50, true, 0.14)
        }
        priorLight = state
      }
      const waiting = state === 'waiting'
      const blink = state === 'thin' && s.time % 0.6 < 0.25
      const warn = state === 'flat' || state === 'reject'
      const done = state === 'ready'
      light.material.color.set(
        waiting
          ? 0x55cfff
          : warn
            ? 0xfa3926
            : job || blink
              ? yellow
              : done
                ? 0x28ff92
                : 0x699da1,
      )
      light.material.emissive.set(
        waiting
          ? 0x0065ff
          : warn
            ? 0xb5170a
            : job || blink
              ? 0x9e5100
              : done
                ? 0x00a653
                : 0x122924,
      )
      if (job && !job.press && last !== job.done)
        beat(audio, 190 + 35 * j, false)
      if (!job && last != null) beat(audio, waiting ? 420 : 760 + j * 210, true)
      last = job?.press ? -1 : (job?.done ?? null)
    }
  })
  return (s, audio, peerStation) => {
    offer.visible = !s.shaker
    frame.visible = !!s.shaker
    installed.visible = !!s.shaker && !s.shaker.booking
    booking.visible = !!s.shaker?.booking
    rackBase.position.x = rackLip.position.x = stationPoint(s, '封杯')[0]
    rackLip.visible = rackBase.visible =
      !!s.shaker?.feed &&
      s.layout.封杯 === '右二' &&
      s.moving !== '封杯' &&
      peerStation !== '封杯'
    add.visible = !!s.shaker && !s.shaker.feed
    paused.visible = !!s.shaker?.feed?.paused
    filmKey.visible = !!s.shaker?.feed?.film && !paused.visible
    log.visible = !!s.shaker?.feed && !paused.visible && !filmKey.visible
    const film = s.shaker?.feed?.film
    for (const shelf of shelves) shelf.visible = !!film
    spares.forEach((roll, i) => roll.show(i < spareRolls(film) ? rollSize : null))
    stations.forEach((update) => update(s, audio))
  }
}

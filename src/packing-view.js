import {coverShape,foil} from './film-view.js'
import { pressPose, snapLid } from './lid-motion.js'
import { linerTicket } from './cold-liner.js'
import { bagReadings } from './order-finder.js'
import { earlyHandoff } from './rush-bag.js'
import { bagsLeft, bagCapacity } from './bag-stock.js'
import { reach as passReach } from './handoff.js'
import { sealStations, canSeal } from './bag-seal.js'
import {
  strawStock,
  strawPack,
  strawStations,
  strawOrder,
  missingStraws,
} from './straws.js'
import { stationAudio } from './station-audio.js'
import {
  bagScalePrice,
  weightHold,
  weightText,
  removalDisplay,
} from './bag-scale.js'
import { recipe } from './drinks.js'
import { bagBand, strawSleeve, bagFrame, packedColor } from './takeaway.js'
import { pockets, pocketIndex } from './bag-pocket.js'
import { schedule, bulk, checkCue } from './pickup.js'
import * as T from 'three'
import {
  handPick,
  signPocket,
  replacePocket,
  reheatPocket,
  refreshPocket,
  returnedPocket,
  foamRisk,
  capacity,
  bays,
  flagged,
  openerPrice,
  sleeveSize,
} from './packing.js'
import { foamDepth } from './drinks.js'
import { sticker, lidNumber, bagSlip } from './paper.js'
export function foldedBags(parent, box, x, y, z) {
  const stack = new T.Group()
  parent.add(stack)
  stack.position.set(x, y, z)
  stack.rotation.x = 0.18
  for (let i = 0; i < sleeveSize; i++)
    box(
      0,
      i * 0.008,
      0,
      0.29,
      0.007,
      0.14,
      i % 2 ? 0xe3ab60 : 0xffdf95,
      null,
      stack,
    )
  const band = box(0, 0.037, 0, 0.063, 0.086, 0.148, 0x12806a, null, stack)
  const draw = (item, wrist) => {
    if (wrist) stack.position.set(wrist.x, wrist.y - 0.064, wrist.z - 0.024)
    else stack.position.set(x, y, z)
    stack.visible = item?.tool === '袋摞'
    if (stack.visible) {
      stack.scale.y = item.count / sleeveSize
      band.material.color.setHex(item.paid ? 0x3574d3 : 0x12806a)
    }
  }
  draw.model = stack
  return draw
}
// The counter, the worker and the coworker see the same pockets and seals.
export function packedBag(bag, box, round, lids) {
  const liner = bagFrame(bag, box)
  const slip = bagSlip(bag)
  const band = bagBand(bag, box)
  const straws = strawSleeve(bag, box)
  const slots = Array.from({ length: capacity }, (_, i) => {
    const g = new T.Group()
    bag.add(g)
    g.position.set(pockets[i].x, 0, pockets[i].z)
    const cup = round(0, 0.156, 0, 0.099, 0.283, 0xd8755d, null, g)
    const lid = snapLid(round(0, 0.301, 0, 0.108, 0.023, 0xfff5de, null, g))
    const froth = round(0, 0, 0, 0.1, 0.04, 0xffefc4, null, g)
    lids?.push(lid)
    const number = lidNumber(lid, 0.012)
    const show = sticker(g, 0, 0.223, 0.102, 0.144)
    return (s, c, held) => {
      g.visible = !!c
      if (!c) return
      show(c.label)
      number(c.label)
      if (!lids) pressPose(lid, c, s.time, 0.301)
      const depth = foamDepth(c, s.time)
      froth.visible = depth > 0
      froth.scale.y = depth / 0.04
      froth.position.y = 0.244 + depth / 2
      cup.scale.y = depth || recipe(c.label)?.foam ? 0.229 / 0.283 : 1
      cup.position.y = 0.0145 + 0.1415 * cup.scale.y
      cup.material.color.set(
        c.fruit
          ? packedColor.fruit
          : c.milk
            ? packedColor.milk
            : packedColor.tea,
      )
      coverShape(lid,c,0xfff5de)
      lid.material.color.set(
        flagged(s, c) ? 0xb6382d : held ? 0xff9117 : c.film?foil:0xfff5de,
      )
    }
  })
  return (s, item, moves) => {
    bag.visible = item?.tool === '打包袋'
    if (!bag.visible) return
    slip(item)
    liner(item.coldUntil, s.time)
    band(item.sealed)
    straws(item.straws, item.strawAt == null ? 1 : s.time - item.strawAt)
    slots.forEach((draw, i) => {
      const cup = item.cups[pocketIndex(item, i)]
      draw(
        s,
        cup && moves?.some((m) => m?.cup === cup) ? null : cup,
        item.readings?.some((r) => r.held && r.n === cup?.label.n),
      )
    })
  }
}
export function packingView(scene, cam, box, round, sign) {
  const paper = 0xf6d191,
    green = 0x0d6653
  box(2.39, 0.712, 0.58, 0.438, 0.235, 0.117, green, '打包袋')
  const folds = Array.from({ length: bagCapacity }, (_, i) =>
    box(
      2.39,
      0.792 + i * 0.004,
      0.607,
      0.378,
      0.0036,
      0.083,
      i % 2 ? paper : 0xd39b60,
      '打包袋',
    ),
  )
  sign(
    '四杯袋 ¥0.25',
    2.39,
    0.72,
    0.643,
    0.408,
    0.125,
    '#ffda83',
    '#143e33',
    '打包袋',
  )
  const supply = sign(
    '取还整摞袋 ×10',
    2.39,
    0.495,
    0.643,
    0.51,
    0.146,
    '#146854',
    '#fff6d4',
    '整摞袋',
  )
  const magazines = []
  for (const [id, { x, z, bay }] of Object.entries(strawStations)) {
    box(x, 0.622, z - 0.068, 0.43, 0.112, 0.12, 0x944322, id)
    const tag = sign(
      id + ' ↑',
      x,
      0.622,
      z,
      0.407,
      0.106,
      '#f59336',
      '#351709',
      id,
    )
    const tips = Array.from({ length: strawPack }, (_, i) =>
      box(
        x - 0.18 + i * 0.04,
        0.686,
        z - 0.011,
        0.024,
        0.016,
        0.022,
        i % 2 ? 0xffdd83 : 0xfff9e6,
        id,
      ),
    )
    magazines.push((s) => {
      const n = strawStock(s, bay)
      tag.showStock(n)
      tips.forEach((tip, i) => (tip.visible = i < n))
    })
  }
  const scaleTag = sign(
    '甲乙复秤 ¥' + bagScalePrice,
    3.745,
    0.871,
    0.644,
    0.81,
    0.112,
    '#284861',
    '#fff5bd',
    '取餐复秤',
  )
  const scales = Object.values(bays).map((x) =>
    sign(
      '逐杯称重',
      x,
      0.871,
      0.645,
      0.492,
      0.112,
      '#113d38',
      '#8ef7ca',
      '取餐复秤',
    ),
  )
  let scaleBus
  function updateScale(screen, item, audio, s, focus) {
    const count = item?.readings?.filter((r) => r.held).length ?? 0
    if (audio && count > screen.heldCount) {
      scaleBus ??= stationAudio(audio)
      scaleBus.locate(cam, screen.position.x, screen.position.z)
      for (let i = 0; i < 2; i++) {
        const osc = audio.createOscillator(),
          amp = audio.createGain(),
          t = audio.currentTime + 0.13 * i
        osc.frequency.value = 690
        amp.gain.setValueAtTime(0.001, t)
        amp.gain.exponentialRampToValueAtTime(0.075, t + 0.006)
        amp.gain.exponentialRampToValueAtTime(0.001, t + 0.1)
        osc.connect(amp).connect(scaleBus.input)
        osc.start(t)
        osc.stop(t + 0.11)
      }
    }
    screen.heldCount = count
    const hold = weightHold(item)
    const last = hold ?? item?.readings?.at(-1)
    const removed = hold ? null : removalDisplay(s, item)
    const matching = bagReadings(item, focus).length
    const text =
      removed ??
      (hold
        ? weightText(hold)
        : last
          ? last.n + '号 ' + last.grams + 'g'
          : item?.cups.length
            ? (item.slip?.length ? '袋签 ' + item.slip.join('、') : '整袋未称')
            : '逐杯称重')
    const warning = removed ? item.removed.held : !!hold
    const key = [text, matching, warning].join('/')
    if (screen.caption === key) return
    screen.caption = key
    const map = screen.material.map,
      canvas = map.image,
      ctx = canvas.getContext('2d')
    ctx.fillStyle = warning ? '#ffa32e' : '#113d38'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    if (matching) {
      ctx.fillStyle = '#ffdc36'
      const stripe = Math.round(canvas.width * 0.03)
      for (const x of [0, canvas.width - stripe])
        ctx.fillRect(x, 0, stripe, canvas.height)
    }
    ctx.fillStyle = warning ? '#341903' : '#8ef7ca'
    ctx.fillText(text, canvas.width / 2, canvas.height / 2, canvas.width * 0.93)
    map.needsUpdate = true
  }
  const priceTag = sign(
    '撑袋架 ¥' + openerPrice,
    3.745,
    0.194,
    0.639,
    0.64,
    0.157,
    '#973a26',
    '#fff6d4',
    '撑袋架',
  )
  const feed = sign(
    '装袋摞',
    3.46,
    0.194,
    0.65,
    0.34,
    0.145,
    '#145a51',
    '#fff6d4',
    '撑袋架',
  )
  const autoFeed = sign(
    '阿满补袋',
    3.46,
    0.194,
    0.65,
    0.34,
    0.145,
    '#ffda83',
    '#143e33',
    '撑袋架',
  )
  const rack = box(3.745, 0.194, 0.58, 1.04, 0.19, 0.115, 0x163837, '撑袋架')
  const stack = Array.from({ length: sleeveSize }, (_, i) =>
    box(3.71 + i * 0.052, 0.194, 0.645, 0.044, 0.12, 0.022, 0xffda84, '撑袋架'),
  )
  const stacks = [-1, 1].map((side) =>
    foldedBags(cam, box, 0.28 * side, -0.245, -0.66),
  )
  const lids = { 甲位: [], 乙位: [] }
  const halo = new T.Mesh(
    new T.RingGeometry(0.086, 0.109, 36),
    new T.MeshBasicMaterial({ color: 0x08f8df, side: T.DoubleSide }),
  )
  halo.rotation.x = -Math.PI / 2
  halo.visible = false
  scene.add(halo)
  function select(s, id, probe) {
    halo.visible = false
    if (!Object.hasOwn(lids, id) || !s.bays[id] || !s.hands.includes(null))
      return
    const hit = probe
      .intersectObjects(lids[id], false)
      .find((hit) => hit.object.parent.visible)
    const slot = hit
      ? lids[id].indexOf(hit.object)
      : signPocket(s, id)?.slot
    if (slot == null || !lids[id][slot].parent.visible) return
    const cup = s.bays[id].cups[pocketIndex(s.bays[id], slot)]
    if (!cup) return
    lids[id][slot].getWorldPosition(halo.position)
    halo.position.y += 0.014
    halo.visible = true
    return {
      action: '抽' + id + slot,
      number: cup.label.n,
      red: flagged(s, cup),
    }
  }
  function makeBag(side, id) {
    const bag = new T.Group()
    let lamp, hit, arms, plaque, lastCaption
    if (id) {
      const x = bays[id]
      arms = [-1, 1].map((side) => {
        const arm = new T.Group()
        scene.add(arm)
        arm.position.set(x + side * 0.255, 0.96, 0.075)
        box(0, 0.09, 0, 0.024, 0.18, 0.3, 0xe7b13e, null, arm)
        box(0, 0.191, 0, 0.032, 0.035, 0.32, green, null, arm)
        return arm
      })
      lamp = box(x, 0.956, 0.348, 0.46, 0.024, 0.018, green)
      scene.add(bag)
      bag.position.set(x, 0.96, 0.075)
      box(x, 0.94, 0.075, 0.53, 0.04, 0.53, green, id)
      plaque = sign(
        id + ' · 取放袋',
        x,
        1.002,
        0.367,
        0.465,
        0.096,
        '#115353',
        '#fff7d1',
        id,
      )
      hit = box(0, 0.22, 0, 0.48, 0.445, 0.48, paper, id, bag)
      hit.material.colorWrite = hit.material.depthWrite = false
    } else {
      cam.add(bag)
      bag.position.set(side * 0.353, -0.477, -0.796)
      bag.rotation.x = 0.31
    }
    const seal = id && sealStations[id + '封袋']
    const strip =
      seal &&
      sign(
        '压封签',
        seal.x,
        seal.y,
        seal.z,
        0.31,
        0.091,
        '#ffd462',
        '#641507',
        id + '封袋',
      )
    const drawBag = packedBag(bag, box, round, lids[id])
    const next = !id && halo.clone()
    if (!id) {
      handles.push(bag)
      bag.add(next)
    }
    return (s, item, jobs, moves) => {
      drawBag(s, item, moves)
      if (!id) {
        const h = side > 0 ? 1 : 0
        const t = passReach(s, h, true)
        next.visible = false
        if (
          bag.visible &&
          !s.hands[1 - h] &&
          !s.clean.hands.some(Boolean) &&
          !moves?.[1 - h] &&
          !earlyHandoff(s, item)
        ) {
          const pick = handPick(s, item)
          if (pick) {
            const p = pockets[pick.slot]
            next.position.set(p.x, 0.316, p.z)
            next.visible = true
          }
        }
        bag.position.set(
          side * (0.353 - (s.hands[side > 0 ? 0 : 1] ? 0 : 0.128 * t)),
          -0.477 + 0.052 * t,
          -0.796 - 0.14 * t,
        )
      }
      if (strip) strip.visible = !!canSeal(s, item)
      if (lamp) {
        const t =
          item?.openedAt == null
            ? 1
            : Math.min(1, (s.time - item.openedAt) / 0.2)
        arms.forEach((arm, i) => {
          arm.visible = !!s.opener
          arm.scale.y = item?.openedAt != null ? 0.42 + 0.58 * t : 0.42
          arm.position.x =
            bays[id] + (i ? 1 : -1) * (0.255 + 0.028 * Math.sin(t * Math.PI))
        })
        bag.scale.z = 0.68 + 0.32 * t
        const order = item?.cups.length
          ? s.book.queue.find((o) => o.id === item.cups[0].label.id)
          : null
        const hold = weightHold(item)
        const retry = item?.problem && returnedPocket(s,id)
        const bad = item?.problem || item?.cups.some((c) => flagged(s, c))
        const job = jobs.find((j) => j.key === id)
        const shortLife = replacePocket(s, id, jobs)
        const refresh = !shortLife && job && refreshPocket(s,id,jobs)
        const flat = !shortLife && job && foamRisk(item, job.at)
        const rush = earlyHandoff(s, item)
        const cold = item && reheatPocket(s, id, jobs)
        const risk = shortLife || flat || rush || cold
        const arrival = order?.riderAt ?? order?.pickupAt
        const ready = job
          ? job.start <= s.time
          : arrival != null &&
            s.time >= arrival &&
            item.cups.length === order.left
        const shortage = strawOrder(s, item)
        const reserved = linerTicket(s, item)
        const caption = shortLife ? '取' + shortLife.number + '号'
          : cold && order?.riderAt != null ? '回温' + cold.number + '号'
          : strip.visible
          ? '待封袋'
          : shortage
            ? '缺管 ×' + missingStraws(shortage, item)
            : item?.problem
              ? retry ? (retry.kind === 'heat' ? '回温' : '重摇') + retry.number + '号' : '查退袋'
              : bad
                ? '查红盖'
                : hold
                  ? '查' + hold.n + '号'
                  : rush
                    ? '先递 ' + rush.seconds + '秒'
                    : cold
                      ? '回温' + cold.number + '号'
                      : risk
                        ? flat
                          ? refresh ? '重摇' + refresh.number + '号' : '看泡' + flat.label.n + '号'
                          : '查余期'
                        : job
                          ? checkCue(job, s.time)
                          : reserved
                            ? '冰袋 #' + reserved.id
                            : '取放袋'
        if (lastCaption !== caption) {
          lastCaption = caption
          const map = plaque.material.map
          const canvas = map.image,
            ctx = canvas.getContext('2d')
          ctx.fillStyle =
            bad || shortage
              ? '#a53123'
              : hold
                ? '#a8480d'
                : risk
                  ? '#703692'
                  : job
                    ? '#ffd060'
                    : reserved
                      ? '#075882'
                      : '#115353'
          ctx.fillRect(0, 0, canvas.width, canvas.height)
          ctx.fillStyle = job && !bad && !risk ? '#402800' : '#fff7d1'
          ctx.fillText(
            id + ' · ' + caption,
            canvas.width / 2,
            canvas.height / 2,
            canvas.width * 0.92,
          )
          map.needsUpdate = true
        }
        lamp.material.color.set(
          !item
            ? green
            : bad || shortage
              ? 0xee3226
              : hold
                ? 0xff9117
                : risk
                  ? 0xcd57ff
                  : ready
                    ? 0xffc900
                    : 0x42e2c0,
        )
      }
      if (id) hit.visible = !!item
    }
  }
  const handles = []
  const hands = [-1, 1].map((side) => makeBag(side))
  const staged = Object.keys(bays).map((id) => [id, makeBag(0, id)])
  const canvas = document.createElement('canvas')
  canvas.width = 840
  canvas.height = 180
  const ctx = canvas.getContext('2d')
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const board = new T.Mesh(
    new T.PlaneGeometry(1.09, 0.234),
    new T.MeshBasicMaterial({ map }),
  )
  scene.add(board)
  board.position.set(3.745, 0.436, 0.626)
  let stamp
  function update(s, moves, audio, focus) {
    for (const draw of magazines) draw(s)
    scaleTag.visible = !s.bagScale
    scales.forEach((m, i) => {
      m.visible = !!s.bagScale
      if (m.visible) updateScale(m, s.bays[staged[i][0]], audio, s, focus)
    })
    priceTag.visible = !s.opener
    folds.forEach((m, i) => (m.visible = i < bagsLeft(s)))
    rack.visible = supply.visible = !!s.opener
    feed.visible = !!s.opener && !(s.opener.restock && s.staff?.active)
    autoFeed.visible = !!s.opener?.restock && !!s.staff?.active
    stack.forEach((m, i) => {
      m.visible = i < s.opener?.left
      m.material.color.setHex(i < s.opener?.paid ? 0x55caff : 0xffda84)
    })
    stacks.forEach((draw, h) => draw(s.hands[h]))
    const jobs = schedule(s)
    const o = s.book.queue.find(bulk)
    board.visible = !!o
    if (o) {
      const info = Object.keys(bays)
        .map((key) => {
          const bag = s.bays[key]
          const job = jobs.find((j) => j.key === key)
          return (
            key +
            ' ' +
            (!bag
              ? '空'
              : weightHold(bag)
                ? '查重量'
                : bag.problem
                  ? '退袋'
                  : job
                    ? (job.order === o ? '' : '#' + job.order.id + ' ') +
                      checkCue(job, s.time)
                    : (bag.cups.length || 0) + ' 杯')
          )
        })
        .join('     ')
      const title =
        '#' +
        o.id +
        ' ' +
        o.guest +
        '  已取 ' +
        (o.qty - o.left) +
        ' / ' +
        o.qty +
        ' 杯'
      if (title + info !== stamp) {
        stamp = title + info
        ctx.fillStyle = '#113d3a'
        ctx.fillRect(0, 0, 840, 180)
        ctx.textAlign = 'center'
        ctx.font = 'bold 52px sans-serif'
        ctx.fillStyle = '#fff3d4'
        ctx.fillText(title, 420, 68, 800)
        ctx.font = 'bold 46px sans-serif'
        ctx.fillStyle = '#ffcd55'
        ctx.fillText(info, 420, 143, 800)
        map.needsUpdate = true
      }
    }
    hands.forEach((draw, i) => draw(s, s.hands[i], jobs, moves))
    staged.forEach(([id, draw]) => draw(s, s.bays[id], jobs, moves))
  }
  return { update, select, handles, folds: stacks.map((draw) => draw.model) }
}

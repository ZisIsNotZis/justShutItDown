import { portraitStudio, reaction } from './guest-portrait.js'
import {
  packedColor,
  bagFrame,
  strawSleeve,
  bagBand,
  passBag,
  walkDelay,
  transferTime,
} from './takeaway.js'
import { sticker, lidNumber } from './paper.js'
import { pockets, bays } from './bag-pocket.js'
import { counterCapacity } from './intake.js'
import { approachingGuest, walkInLead } from './orders.js'
import {
  queuePlaces as places,
  runnerPlaces,
  approachingRider,
  riderPose,
} from './street-path.js'
import * as T from 'three'
import {
  asking,
  sugarCup,
  teaSwap,
  wantsExtra,
  lastReply,
  streetQueue,
  relay,
  runnerTrips,
  approachingHelper,
  carriedOut,
  waited,
  collectionNotice,
  arrival,
} from './guests.js'

export function street(
  scene,
  box,
  round,
  sign,
  c = document.createElement('canvas'),
) {
  const ink = 0x203444,
    skin = 0xf5bc8a
  box(3.76, 0.4, -0.77, 1.47, 0.8, 0.12, ink)
  box(3.76, 2.96, -0.77, 1.47, 0.88, 0.12, 0xffedcc)
  box(3.76, 0.91, -0.76, 1.48, 0.07, 0.54, 0x316659)
  box(3.76, 2.48, -0.76, 1.48, 0.08, 0.32, 0x316659)
  box(3.09, 1.7, -0.77, 0.08, 1.6, 0.14, ink)
  sign(
    '当面递茶',
    3.58,
    1.066,
    -0.495,
    0.64,
    0.124,
    '#ffcc52',
    '#162e31',
    '窗口',
  )
  // Aim through the hatch at the guest, or use the sill sign.
  const hatch = box(3.77, 1.49, -0.535, 1.18, 0.67, 0.01, ink, '窗口')
  hatch.material.visible = false
  function receive(p, received, held, now) {
    p.take(received)
    if (received?.atWindow && now - received.at < (received.bag ? transferTime : 0.29)) {
      const hand = held?.find(
        (h) => h.id === received.id && (received.bag
          ? h.bag && received.caps.some(c => c?.n === h.n)
          : !h.bag && h.n === received.label?.n),
      )
      if (hand) p.origin = hand.point.clone()
    }
  }
  function passCup(p, age) {
    if (p.origin && !p.receipt?.bag) {
      const t = Math.min(1, age / 0.29)
      const pos = p.cup.position
      p.grip.worldToLocal(pos.copy(p.origin))
      pos.multiplyScalar(1 - t * t * (3 - 2 * t))
      pos.y += 0.19 * Math.sin(t * Math.PI)
      if (t === 1) {
        p.origin = null
        pos.set(0, 0, 0)
      }
    }
  }
  const portrait = portraitStudio(c)
  function person() {
    const g = new T.Group()
    scene.add(g)
    const part = (x, y, z, w, h, d, c, parent = g) =>
      box(x, y, z, w, h, d, c, null, parent)
    const shirt = part(0, 1.18, 0, 0.397, 0.56, 0.258, ink)
    const hair = part(0, 1.75, 0, 0.366, 0.108, 0.338, ink)
    const face = part(0, 1.562, 0, 0.33, 0.316, 0.296, skin)
    const brim = part(0, 1.711, 0.19, 0.38, 0.032, 0.144, ink)
    const bun = round(-0.127, 1.788, -0.13, 0.099, 0.164, ink, null, g)
    const helmet = round(0, 1.805, 0, 0.23, 0.15, 0xffb922, null, g)
    const badge = part(0.085, 1.226, 0.14, 0.091, 0.124, 0.018, 0xffeca7)
    const head = new T.Group()
    head.position.y = 1.42
    g.add(head)
    for (const piece of [hair, face, brim, bun, helmet])
      head.attach(piece)
    const arms = [],
      legs = []
    for (const side of [-1, 1]) {
      head.attach(part(side * 0.165, 1.547, 0, 0.049, 0.079, 0.06, skin))
      const hip = new T.Group(),
        knee = new T.Group()
      g.add(hip)
      hip.position.set(side * 0.103, 0.91, 0)
      hip.add(knee)
      knee.position.y = -0.425
      part(0, -0.21, 0, 0.165, 0.46, 0.199, ink, hip)
      part(0, -0.21, 0, 0.15, 0.44, 0.17, ink, knee)
      part(0, -0.417, 0.047, 0.18, 0.116, 0.286, 0xfff0db, knee)
      legs.push({ hip, knee })
      const a = new T.Group()
      g.add(a)
      a.position.set(side * 0.248, 1.362, 0)
      part(0, -0.13, 0, 0.105, 0.32, 0.165, ink, a)
      part(0, -0.344, 0.011, 0.098, 0.152, 0.114, skin, a)
      arms.push(a)
    }
    function makeGrip() {
      const grip = new T.Group(),
        cup = new T.Group(),
        bag = new T.Group()
      grip.position.set(0, -0.395, 0.027)
      cup.name = '窗口交杯'
      grip.add(cup, bag)
      const drink = round(0, 0, 0, 0.09, 0.25, 0xe14e42, null, cup)
      const pearls = round(0, -0.1, 0, 0.091, 0.043, 0x402524, null, cup)
      round(0, 0.132, 0, 0.098, 0.022, 0xfff4d5, null, cup)
      let showSticker, showCap
      bag.name = '取走的打包袋'
      const liner = bagFrame(bag, box, -0.453)
      const band = bagBand(bag, box, -0.453)
      const straws = strawSleeve(bag, box, -0.453)
      const packed = pockets.map(({ x, z }) => {
        const group = new T.Group()
        bag.add(group)
        const liquid = round(
          x,
          -0.24,
          z,
          0.099,
          0.12,
          packedColor.milk,
          null,
          group,
        )
        const lid = round(x, -0.152, z, 0.108, 0.023, 0xfff5de, null, group)
        part(x, -0.23, z + 0.1, 0.12, 0.07, 0.005, 0xfff4d5, group)
        let draw
        return {
          group,
          liquid,
          cap(label) {
            if (label) draw ??= lidNumber(lid, 0.013, c.cloneNode(false))
            draw?.(label)
          },
        }
      })
      grip.visible = false
      return {
        grip,
        cup,
        bag,
        take(d) {
          this.receipt = d
          this.origin = null
          cup.position.set(0, 0, 0)
          if (d && !d.bag) {
            showSticker ??= sticker(
              cup,
              0,
              0.018,
              0.092,
              0.144,
              c.cloneNode(false),
            )
            showSticker(d.label)
            const label = d.label?.qty > 1 ? d.label : null
            if (label) showCap ??= lidNumber(cup, 0.144, c.cloneNode(false))
            showCap?.(label)
          }
          grip.visible = !!d
          if (!d) return
          cup.visible = !d.bag
          bag.visible = !!d.bag
          straws(d.straws)
          band(d.sealed)
          liner(d.coldUntil, d.at)
          packed.forEach(({ group, liquid, cap }, i) => {
            cap(d.caps?.[i])
            const kind = d.contents ? d.contents[i] : i < d.bag ? 'tea' : null
            group.visible = !!kind
            if (kind) liquid.material.color.set(packedColor[kind])
          })
          pearls.visible = d.pearls
          drink.material.color.set(
            d.fruit
              ? d.milk
                ? 0xf5a093
                : 0xe04440
              : d.milk
                ? 0xe6c496
                : 0xd89338,
          )
        },
      }
    }
    const primary = makeGrip()
    const { grip } = primary
    return {
      ...primary,
      legs,
      receiveFirst(d, held, now, across = false) {
        if (!d) return
        if (!this.extra) {
          this.extra = makeGrip()
          this.extra.grip.position.x = across ? 0.036 : -0.084
          arms[0].add(this.extra.grip)
        }
        if (!this.extra.grip.visible) receive(this.extra, d, held, now)
        arms[0].rotation.x =
          -1.52 + Math.min(1, (now - d.at) * 1.9) * (d.bag ? 1.13 : 0.66)
        if (across) {
          // The runner stands just outside the left jamb. Reach across
          // the body so the second cup clears the post and stays upright.
          arms[0].rotation.set(-1.54, 0.98, 0, 'YXZ')
          this.extra.grip.quaternion.copy(arms[0].quaternion).invert()
        } else this.extra.grip.rotation.x = -arms[0].rotation.x
        if (d.bag) passBag(this.extra.grip, this.extra.bag, d.bay, now - d.at, this.extra.origin)
        else passCup(this.extra, now - d.at)
      },
      g,
      arms,
      express: portrait(face, shirt, arms),
      head,
      style(o) {
        this.extra?.take(null)
        head.rotation.set(0, 0, 0)
        this.express('wait', o)
        const key = o.guest
        const guard = key === '小区保安'
        helmet.visible = o.riderAt != null
        // Hold the bag on the window side, clear of the right jamb.
        const hand = helmet.visible ? 0 : 1
        arms[hand].add(grip)
        grip.position.x = hand ? 0.084 : -0.084
        bun.visible = o.admin
        brim.visible = guard || key === '跑团老秦'
        badge.visible = guard || o.admin || o.helper
        hair.material.color.set(guard ? 0x254877 : 0x312938)
        g.scale.setScalar(
          guard ? 1.065 : o.helper || key === '一中小周' ? 0.935 : 1,
        )
      },
    }
  }
  // A single paper ticket at the service window, carried by the front guest.
  const stub = c.cloneNode(false)
  stub.width = 288
  stub.height = 192
  const stubMap = new T.CanvasTexture(stub)
  stubMap.colorSpace = T.SRGBColorSpace
  const paper = new T.Mesh(
    new T.PlaneGeometry(0.24, 0.16),
    new T.MeshBasicMaterial({ map: stubMap, side: T.DoubleSide }),
  )
  paper.name = '窗口取餐号'

  function showNumber(s, p, o, calling) {
    const extra = wantsExtra(s, o)
    const sugar = sugarCup(s, o)
    const swap = teaSwap(s, o)
    const change = swap || extra || sugar || asking(s, o)
    // The installed prep screen covers the left half of the hatch.
    const arm = p.arms[s.prepPage ? 1 : 0]
    if (paper.parent !== arm) arm.add(paper)
    paper.visible = true
    const wave = Math.sin(s.time * 5)
    if (calling) arm.rotation.x = -1.68 + 0.21 * wave
    else if (change) arm.rotation.x = -1.92 + 0.12 * wave
    else if (waited(s, o) < 0.75) arm.rotation.x = -1.32
    const a = arm.rotation.x
    paper.position.set(
      s.prepPage ? 0.04 : -0.04,
      -0.374 + 0.073 * Math.cos(a) + 0.076 * Math.sin(a),
      0.011 - 0.073 * Math.sin(a) + 0.076 * Math.cos(a),
    )
    paper.rotation.x = -a
    paper.rotation.z = change || calling ? 0.08 * wave : -0.08
    const caption = calling
      ? '到我没？'
      : swap ? '换茉莉？'
      : o.changedTea ? '已换茉莉'
      : extra
        ? '加杯去冰'
        : o.colleague
          ? '同事加单'
          : sugar
            ? o.askSugar
              ? '改半糖？'
              : '不另加糖？'
            : o.changedSugar
              ? o.sugar
                ? '已改半糖'
                : '不另加糖'
              : change
                ? '能去冰吗？'
                : o.amended
                  ? '已改去冰'
                  : '取餐号'
    const key = caption + o.id
    if (paper.userData.key === key) return change
    paper.userData.key = key
    const ctx = stub.getContext('2d')
    ctx.fillStyle = '#fff6df'
    ctx.fillRect(0, 0, 288, 192)
    ctx.fillStyle = change || calling ? '#bc3c24' : '#0c665b'
    ctx.fillRect(0, 0, 288, 70)
    ctx.textAlign = 'center'
    ctx.fillStyle = '#fff6df'
    ctx.font = 'bold 51px sans-serif'
    ctx.fillText(caption, 144, 53, 270)
    ctx.fillStyle = '#182f36'
    ctx.font = '900 103px sans-serif'
    ctx.fillText('#' + o.id, 144, 170, 270)
    stubMap.needsUpdate = true
    return change
  }
  const riderStop = riderPose(0)
  const pool = Array.from({ length: places.length + 3 }, person)
  const helpers = []
  function runner(lane) {
    if (!helpers[lane]) {
      const helper = person()
      helper.style({ helper: true })
      if (lane) helper.g.scale.setScalar(lane === 1 ? 1.02 : 0.98)
      helper.grip.position.x = 0
      helper.g.visible = false
      helpers[lane] = helper
    }
    return helpers[lane]
  }
  let previous
  for (const p of pool) p.g.visible = false
  c.width = 768
  c.height = 128
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  const plate = new T.Mesh(
    new T.PlaneGeometry(1.116, 0.186),
    new T.MeshBasicMaterial({ map }),
  )
  scene.add(plate)
  plate.position.set(3.89, 2.15, -0.31)
  plate.scale.x = 0.84
  const notice = c.cloneNode(false)
  notice.width = 768
  notice.height = 128
  const extra = new T.CanvasTexture(notice)
  extra.colorSpace = T.SRGBColorSpace
  const callSign = new T.Mesh(
    plate.geometry,
    new T.MeshBasicMaterial({ map: extra }),
  )
  callSign.position.set(3.735, 2.355, -0.31)
  scene.add(callSign)
  function write(mesh, canvas, texture, text, color) {
    mesh.visible = !!text
    if (!text || mesh.userData.line === text) return
    mesh.userData.line = text
    const ink = canvas.getContext('2d')
    ink.fillStyle = color
    ink.fillRect(0, 0, 768, 128)
    ink.textAlign = 'center'
    ink.textBaseline = 'middle'
    ink.fillStyle = '#fff2cd'
    ink.font = 'bold 51px sans-serif'
    ink.fillText(text, 384, 65, 735)
    texture.needsUpdate = true
  }
  function walk(p, x, z, dt, queue = false) {
    const pos = p.g.position
    const dx = x - pos.x,
      dz = z - pos.z
    const distance = Math.hypot(dx, dz)
    let travel = Math.min(distance, dt * 1.48)
    // Stop short of a departing guest or the shoulders immediately ahead.
    if (queue && travel)
      for (const other of pool) {
        if (other === p || !other.id) continue
        const a = other.g.position.x - pos.x,
          b = other.g.position.z - pos.z
        const ahead = (a * dx + b * dz) / distance
        const offset = (a * dz - b * dx) / distance
        if (ahead > 0 && Math.abs(offset) < 0.56)
          travel = Math.min(
            travel,
            Math.max(0, ahead - Math.sqrt(0.56 ** 2 - offset ** 2)),
          )
      }
    const moving = travel > 1e-6
    const angle = moving ? Math.atan2(dx, dz) : 0
    const delta = angle - p.g.rotation.y
    p.g.rotation.y +=
      Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-12 * dt))
    if (distance) {
      pos.x += (dx * travel) / distance
      pos.z += (dz * travel) / distance
    }
    p.stride += travel * 4.9
    p.speed += ((moving ? 1 : 0) - p.speed) * (1 - Math.exp(-16 * dt))
    gait(p)
  }
  function gait(p) {
    const pos = p.g.position
    const swing = Math.sin(p.stride) * p.speed
    for (const [i, { hip, knee }] of p.legs.entries()) {
      const sign = i ? -1 : 1
      hip.rotation.x = sign * swing * 0.38
      knee.rotation.x = Math.max(0, sign * Math.cos(p.stride)) * p.speed * 0.51
    }
    pos.y = 0.016 * Math.abs(swing)
    p.arms[0].rotation.x = -0.21 - swing * 0.32
    p.arms[1].rotation.x = -0.21 + swing * 0.32
  }
  function moveRunner(helper, pickup, [x, z], held, s) {
    helper.g.visible = !!pickup
    if (!pickup && helper.receipt) helper.take(null)
    if (!pickup?.pair && helper.extra?.receipt) helper.extra.take(null)
    if (pickup) {
      const { age, bag } = pickup
      const approach = Math.max(0, -age - 0.22)
      const exit = Math.max(
        0,
        age - (bays[pickup.bay] || (bag && pickup.atWindow) ? transferTime + 0.12 : 0.45),
      )
      const distance = (approach + exit) * 1.62
      helper.g.position.set(x - distance, 0, z)
      helper.g.rotation.y =
        (Math.PI / 2) * T.MathUtils.clamp((approach - exit) * 3, -1, 1)
      helper.stride = distance * 4.9
      helper.speed = Math.min(1, distance * 5)
      gait(helper)
      helper.arms[0].rotation.y = 0
      if (pickup.label) {
        const first = pickup.pair ?? pickup
        const last = helper.receipt
        if (last?.id !== first.id || last?.label?.n !== first.label.n || last?.at !== first.at)
          receive(helper, first, held, s.time)
        if (pickup.pair) {
          if (helper.extra?.receipt?.label?.n !== pickup.label.n ||
              helper.extra.receipt.id !== pickup.id)
            helper.extra?.take(null)
          helper.receiveFirst(pickup, held, s.time, true)
        }
      } else if (bag && pickup.atWindow) {
        if (helper.receipt?.text !== pickup.text || helper.receipt.at !== pickup.at)
          receive(helper, pickup, held, s.time)
      } else helper.take(bag ? pickup : null)
      const arm = helper.grip.parent
      const lift = 1 - Math.min(1, distance * 1.6)
      arm.rotation.order = 'YXZ'
      arm.rotation.y = (bag && z < -2 ? -0.52 : 0.46) * lift
      arm.rotation.x = -0.36 - lift * 1.84
      helper.grip.rotation.x = -arm.rotation.x
      if (bag) passBag(helper.grip, helper.bag, pickup.bay, age, helper.origin)
      else if (pickup.label) passCup(helper, s.time - helper.receipt.at)
    }
  }
  return (s, held, caller) => {
    const loading = previous == null
    const elapsed = s.time - (previous ?? s.time)
    previous = s.time
    const dt = Math.min(0.1, Math.max(0, elapsed))
    paper.visible = false
    const { orders, text, call } = streetQueue(s)
    const reply = lastReply(s)
    const frontCall = caller && caller.id === orders[0]?.id
    const speech =
      caller && '#' + caller.id + ' ' + caller.who + ' · ' + caller.words
    write(
      plate,
      c,
      map,
      frontCall ? speech : orders.length ? text : reply,
      frontCall || text.includes('迟到') ? '#bf3628' : '#153f42',
    )
    const scheduled = s.book.queue.filter(
      (o) => o.pickupAt > s.time && o.pickupAt - s.time <= walkInLead,
    )
    const approaching = approachingGuest(s)
    if (approaching) scheduled.push(approaching)
    scheduled.sort(
      (a, b) =>
        arrival(a) - arrival(b) || (a.id ?? Infinity) - (b.id ?? Infinity),
    )
    const trips = runnerTrips(s)
    const incomingHelper = approachingHelper(s) ?? null
    const pickup = relay(s, trips, incomingHelper)
    if (pickup && !s.book.runners && pickup.age >= 0) trips[0] = pickup
    if (incomingHelper) {
      const free = runnerPlaces.findIndex((_, i) => !trips[i])
      if (free >= 0) trips[free] = incomingHelper
    }
    write(
      callSign,
      notice,
      extra,
      (!frontCall && speech) ||
        call ||
        pickup?.text ||
        collectionNotice(
          s,
          scheduled.find((o) => o.pickupAt != null),
        ) ||
        (orders.length ? reply : ''),
      call || (!frontCall && speech) ? '#ac3928' : '#156652',
    )
    for (let i = 0; i < runnerPlaces.length; i++) {
      if (trips[i] || helpers[i]) moveRunner(runner(i), trips[i], runnerPlaces[i], held, s)
    }
    const inbound = approachingRider(s)
    if (inbound) orders.push(inbound)
    orders.push(...scheduled)
    const key = (o) => s.day + '-' + o.start + '-' + o.guest
    // Restore only visual props. Money, labels and bags have already settled.
    if (loading)
      for (const d of s.book.departures ?? []) {
        if (!d.guest || !carriedOut(s, d.id)) continue
        const spot =
          d.riderAt != null ? [riderStop.x, riderStop.z] : places[d.place]
        if (!spot) continue
        const [x, z] = spot
        const right = x > 4
        const distance = Math.max(0, s.time - d.at - walkDelay(d)) * 1.48
        const p = pool.find((a) => !a.id)
        if (!p) break
        p.id = key(d)
        p.ticket = d.id
        p.g.visible = true
        p.style(d)
        p.speed = distance > 0 ? 1 : 0
        p.stride = distance * 4.9
        p.g.position.set(x + (right ? distance : -distance), 0, z)
        p.g.rotation.y =
          (right ? 1 : -1) *
          Math.PI *
          0.5 *
          (1 - Math.exp((-12 * distance) / 1.48))
        p.take(d)
        p.ticketBag = d.bag
        p.right = right
        p.exit = d.at
      }
    for (const p of pool) {
      if (!p.id || orders.some((o) => key(o) === p.id)) continue
      if (
        elapsed < 0 ||
        s.phase === 'closed' ||
        p.g.position.x < 1.18 ||
        p.g.position.x > 5.6
      ) {
        p.g.visible = false
        p.id = null
        continue
      }
      if (p.exit == null) {
        const received = carriedOut(s, p.ticket)
        receive(p, received, held, s.time)
        p.ticketBag = received?.bag
        p.exit = received?.at ?? s.time
        p.right = p.g.position.x > 4
      }
      const age = s.time - p.exit
      if (!p.grip.visible || age > walkDelay(p.receipt))
        walk(p, p.right ? 6 : 1, p.g.position.z, dt)
      else p.arms[0].rotation.x = -0.21
      p.receiveFirst(p.receipt?.firstCarry ?? p.extra?.receipt, held, s.time)
      const unhappy = p.receipt?.unhappy || !p.grip.visible
      const speaking = p.receipt?.reply && age < 0.42 && Math.sin(age * 39) > 0
      if (unhappy) p.express(speaking ? 'call' : 'upset')
      else if (p.receipt.reply) p.express(speaking ? 'talk' : 'smile')
      else p.express('wait')
      p.head.rotation.z = unhappy ? -0.12 : 0
      if (p.grip.visible) {
        if (p.receipt.reply) {
          const nod = Math.sin(Math.PI * Math.min(1, age / 0.46))
          p.head.rotation.x = (unhappy ? -0.1 : 0.25) * nod
          p.head.rotation.y = unhappy ? 0.24 * Math.sin(age * 16) * nod : 0
        }
        const arm = p.grip.parent
        const bay = p.receipt?.bay
        if (bays[bay] || (p.ticketBag && p.receipt.atWindow)) {
          const reach = -0.21 - 2.02 * Math.min(1, age / 0.4)
          arm.rotation.x =
            reach +
            Math.max(0, Math.min(1, (age - walkDelay(p.receipt)) / 0.5)) * 1.86
        } else
          arm.rotation.x =
            -1.5 + Math.min(1, age * 1.9) * (p.ticketBag ? 1.13 : 0.66)
        p.grip.rotation.x = -arm.rotation.x
        passCup(p, age)
        if (p.ticketBag) passBag(p.grip, p.bag, bay, age, p.origin)
      }
    }
    let position = 0
    orders.forEach((o) => {
      let p = pool.find((a) => a.id === key(o))
      const pending = o.leaveAt != null
      const incoming = scheduled.includes(o)
      let target
      if (
        incoming &&
        o === approaching &&
        (s.book.waiting || s.book.queue.length >= counterCapacity)
      ) {
        if (s.book.waiting) target = [2.4, -4.85]
        else target = places.at(-1)
      } else if (pending) target = places.at(-1)
      else if (o.riderAt != null) target = [riderStop.x, riderStop.z]
      else target = places[position++]
      const [targetX, targetZ] = target
      const remaining = incoming ? (arrival(o) - s.time) / walkInLead : 0
      // Stagger the two front approaches before they converge at the sill.
      const x = targetX - (target === places[0] ? 0.7 * remaining : 0)
      const z = targetZ - (targetZ + 6.45) * remaining
      if (!p) {
        p =
          pool.find((a) => !a.id) ??
          pool.filter((a) => a.exit != null).sort((a, b) => a.exit - b.exit)[0]
        if (!p) return
        p.id = key(o)
        p.exit = null
        p.stride = p.speed = 0
        p.g.visible = true
        p.g.rotation.y = 0
        p.take(null)
        p.style(o)
        const arrived = o.riderAt ?? o.pickupAt ?? o.start
        // Only opening guests still use a short entrance.
        const approach =
          o.pickupAt == null && o.start === s.ledger.opened
            ? Math.max(0, 0.42 - (s.time - arrived) * 1.48)
            : 0
        p.g.position.set(x, 0, z - (o.riderAt == null ? approach : 0))
      }
      if (p.exit != null) {
        p.exit = null
        p.take(null)
      }
      p.ticket = o.id
      if (o.riderAt != null) {
        const pose = riderPose(o.riderAt - s.time)
        p.g.position.set(pose.x, 0, pose.z)
        p.g.rotation.y = pose.angle
        p.stride = pose.stride
        p.speed = Math.min(1, Math.max(0, (o.riderAt - s.time) * 6))
        gait(p)
      } else walk(p, x, z, dt, true)
      if (incoming) {
        p.express('wait')
        return
      }
      const calling = caller && o.id === caller.id
      const impatient =
        calling || (pending ? o.leaveAt - s.time <= 5 : waited(s, o) >= 0.75)
      const wave = Math.sin((s.time + (o.id ?? 0)) * 7)
      if (impatient) p.arms[0].rotation.x = -2.36 + 0.32 * wave
      if (pending) p.arms[1].rotation.x = -1.32 + wave * 0.14
      let change
      if (o.firstCarry) p.receiveFirst(o.firstCarry, held, s.time)
      else if (
        o === orders[0] &&
        !pending &&
        o.riderAt == null &&
        p.speed < 0.25
      )
        change = showNumber(s, p, o, calling)
      const mood = reaction(o, calling, impatient, change)
      p.express(mood)
      p.head.rotation.z = mood === 'ask' ? 0.15 : impatient ? 0.055 * wave : 0
      p.head.rotation.x = calling ? -0.12 + 0.09 * wave : mood === 'upset' ? 0.09 : 0
    })
  }
}

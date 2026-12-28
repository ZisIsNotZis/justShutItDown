import { armPose } from './arm-pose.js'
import { wipeTicks } from './wipe-targets.js'
import { colorTowel, towelModel } from './towel-view.js'
import { rear as counters } from './drinks.js'
import { outletZ } from './counter-dose.js'
import { filmRoll, coverShape } from './film-view.js'
import { poseBag } from './transfer-view.js'
import { pressPose, snapLid } from './lid-motion.js'
import { trayReach, trayLift } from './aisle.js'
import { melonHits } from './lemon.js'
import { fruitScoop, scoopAge, scoopModel } from './fruit-scoop.js'
import { tuckCup, meetCup, restingCup } from './passing-grip.js'
import { citrusBasket } from './citrus-stock-view.js'
import { packControls } from './bag-seal.js'
import { potMotion } from './pot-motion.js'
import { teaStops } from './staff-tea.js'
import { reach as passReach } from './handoff.js'
import { dryCarton } from './pearl-stock-view.js'
import { teaParcel } from './tea-stock-view.js'
import { pocketActions } from './bag-pocket.js'
import { gripOffset, bagGrip, supplyReach } from './staff-space.js'
import { finishPoint, stationPoint, miniOrderPoint } from './layout.js'
import { standPoint } from './blender.js'
import { bookModel, pageMaterial } from './handbook-view.js'
import { pageOf } from './handbook.js'
import { wipeContact, wipePoint } from './cleaning-view.js'
import { puddleX } from './runoff.js'
import { mopModel } from './runoff-view.js'
import { bundle } from './cardboard-view.js'
import { shelfMotion } from './bottle-motion.js'
import { blenderGrip } from './blender-view.js'
import { wasteBag } from './waste-view.js'
import { binLimit } from './waste.js'
import { manualPose } from './cut-motion.js'
import { melonSkin } from './produce-view.js'
import { receiverPose } from './receiver-motion.js'
import { crateReach } from './aisle.js'
import { cupContents, strokeLift } from './cup-contents.js'
import { batchTool, tipBasin } from './batch-view.js'
import { pads } from './prep.js'
import { bays } from './packing.js'
import { foldedBags, packedBag } from './packing-view.js'
import { meterPose } from './milk-meter-view.js'
import { jugModel } from './jug-view.js'
import { doserModel, bucketModel } from './ice-view.js'
import { lidStack } from './lids.js'
import { cartonModel } from './milk-view.js'
import { heldPearlTray, heldLadle } from './ladle-view.js'
import { tiltView } from './decant-view.js'
import * as T from 'three'
import { assignments, wage } from './staff.js'
import { sticker, lidNumber } from './paper.js'
function cupRackReach(s) {
  const [x, z] = stationPoint(s, '取杯')
  return [x, 1.18, z > 2 ? z - 0.2 : z + 0.2]
}
export function staffView(
  scene,
  box,
  round,
  sign,
  tray = null,
  peerCups = [],
  prepper = false,
  bagHandles = null,
  listener = null,
) {
  const peer = !!tray
  const id = '请店员',
    green = prepper ? 0xad4728 : peer ? 0x3765b5 : 0x126553,
    ink = 0x192e34,
    cream = 0xfff0d5,
    skin = 0xf7bd8c
  const plate = (text, bg) =>
    peer || prepper
      ? {}
      : sign(text, 1.4, 0.69, 0.607, 0.68, 0.158, bg, '#fff6df', id)
  const hire = plate('请店员 ¥' + wage + ' / 班', '#176452'),
    run = plate('阿满 · 暂停接杯', '#a03b26'),
    rest = plate('阿满 · 恢复接杯', '#176452')
  const modes =
    peer || prepper
      ? []
      : assignments
          .concat(assignments.map((name) => name + ' + 接杯架'))
          .map((mode, i) =>
            sign(
              i >= assignments.length ? mode : mode + ' · 换区',
              1.34,
              0.495,
              0.622,
              0.58,
              0.15,
              i ? '#11627a' : '#755423',
              '#fff6da',
              '接杯区域',
            ),
          )
  const bags =
    peer || prepper
      ? []
      : ['团单外卖 · 自装', '团单外卖 · 阿满装', '阿满 · 团单先放袋'].map(
          (t, i) =>
            sign(
              t,
              1.4,
              0.3,
              0.622,
              0.68,
              0.15,
              i ? '#176452' : '#755423',
              '#fff6da',
              '店员装袋',
            ),
        )
  const iceModes =
    peer || prepper
      ? []
      : [
          '缺冰 · 逐杯加',
          '缺冰 · 顺路提桶',
          '缺冰 · 看签提桶',
          '瓜台 · 铺冰一趟',
        ].map((t, i) =>
          sign(
            t,
            1.4,
            0.115,
            0.622,
            0.68,
            0.15,
            i ? '#176452' : '#285776',
            '#fff6da',
            '店员补冰',
          ),
        )
  const prepModes = peer
    ? []
    : [
        '备瓜 · 自己切',
        prepper ? '备瓜 · 小禾切' : '备瓜 · 阿满切',
        ...(prepper ? ['小禾搬箱洗切'] : []),
      ].map((text, i) =>
        sign(
          text,
          -3.55,
          0.749,
          0.607,
          0.46,
          0.128,
          i ? '#176452' : '#285776',
          '#fff6da',
          '店员备瓜',
        ),
      )
  const fruitModes = peer
    ? []
    : ['补瓜 · 自己端', prepper ? '补瓜 · 小禾端' : '补瓜 · 阿满端',
        ...(prepper ? ['分左排', '左排兼送瓜', '分右排', '右排兼送瓜', '分两排', '两排兼送瓜'] : [])].map(
        (text, i) =>
          sign(
            text,
            -2.4,
            0.728,
            0.616,
            0.46,
            0.129,
            i ? '#176452' : '#285776',
            '#fff6da',
            '店员补瓜',
          ),
      )
  const teaModes = prepper
    ? [
        '茶桶 · 自己管',
        '茶桶 · 小禾管',
        '小禾订茶补架',
        '小禾管茶补架',
        '全队 · 自己管',
        '全队 · 小禾管茶',
        '全队 · 小禾补架',
        '全队 · 管茶补架',
        '小禾 · 空桶续泡',
        '小禾 · 续泡补架',
        '全队 · 空桶续泡',
        '全队 · 续泡补架',
      ].map((t, i) =>
        sign(
          t,
          -0.99,
          0.305,
          0.625,
          0.64,
          0.15,
          i ? '#176452' : '#285776',
          '#fff6da',
          '店员管茶',
        ),
      )
    : []
  const cleanModes = prepper
    ? ['清皮 · 自己倒', '清皮 · 小禾倒', '小禾收纸板', '小禾清皮收纸'].map(
        (t, i) =>
          sign(
            t,
            -2.91,
            0.23,
            0.626,
            0.53,
            0.14,
            i ? '#176452' : '#a03b26',
            '#fff6da',
            '店员清皮',
          ),
      )
    : []
  const duty = prepper
    ? ['请小禾 ¥' + wage, '小禾 · 暂停', '小禾 · 继续'].map((text, i) =>
        sign(
          text,
          -4.01,
          0.749,
          0.607,
          0.425,
          0.128,
          i === 1 ? '#a03b26' : '#176452',
          '#fff6da',
          '请备料员',
        ),
      )
    : []
  const body = new T.Group()
  scene.add(body)
  const part = (x, y, z, w, h, d, c) => box(x, y, z, w, h, d, c, null, body)
  part(0, 1.15, 0, 0.396, 0.556, 0.25, cream)
  part(0, 1.056, 0.011, 0.356, 0.48, 0.273, green)
  part(0, 1.593, 0, 0.32, 0.335, 0.3, skin)
  part(0, 1.665, 0.106, 0.347, 0.209, 0.12, ink)
  part(0, 1.707, 0, 0.361, 0.116, 0.328, ink)
  part(0, 1.797, 0, 0.385, 0.134, 0.35, green)
  part(0, 1.74, -0.158, 0.402, 0.04, 0.229, green)
  part(0, 1.786, -0.186, 0.115, 0.051, 0.02, cream)
  part(0, 1.516, -0.152, 0.068, 0.012, 0.01, ink)
  let shelfReach
  const feet = []
  const supports = []
  const arms = []
  if (peer) body.add(tray)
  for (const side of [-1, 1]) {
    part(side * 0.075, 1.605, -0.15, 0.025, 0.038, 0.019, ink)
    part(side * 0.107, 1.352, 0, 0.045, 0.152, 0.27, green)
    const sleeve = part(side * 0.236, 1.277, 0, 0.108, 0.261, 0.142, cream)
    const forearm = part(side * 0.236, 1.146, -0.102, 0.096, 0.096, 0.29, skin)
    arms.push({ sleeve, forearm })
    if (peer) {
      const y = 0.966 + trayLift,
        z = 0.033 - trayReach
      supports.push(
        part(side * 0.246, y, z, 0.084, 0.132, 0.144, skin),
        part(side * 0.213, y + 0.04, z + 0.031, 0.061, 0.046, 0.093, skin),
      )
    }
    const leg = new T.Group()
    body.add(leg)
    leg.position.set(side * 0.106, 0.906, 0)
    const thigh = box(0, -0.211, 0, 0.166, 0.435, 0.192, ink, null, leg)
    const shin = box(0, -0.633, 0, 0.166, 0.435, 0.192, ink, null, leg)
    box(0, -0.844, -0.029, 0.168, 0.118, 0.265, cream, null, leg)
    feet.push({ leg, thigh, shin })
  }
  const name = sign(
    peer ? '搭 档' : prepper ? '小 禾' : '阿 满',
    0,
    1.181,
    0.153,
    0.215,
    0.084,
    '#fff1bd',
    '#15504c',
  )
  body.add(name)
  const carriedScoop = prepper && scoopModel(body, box, round)
  const spoon = peer && fruitScoop(body, box, round)
  const reachSpoon = [],
    reachBag = []
  const showHands = [-1, 1].map((side, h) => {
    const { sleeve, forearm } = arms[h]
    const dip = !peer && !prepper && heldLadle(body, box, round)
    const rag =
      (prepper || peer) && towelModel(body)
    const fist = box(0, 0, 0, 0.09, 0.085, 0.103, skin, null, body)
    const poseArm = armPose(side, sleeve, forearm)
    arms[h].holdStation = () => poseArm(wrist.set(side * 0.246, 0.966 + trayLift, 0.033 - trayReach))
    const wrist = new T.Vector3(),
      vertical = new T.Vector3(0, 1, 0),
      delta = new T.Vector3()
    function reachDrink(model, rodGrip = false) {
      wrist
        .set(side * (rodGrip ? 0.035 : 0.14), rodGrip ? 0.205 : 0.095, 0.048)
        .multiply(model.scale)
        .applyQuaternion(model.quaternion)
        .add(model.position)
      if (model.parent !== body)
        body.worldToLocal(model.parent.localToWorld(wrist))
      poseArm(wrist)
    }
    if (peer || prepper) {
      const hand = new T.Group()
      body.add(hand)
      box(0, 0, 0, 0.09, 0.078, 0.104, skin, null, hand)
      box(-side * 0.036, 0.034, -0.019, 0.041, 0.032, 0.076, skin, null, hand)
      reachSpoon[h] = (grip) => {
        hand.visible = grip?.hand === h
        if (!hand.visible) return
        const { model } = grip
        hand.quaternion.copy(model.quaternion)
        hand.position
          .set(0, 0.061, 0.23)
          .applyQuaternion(model.quaternion)
          .add(model.position)
        wrist.copy(hand.position)
        poseArm(wrist)
      }
    }
    const basket = (peer || prepper) && citrusBasket(box, body)
    const whole = new T.Mesh(
      melonSkin,
      new T.MeshStandardMaterial({ vertexColors: true }),
    )
    whole.rotation.z = 0.4
    body.add(whole)
    const drink = new T.Group()
    const dry = (peer || prepper) && dryCarton(box, 0, 0.04, 0, drink, null)
    const tea = (peer || prepper) && teaParcel(drink, box, sign, side, true)
    const blenderPose = peer && blenderGrip(drink, h)
    if (peer) peerCups[h] = drink
    body.add(drink)
    const pinch = new T.Group()
    if (peer) {
      drink.add(pinch)
      box(0, -0.01, 0.022, 0.088, 0.086, 0.174, skin, null, pinch)
      box(side * 0.046, 0.002, -0.065, 0.048, 0.033, 0.047, skin, null, pinch)
    }
    const paperFace = new T.Group()
    if (peer) {
      paperFace.rotation.y = Math.PI
      drink.add(paperFace)
    }
    const strip =
      peer &&
      Array.from({ length: 5 }, (_, i) =>
        sticker(paperFace, -side * 0.014, 0.035 - i * 0.093, 0.081, 0.148),
      )
    const batches = (
      peer
        ? ['瓜盆', '五连杯', '整包杯']
        : prepper
          ? ['瓜盆', '整包杯']
          : ['瓜盆']
    ).map((id) => ({
      id,
      model: batchTool(box, round, drink, id, 0, -0.085, 0),
    }))
    const sugarTip = round(0, 0, 0, 0.034, 0.076, 0x203e3b, null, drink)
    const tipBand = round(0, 0.014, 0, 0.043, 0.025, 0xe58c14, null, drink)
    const bottle = round(0, 0, 0, 0.058, 0.236, 0xd69032, null, drink)
    const bottleCap = round(0, 0.14, 0, 0.032, 0.044, 0x155148, null, drink)
    const shell = round(0, 0, 0, 0.095, 0.279, 0xc77233, null, drink)
    const lid = snapLid(round(0, 0.143, 0, 0.101, 0.021, cream, null, drink))
    let capTicket
    const layers = new T.Group()
    drink.add(layers)
    const contents = cupContents(layers, false, box, round, listener)
    const wrap = new T.Group()
    wrap.rotation.y = Math.PI
    drink.add(wrap)
    const label = sticker(wrap, 0, 0, 0.097, 0.14)
    const rod = round(0, 0.16, 0, 0.037, 0.46, 0xcc8b4f, null, drink)
    const jug = peer && jugModel(drink, box, round, h, true)
    const doser = peer && doserModel(drink, box)
    const meterAnchor = new T.Group()
    if (peer) body.add(meterAnchor)
    const meter =
      peer &&
      meterPose(
        body,
        meterAnchor,
        box,
        round,
        side,
        new T.Vector3(side * 0.236, 1.159, -0.336),
      )
    const film = filmRoll(drink, round, 0, 0.12, 0)
    const caps = peer && lidStack(drink, round)
    const carton = (peer || prepper) && cartonModel(drink, box, 0, 0, 0)
    const ladle = peer && heldLadle(drink, box, round)
    const tilt = peer && tiltView(body, drink, h, shell, round)
    const glass = round(0, 0.14, 0, 0.098, 0.28, 0xe0f7ff, null, drink)
    Object.assign(glass.material, {
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    })
    const grip = new T.Group()
    {
      drink.add(grip)
      box(side * 0.119, 0.09, 0, 0.066, 0.096, 0.124, skin, null, grip)
      box(side * 0.164, 0.09, 0, 0.058, 0.104, 0.13, green, null, grip)
      for (let j = 0; j < 4; j++) {
        const finger = box(
          side * 0.079,
          0.056 + j * 0.023,
          0.077,
          0.092,
          0.021,
          0.032,
          skin,
          null,
          grip,
        )
        finger.rotation.y = side * 0.68
      }
      box(
        side * 0.075,
        0.113,
        -0.083,
        0.088,
        0.04,
        0.04,
        skin,
        null,
        grip,
      ).rotation.y = -side * 0.63
    }
    const sheet = peer && pageMaterial()
    const manual = peer && bookModel(body, box, round, sheet.material)
    if (peer) manual.position.set(side * 0.236, 1.22, -0.39)
    let lastPage, lastNote
    const stack = !prepper && foldedBags(body, box, side * 0.236, 1.095, -0.36)
    const tray = peer && heldPearlTray(body, box, round, side, true)
    const bucket = bucketModel(body, box, round, [side * 0.236, 1.095, -0.36])
    const mop = (peer || prepper) && mopModel(body, box, round),
      mopGrip = new T.Vector3(side * 0.236, 1.12, -0.36),
      mopEnd = new T.Vector3(side * 0.236, 0.04, -0.47)
    const waste = wasteBag(body, round)
    const bag = new T.Group()
    body.add(bag)
    if (bagHandles) bagHandles[h] = bag
    const paper =
      peer || prepper ? bundle(box, body, side * 0.236, 1.095, -0.36) : null
    // The bag hangs from the crossbar. Build the pocket labels only
    // when this hand actually takes its first bag.
    bag.visible = false
    if (peer)
      reachBag[h] = (move) => {
        poseBag(drink, move, bagHandles[1 - h], delta)
        reachDrink(drink)
      }
    let drawBag
    return (s, w, poseDose, job) => {
      const move = w?.bagMoves?.[h]
      const c = move?.cup ?? w?.hands[h]
      const dipping = dip && w?.task === '舀珍珠' && w.progress > 0
      fist.visible = false
      if (dip) dip.group.visible = false
      layers.visible = glass.visible = grip.visible = false
      {
        sleeve.position.set(side * 0.236, 1.277, 0)
        forearm.position.set(side * 0.236, 1.146, -0.102)
        for (const mesh of [sleeve, forearm]) {
          mesh.scale.setScalar(1)
          mesh.quaternion.identity()
        }
      }
      if (peer && w?.lever && !c && s.tapGrip?.h === h) {
        body.worldToLocal(w.lever.localToWorld(wrist.set(side * 0.078, 0.025, 0.04)))
        fist.visible = true
        fist.position.copy(wrist)
        poseArm(wrist)
      }
      if (!peer) {
        drink.rotation.x = 0
        drink.rotation.z = 0
        shell.scale.y = 1
        shell.position.y = wrap.position.y = 0
      }
      if (tea) {
        dry(c?.tool === '干珠盒' ? c.count : 0)
        tea.draw(c)
        drink.rotation.z = 0
      }
      if (peer) tray(s, c)
      if (stack) stack(c)
      if (peer) {
        manual.visible = c?.tool === '配方册'
        if (
          manual.visible &&
          (lastPage !== pageOf(s) || lastNote !== s.handbook?.note)
        ) {
          lastPage = pageOf(s)
          lastNote = s.handbook?.note
          sheet.update(lastPage, lastNote)
        }
      }
      paper?.(c)
      if (mop) {
        if (c?.tool === '拖把') {
          mopEnd.set(side * 0.236, 0.04, -0.47)
          if (!peer && !w.walking && w.task === '拖地') {
            const phase =
              (Math.max(0, w.progress + (s.time - w.next) * 10) * Math.PI) / 3
            body.worldToLocal(
              mopEnd.set(
                puddleX(s.clean) + 0.19 * Math.sin(phase),
                0.026,
                1.02 + 0.08 * Math.cos(phase),
              ),
            )
          }
        }
        mop(c, mopGrip, mopEnd)
      }
      if (c?.tool === '打包袋') drawBag ??= packedBag(bag, box, round)
      drawBag?.(s, c, w?.bagMoves)
      waste.visible = c?.tool === '厨余袋'
      if (waste.visible) {
        const k = 0.69 + (0.31 * c.count) / binLimit
        waste.scale.setScalar(k)
        waste.position.set(side * 0.236, 1.095 - 0.185 * k, -0.36)
        waste.rotation.z = w.walking ? 0.09 * Math.sin(10 * w.walked) : 0
      }
      bucket(c, s.time, peer ? passReach(s, h, false) : 0)
      drink.visible =
        c?.tool !== '抹布' &&
        c?.tool !== '瓜勺' &&
        c?.tool !== '配方册' &&
        c?.tool !== '端珠盒' &&
        c?.tool !== '袋摞' &&
        c?.tool !== '纸板捆' &&
        c?.tool !== '拖把' &&
        c?.tool !== '冰桶' &&
        !waste.visible &&
        !bag.visible &&
        !!c &&
        c.tool !== '分装勺'
      pinch.visible = !!c?.strip
      if (peer) strip.forEach((show, i) => show(c?.strip?.[i]))
      if (peer) meter(s, c)
      film.show(c?.tool === '卷膜' ? c.count : null)
      if (peer) caps(c?.tool === '杯盖' ? c.count : 0)
      if (peer) doser(c, s.time, null, passReach(s, h, false))
      if (carton) carton(c?.tool === '奶盒' ? c : null, s.day)
      for (const { id, model } of batches)
        model.show(c?.tool === id ? c.count : null)
      if (peer) ladle.show(c)
      const pad = peer && c ? s.peerPour?.[h] : null
      let jugMesh
      if (peer) {
        tilt(c?.tool === '分茶壶' ? null : c, pad)
        jugMesh = jug(c, s.time, pad, false, s.jug?.setting)
        if (pad != null && !jugMesh) reachDrink(drink)
        shell.scale.y = 1
        shell.position.y = 0
        grip.visible = glass.visible = pad != null && c?.tool !== '分茶壶'
        wrap.position.y = pad == null ? 0 : 0.19
        lid.position.y = 0.143
      }
      whole.visible = c?.tool === '整瓜'
      whole.scale.setScalar(c?.mini ? 0.74 : 1)
      const hasBasket = c?.tool === '柠檬筐'
      if (basket) basket.display(hasBasket && c)
      const slicing =
        prepper && w?.task === '切柠檬' && w.hand === h && !w.walking
      const handling =
        prepper &&
        w?.hand === h &&
        !w.walking &&
        ['取净果筐', '收柠檬筐', '取隔夜筐'].includes(w.task)
      if (rag) rag.visible = c?.tool === '抹布'
      if (rag.visible || c?.tool === '拖把') {
        if (c.tool === '拖把') wrist.copy(mopGrip)
        else {
          const cleaning = !peer && !w.walking && w.task === '擦台'
          rag.rotation.set(0, 0, 0)
          rag.position.set(side * 0.23, 1.074, -0.32)
          const hit = peer && wipeContact(c, s.time)
          if (hit) {
            const {x, y, z, vertical, reach} = hit
            rag.position.lerp(body.worldToLocal(delta.set(x,y,z)),reach)
            rag.rotation.y = -body.rotation.y * reach
            if (vertical) rag.rotateX(Math.PI / 2 * reach)
          } else if (cleaning) {
            const [x, y, z] = wipePoint(w.target)
            const t = Math.max(0, w.progress + (s.time - w.next) * 10) / wipeTicks(w)
            body.worldToLocal(
              rag.position.set(x + 0.108 * Math.sin(t * Math.PI * 2), y, z),
            )
            rag.rotation.y = -body.rotation.y
            if (w.target === '杯签感应') rag.rotateX(Math.PI / 2)
          }
          wrist.copy(rag.position)
          wrist.add(delta.set(0,0.056,0).applyQuaternion(rag.quaternion))
          colorTowel(rag, s.clean.cloth)
        }
        fist.visible = true
        fist.position.copy(wrist)
        poseArm(wrist)
        return
      }
      if (hasBasket || slicing || handling) {
        drink.visible = false
        const t =
          peer || w.walking || !w.progress
            ? 0
            : T.MathUtils.smoothstep(
                (w.progress + (s.time - w.next) * 10) / 2,
                0,
                1,
              )
        const rear = w.target === '收柠檬'
        const height = rear ? 2.09 : w.target === '洗瓜' ? 1.14 : 1.74
        wrist.set(
          side * 0.203,
          slicing ? 1.88 - 0.065 * t : 1.22 + (height - 1.22) * t,
          slicing ? -0.76 : -0.36 - (rear ? 0.16 : 0.31) * t,
        )
        if (hasBasket)
          basket.position.copy(wrist).add(new T.Vector3(0, 0.018, -0.08))
        poseArm(wrist)
        return
      }
      const cutting =
        !peer && w?.task === '手切西瓜' && !w.walking && w.hand === h
      const lifting =
        !peer &&
        w?.hand === h &&
        w.progress &&
        ['取整瓜', '取净瓜'].includes(w.task)
      if (whole.visible || cutting || lifting) {
        drink.visible = false
        const t =
          peer || !w.progress
            ? 0
            : T.MathUtils.clamp((w.progress + (s.time - w.next) * 10) / 2, 0, 1)
        const reach = T.MathUtils.smoothstep(t, 0, 1)
        whole.position.set(
          side * 0.23 * (1 - reach),
          1.16 + 0.13 * Math.sin(t * Math.PI),
          -0.37 - 0.45 * reach,
        )
        wrist.copy(whole.position)
        wrist.z += 0.105
        wrist.y -= 0.07
        if (cutting) {
          const pose = manualPose(s)
          wrist.set(pose.x, pose.y + 0.035, -0.68)
        }
        poseArm(wrist)
        return
      }
      if (c?.tool === '瓜箱' || c?.tool === '托箱') {
        drink.visible = false
        const { side: x = 0, y = 0.99, reach = crateReach } = pose ?? {}
        wrist.set(side * 0.369 + x, y + 0.03, -reach + 0.184)
        poseArm(wrist)
        return
      }
      sugarTip.visible = tipBand.visible = c?.tool === '糖嘴'
      if (sugarTip.visible)
        tipBand.material.color.set(c.washed ? 0xacf2df : 0xe58c14)
      bottle.visible = bottleCap.visible = c?.tool === '糖瓶'
      if (bottle.visible)
        bottle.material.color.setHex(
          c.expired ? 0xb23a20 : c.count ? 0xd69032 : 0xfff4d1,
        )
      if (shelfReach) {
        const { reach, drop, x, y, z } = shelfReach
        const picking = w.hand === h
        wrist.set(side * 0.236, 1.159, -0.336)
        if (picking) {
          delta
            .set(x - w.x, y, z - w.z)
            .applyAxisAngle(vertical, -body.rotation.y)
          wrist.x += (delta.x - wrist.x) * reach
          wrist.z += (delta.z - wrist.z) * reach
          wrist.y = y + drop
        } else {
          // Keep the other cup away from the knees and shelf.
          wrist.x += side * 0.11 * reach
          wrist.y += drop * 0.67
          wrist.z += 0.09 * reach
        }
        if (c?.tool === '袋摞') stack(c, wrist)
        drink.position.copy(wrist)
        wrist.z += 0.052
        poseArm(wrist)
        if (!c) return
      }
      const stroke = s.kitchen.pot.stroke
      const stirring =
        prepper &&
        !c &&
        stroke?.seat === 'prepper' &&
        stroke.hand === h &&
        !w.walking &&
        potMotion(s)
      const tipStroke = !peer && w.hand === h && w.progress &&
        (['取净糖嘴', '退糖嘴', '装净糖嘴', '拆糖嘴', '送洗糖嘴'].includes(w.task))
      const teaTarget = tipStroke
        ? w.target === '洗糖嘴'
          ? [3.093, 0.835, 0.671]
          : [counters.糖泵, 1.429, outletZ]
        : stirring?.grip
        ? [
            1.62 + 0.135 * Math.cos(stirring.angle),
            1.46,
            3.15 + 0.135 * Math.sin(stirring.angle),
          ]
        : prepper &&
          w.hand === h &&
          w.progress &&
          (w.target === '订小瓜' ? miniOrderPoint
            : w.target === '订瓜' || w.target === '订三箱'
            ? [-3.64, w.target === '订瓜' ? 1.84 : 2.23, -0.21]
            : ['收杯', '订杯'].includes(w.target)
            ? [-1.52, 1.42, 3.03]
            : w.target === '取杯'
              ? cupRackReach(s)
              : w.target === '订奶' || w.target === '订小奶'
                ? [0.205, w.target === '订奶' ? 0.69 : 0.54, 2.77]
                : teaStops[w.target])
      const reachTea = () => {
        delta.set(...teaTarget)
        body.worldToLocal(delta)
        const t = stirring?.grip
          ? 1
          : T.MathUtils.smoothstep(w.progress + (s.time - w.next) * 10, 0, 2)
        wrist.set(side * 0.236, 1.16, -0.336).lerp(delta, t)
        poseArm(wrist)
      }
      if (teaTarget && !c) reachTea()
      const straw = packControls[w?.target]
      const pulling =
        straw ??
        pocketActions.get(w?.target) ??
        (finishReach?.edge ? finishReach : null)
      const peeling = !peer && w?.task === '揭盖' && w.progress && w.hand !== h
      if (
        !peer &&
        !c &&
        w?.progress &&
        (peeling || (w.hand === h && (pulling || w.target === '接杯架')))
      ) {
        const t = T.MathUtils.smoothstep(
          w.progress + (s.time - w.next) * 10,
          0,
          2,
        )
        if (pulling)
          delta.set(pulling.x, pulling.y ?? (straw ? 0.59 : 1.102), pulling.z)
        else if (peeling) delta.set(finishReach.x, 1.46, finishReach.z)
        else delta.copy(standPoint)
        body.worldToLocal(delta)
        delta.x += side * 0.14
        delta.y += 0.095
        delta.z += 0.048
        wrist.set(side * 0.236, 1.08, -0.23).lerp(delta, t)
        poseArm(wrist)
      }
      if (peer && c?.tool === '袋摞') {
        const t = passReach(s, h, false)
        wrist.set(side * (.236 - .075 * t), 1.159 + .15 * t, -.336 - .18 * t)
        stack(c, wrist)
        wrist.x += side * .11
        fist.visible = true
        fist.position.copy(wrist)
        poseArm(wrist)
        return
      }
      if (bag.visible) {
        const t = peer ? passReach(s, h, false) : 0
        bag.position.set(
          bagGrip(h).x - side * (w.hands[1 - h] ? 0 : 0.136 * t),
          0.979 + 0.043 * t,
          bagGrip(h).z - 0.17 * t,
        )
        if (!peer && (c.cups.length || w.hand === h)) {
          const lifting = w.bagLift != null && s.time - w.bagLift < 0.25
          const dock = lifting ? w.rushBay : w.target
          const reach = lifting
            ? 1 - (s.time - w.bagLift) / 0.25
            : w.progress / 3
          if (reach > 0 && (Object.hasOwn(bays, dock) || finishReach)) {
            delta.set(
              finishReach?.x ?? bays[dock],
              finishReach?.edge ? finishReach.y - 0.16 : 0.96,
              finishReach?.z ?? 0.075,
            )
            body.worldToLocal(delta)
            bag.position.lerp(delta, reach)
            bag.position.y += 0.1 * Math.sin(reach * Math.PI)
          }
        }
        wrist.copy(bag.position)
        wrist.x += side * 0.075
        wrist.y += 0.453
        poseArm(wrist)
        return
      }
      if (waste.visible) {
        // The tie swings with the bag. Hold it through the entire walk.
        wrist.set(0, 0.185, 0)
        waste.updateMatrix()
        wrist.applyMatrix4(waste.matrix)
        fist.visible = true
        fist.position.copy(wrist)
        poseArm(wrist)
        return
      }
      if (
        !peer &&
        !c &&
        (w.target === '清洗站' || w.target === '冲洗搅拌机') &&
        w.progress > 0 &&
        (w.hand === h || w.task === '洗双手')
      ) {
        const t =
          (w.progress + (s.time - w.next) * 10) / (w.task === '洗双手' ? 5 : 2)
        const reach = T.MathUtils.smoothstep(t, 0, 0.39)
        const scrub = Math.sin(t * Math.PI * 4) * side
        wrist.set(
          side * (0.236 - 0.18 * reach) - 0.074 * reach,
          1.146 - 0.035 * reach + scrub * 0.016,
          -0.25 - reach * 0.39 + scrub * 0.025,
        )
        if (w.target === '冲洗搅拌机') {
          wrist.lerp(
            body.worldToLocal(
              new T.Vector3(standPoint.x, s.blender.stand ? 0.49 : 0.66, 2.8),
            ),
            reach,
          )
        }
        fist.visible = true
        fist.position.copy(wrist)
        poseArm(wrist)
        return
      }
      if (dipping && !c) {
        // Bring the shared ladle from the pot to the rim of the other hand.
        const t = T.MathUtils.clamp(
          (w.progress + (s.time - w.next) * 10) / 8,
          0,
          1,
        )
        const reach = T.MathUtils.smoothstep(t, 0.19, 0.76)
        dip.show({ tool: '珍珠勺', count: t > 0.16 && t < 0.935 })
        const g = dip.group
        g.position.set(
          side * (0.075 - 0.21 * reach),
          w.target === '珍珠盒'
            ? 1.665 - 0.243 * reach + 0.132 * Math.sin(t * Math.PI)
            : 1.247 + 0.175 * reach + 0.112 * Math.sin(t * Math.PI),
          -0.786 + 0.38 * reach,
        )
        g.rotation.set(
          0,
          side * 0.5,
          -side * 1.75 * T.MathUtils.smoothstep(t, 0.72, 0.97),
        )
        wrist.set(0, 0.067, 0.24).applyQuaternion(g.quaternion).add(g.position)
        fist.visible = true
        fist.position.copy(wrist)
        poseArm(wrist)
        return
      }
      if (jugMesh && pad != null) {
        if (pad == null) drink.position.set(side * 0.236, 1.159, -0.336)
        wrist.set(side * 0.139, 0.15, 0)
        body.worldToLocal(jugMesh.localToWorld(wrist))
        fist.visible = true
        fist.position.copy(wrist)
        poseArm(wrist)
      }
      if (c && pad != null) {
        lid.visible = rod.visible = false
        label(c.label)
        return
      }
      if (c) {
        if (!shelfReach)
          drink.position.set(
            side * 0.236,
            1.159 +
              (w.task === '摇茶' && w.hand === h
                ? 0.052 * Math.sin(s.time * 24)
                : 0),
            -0.336,
          )

        if (
          !peer &&
          w.hand === h &&
          (w.task === '装袋' || (c.catchTray && w.task !== '按签分瓜')) &&
          w.progress &&
          (c.catchTray || Object.hasOwn(bays, w.target))
        ) {
          const t = T.MathUtils.clamp(
            (w.progress + (s.time - w.next) * 10) / 2,
            0,
            1,
          )
          const reach = T.MathUtils.smoothstep(t, 0, 0.85)
          drink.position.x *= 1 - 0.8 * reach
          if (c.catchTray) {
            const pouring = w.task === '补瓜'
            drink.position.z -= (pouring ? 0.57 : 0.35) * reach
            drink.position.y +=
              0.13 * Math.sin(t * Math.PI) + (pouring ? 0.21 : -0.108) * reach
            if (pouring)
              drink.rotation.x = -1.42 * T.MathUtils.smoothstep(t, 0.42, 1)
          } else {
            drink.position.z -= 0.46 * reach
            drink.position.y += 0.23 * Math.sin(t * Math.PI) + 0.085 * reach
          }
          wrist.copy(drink.position)
          wrist.z += 0.089
          poseArm(wrist)
        }
        if (
          (peer || prepper) &&
          c.tool === '瓜盆' &&
          tipBasin(body, drink, c, side, s, 0.085)
        ) {
          wrist.copy(drink.position)
          wrist.z += 0.095
          poseArm(wrist)
        }
        const offering = peer && passReach(s, h, false)
        if (offering)
          drink.position.lerp(delta.set(side * 0.152, 1.29, -0.54), offering)
        if (peer && ['标签', '杯盖', '五连杯'].includes(c.tool)) {
          wrist.copy(drink.position)
          if (c.tool === '标签') wrist.z += 0.08
          else {
            wrist.x += side * 0.1
            wrist.y += c.tool === '杯盖' ? 0.03 : 0.09
            fist.visible = true
            fist.position.copy(wrist)
          }
          poseArm(wrist)
        }
        if (jugMesh || (peer && c.tool === '定量奶壶')) {
          const anchor = jugMesh || meterAnchor
          if (!jugMesh && offering)
            meterAnchor.position.lerp(delta.set(side * 0.152, 1.29, -0.54), offering)
          wrist.set(side * 0.144, jugMesh ? 0.15 : 0, 0)
          body.worldToLocal(anchor.localToWorld(wrist))
          fist.visible = true
          fist.position.copy(wrist)
          poseArm(wrist)
        }
        if (
          teaTarget &&
          (tipStroke || tea?.g?.visible || c?.tool === '干珠盒' || c?.tool === '整包杯')
        ) {
          reachTea()
          drink.position.copy(wrist)
        }
        if (
          tea?.g?.visible ||
          c.tool === '干珠盒' ||
          (offering && ['奶盒', '瓜盆', '捣棒', '整包杯'].includes(c.tool))
        )
          reachDrink(drink, c.tool === '捣棒')
        if (bottle.visible || (sugarTip.visible && !peer)) {
          wrist.copy(drink.position)
          wrist.x += side * 0.064
          wrist.z += 0.04
          fist.visible = true
          fist.position.copy(wrist)
          poseArm(wrist)
        }
        if (c.tool === '卷膜') {
          if (finishReach && w.hand === h) {
            const t = T.MathUtils.smoothstep(
              w.progress + (s.time - w.next) * 10,
              0,
              2,
            )
            delta.set(finishReach.x, finishReach.y - 0.12, finishReach.z + 0.09)
            body.worldToLocal(delta)
            drink.position.lerp(delta, t)
            if (w.target !== '压盖开关') drink.rotation.z = (t * Math.PI) / 2
          }
          reachDrink(drink)
        }
        rod.visible = c.tool === '捣棒'
        if (peer && rod.visible && c.stroke?.day === s.day) {
          const age = s.time - c.stroke.time
          const spot = pads[c.stroke.id]
          if (spot && age >= 0 && age < 0.36) {
            const lift = 0.265 * T.MathUtils.smoothstep(age, 0, 0.17)
            delta.set(spot[0] + (c.stroke.offset || 0), 1.07 + lift, spot[1])
            body.worldToLocal(delta)
            drink.position.lerp(
              delta,
              1 - T.MathUtils.smoothstep(age, 0.17, 0.36),
            )
            wrist.copy(drink.position)
            wrist.y += 0.205
            wrist.z += 0.044
            poseArm(wrist)
          }
        }
        shell.visible =
          !rod.visible &&
          !sugarTip.visible &&
          !bottle.visible &&
          c.tool !== '标签' &&
          c.tool !== '五连杯' &&
          c.tool !== '干珠盒' &&
          c.tool !== '整包杯' &&
          c.tool !== '瓜盆' &&
          c.tool !== '分茶壶' &&
          c.tool !== '冰斗' &&
          c.tool !== '卷膜' &&
          c.tool !== '杯盖' &&
          c.tool !== '珍珠勺' &&
          c.tool !== '定量奶壶' &&
          c.tool !== '奶盒' &&
          !tea?.g?.visible
        shell.material.color.set(
          c.milk ? 0xeccca1 : c.fruit ? 0xdb5741 : 0xbe7435,
        )
        if (!c.tool && !c.atBlender) {
          const receiving =
            (peer && s.peerPour?.[1 - h] === '手中') ||
            w.hands[1 - h]?.drop?.hand != null ||
            (c.dropFruit?.pad === '手中' &&
              c.dropFruit.day === s.day &&
              s.time - c.dropFruit.at < 0.39 &&
              !c.lid &&
              !melonHits(c))
          if (!peer && w.walking && w.carryYaw != null) {
            const grip = gripOffset(h, w.tucked)
            drink.position.x = grip.x
            drink.position.z = grip.z
          }
          if (receiving) drink.position.set(side * 0.095, 1.02, -0.44)
          else drink.position.y -= 0.14
          if (peer) {
            const age = scoopAge(s, w.hands, h, w.seat, s.partner.dirty)
            if (!offering && !w.passing && !job && age >= 0 && age < 0.53) {
              const extend =
                T.MathUtils.smoothstep(age, 0, 0.17) *
                (1 - T.MathUtils.smoothstep(age, 0.33, 0.53))
              drink.position.lerp(delta.set(side * 0.105, 1.04, -0.54), extend)
            }
            if (
              w.meeting &&
              !receiving &&
              !job &&
              restingCup(s, c) &&
              !s.peerPour?.some((i) => i != null)
            ) {
              meetCup(drink.position, h, w.meeting, s, w.seat, false)
            } else if (w.passing && !receiving) tuckCup(drink.position, h, w.passing)
            const lift = strokeLift(c, s.time)
            drink.position.y += lift
            drink.rotation.z = lift * 2
          }
          grip.visible = glass.visible = layers.visible = true
          shell.visible = false
          lid.position.y = 0.29
          wrap.position.y = 0.146
          const { base, depth } = contents.fill(
            s,
            c,
            job,
            peer ? w.audio : null,
          )
          contents.fluid(c, base, depth, 0, s.time)
          if (!peer && w.pocketLift != null && pulling && w.hand === h) {
            const elapsed = s.time - w.pocketLift
            delta.set(
              pulling.x,
              0.975 + 0.34 * T.MathUtils.smoothstep(elapsed, 0, 0.16),
              pulling.z,
            )
            body.worldToLocal(delta)
            drink.position.lerp(
              delta,
              1 - T.MathUtils.smoothstep(elapsed, 0.16, 0.4),
            )
          }
          if (!peer && w.standLift != null && w.hand === h) {
            const elapsed = s.time - w.standLift
            delta.copy(standPoint)
            delta.z -= 0.17 * T.MathUtils.smoothstep(elapsed, 0, 0.14)
            body.worldToLocal(delta)
            drink.position.lerp(
              delta,
              1 - T.MathUtils.smoothstep(elapsed, 0.1, 0.25),
            )
          }
          if (finishReach && w.hand === h) {
            const t = T.MathUtils.clamp(
              (w.progress + (s.time - w.next) * 10) / 2,
              0,
              1,
            )
            // Lift clear of drinks on the row before reaching over it.
            delta.set(finishReach.x, finishReach.y ?? 1.29, finishReach.z)
            body.worldToLocal(delta)
            drink.position.lerp(delta, T.MathUtils.smoothstep(t, 0, 0.85))
            drink.position.y += 0.09 * Math.sin(t * Math.PI)
          }
          if (dipping) drink.position.set(side * 0.135, 1.045, -0.406)
          if (job) poseDose(drink, h, base + depth)
          reachDrink(drink)
        }
        if (peer) {
          blenderPose(s, c)
          if (c.atBlender) {
            glass.visible = grip.visible = true
            shell.visible = false
            wrap.position.y = 0.19
            reachDrink(drink)
          }
        }
        lid.visible = !!c.lid
        if (c.lid) coverShape(lid, c, cream)
        if (peer && c.lid && c.label?.qty > 1)
          capTicket ??= lidNumber(lid, 0.009)
        capTicket?.(c.label?.qty > 1 ? c.label : null)
        if (c.lid && (peer || w.task !== '揭盖')) pressPose(lid, c, s.time)
        else if (!peer) {
          const t =
            w.task === '揭盖' && w.progress && w.hand === h
              ? T.MathUtils.smoothstep(
                  w.progress + (s.time - w.next) * 10,
                  1,
                  2,
                )
              : 0
          lid.position.x = -0.12 * t
          lid.position.y = 0.29 + 0.09 * t
          lid.rotation.z = 0.85 * t
        }
        if (c.tool === '冰桶' || c.tool === '冰斗') {
          const isBucket = c.tool === '冰桶'
          const model = isBucket ? bucket.model : doser.model
          if (isBucket) model.rotation.x = 0
          if (isBucket && finishReach?.edge && w.hand === h) {
            delta.set(finishReach.x, finishReach.y + 0.11, finishReach.z)
            body.worldToLocal(delta)
            const reach = T.MathUtils.smoothstep(
              w.progress + (s.time - w.next) * 10,
              0,
              2,
            )
            model.position.lerp(delta, reach)
            if (w.task === '瓜台铺冰' || w.task === '补冰')
              model.rotation.x = -1.65 * reach
          }
          wrist.set(0, isBucket ? 0.222 : -0.104, isBucket ? 0 : 0.041)
          body.worldToLocal(model.localToWorld(wrist))
          fist.visible = true
          fist.position.copy(wrist)
          poseArm(wrist)
        }
        label(c.label)
      }
    }
  })
  let lastTime, pose, finishReach
  return (s, other, poseDose, jobs) => {
    const w = peer ? other : prepper ? s.prepper : s.staff
    teaModes.forEach(
      (m, i) =>
        (m.visible =
          !!w &&
          (w.handBrew && w.teaDuty && !s.loader
            ? 8 + Number(!!w.teaSupply) + 2 * Number(!!s.prepPage && !!w.teaQueue)
            : Number(!!w.teaDuty) + 2 * Number(!!w.teaSupply) +
              4 * Number(!!s.prepPage && !!w.teaQueue)) === i),
    )
    cleanModes.forEach(
      (m, i) =>
        (m.visible =
          !!w && Number(!!w.autoClean) + 2 * Number(!!w.recycle) === i),
    )
    duty.forEach((m, i) => (m.visible = i === (!w ? 0 : w.active ? 1 : 2)))
    const handlesFruit = !!w && (prepper || !s.prepper)
    prepModes.forEach(
      (m, i) =>
        (m.visible =
          handlesFruit && (w.receive ? 2 : Number(!!w.fruitPrep)) === i),
    )
    fruitModes.forEach(
      (m, i) => (m.visible = handlesFruit && Number(!!w.fruitRunner) + (w.fruitLeft ? 2 : 0) + (w.fruitRight ? 4 : 0) === i),
    )
    iceModes.forEach(
      (m, i) =>
        (m.visible =
          !!w &&
          (w.coolOnce ? 3 : w.forecastIce ? 2 : Number(!!w.refill)) === i),
    )
    bags.forEach(
      (m, i) =>
        (m.visible = !!w && (w.earlyBag ? 2 : Number(!!w.bagging)) === i),
    )
    modes.forEach(
      (m, i) =>
        (m.visible =
          !!w &&
          (w.assignment ?? 0) + (w.collectStand ? assignments.length : 0) ===
            i),
    )
    hire.visible = !w
    run.visible = !!w?.active
    rest.visible = !!w && !w.active
    body.visible = !!w
    if (!w) {
      if (peer) showHands.forEach((show) => show(s, null))
      return
    }
    const carryingStation = peer && tray.children.length > 0
    for (const part of supports) part.visible = carryingStation
    shelfReach = peer || prepper ? null : shelfMotion(s, w)
    const kneeling =
      !peer &&
      !w.walking &&
      ((w.task === '擦台' && w.target === '壶座') ||
        (w.progress && ['干珠架', '订干珠', '订奶', '订小奶'].includes(w.target)))
    const recycling = !peer && w.task === '倒废杯' && !w.walking
    const drop = recycling
      ? 0.39 *
        T.MathUtils.smoothstep(w.progress + (s.time - w.next) * 10, 0, 1.5)
      : kneeling
        ? 0.65
        : !peer && w.target === '冲洗搅拌机' && w.progress
          ? s.blender.stand
            ? 0.49
            : 0.33
          : (shelfReach?.drop ?? 0)
    body.position.set(w.x, -drop, w.z)
    pose = prepper ? receiverPose(s) : null
    finishReach =
      !peer && w.progress
        ? w.target === '封杯' || w.target === '出餐'
          ? finishPoint(s, w.target)
          : supplyReach(s, w.target, w.finishSide)
        : null
    const pocket =
      !peer &&
      (w.progress || w.pocketLift != null) &&
      (packControls[w.target] ?? pocketActions.get(w.target))
    if (peer) body.rotation.y = w.yaw
    else if (w.walking && w.carryYaw != null) {
      body.rotation.y = w.carryYaw
      lastTime = s.time
    } else if (pose) body.rotation.y = pose.yaw
    else {
      const yaw =
        w.walking && w.heading != null
          ? w.heading
          : pocket
            ? Math.atan2(w.x - pocket.x, w.z - pocket.z)
            : finishReach
              ? Math.atan2(w.x - finishReach.x, w.z - finishReach.z)
              : w.target === '旧纸板' && w.progress
                ? Math.PI / 2
                : Number.isInteger(w.target) && w.progress
                  ? Math.atan2(w.x - pads[w.target][0], w.z - pads[w.target][1])
                  : Object.hasOwn(bays, w.target) && w.progress
                    ? Math.atan2(w.x - bays[w.target], w.z - 0.075)
                    : w.back
                      ? Math.PI
                      : 0
      const turn = yaw - body.rotation.y
      const dt = s.time - lastTime
      if (!(dt >= 0 && dt < 0.4)) body.rotation.y = yaw
      else
        body.rotation.y +=
          Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-16 * dt))
      lastTime = s.time
    }
    const bend = Math.acos(1 - drop / 0.844)
    feet.forEach(({ leg, thigh, shin }, i) => {
      leg.position.y = 0.906 + drop
      const stride = w.walking
        ? (i ? 1 : -1) * 0.32 * Math.sin(10 * w.walked)
        : 0
      leg.rotation.x = pose ? 0 : stride
      leg.rotation.z = pose ? stride * 0.42 : 0
      thigh.rotation.x = bend
      shin.rotation.x = -bend
      thigh.position.y = drop - 0.211 * Math.cos(bend)
      shin.position.y = -0.844 + 0.211 * Math.cos(bend)
      thigh.position.z = shin.position.z = -0.211 * Math.sin(bend)
    })
    showHands.forEach((show, h) =>
      show(s, w, poseDose, jobs?.[h + (peer ? 2 : 4)]),
    )
    if (carriedScoop) {
      const { model } = carriedScoop
      model.visible = w.hands[0]?.tool === '瓜勺'
      model.position.set(-0.22, 1.1, -0.55)
      model.rotation.set(0.44, -0.25, 0, 'YXZ')
      for (const reach of reachSpoon) reach(model.visible ? { model, hand: 0 } : null)
    }
    // Resolve both cup poses before reaching across with either hand.
    if (peer) {
      // Both handles have their current pose now, independent of hand order.
      for (const move of w.bagMoves ?? []) if (move) reachBag[move.h](move)
      const grip = spoon(s, peerCups, w.hands, w.seat, s.partner.dirty)
      for (const reach of reachSpoon) reach(grip)
      if (carryingStation) for (const arm of arms) arm.holdStation()
    }
  }
}

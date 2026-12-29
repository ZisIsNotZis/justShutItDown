import { menuKey, menuFaces } from '../../src/counter-controls.js'
import { stride, dwell } from '../../src/bands.js'
import { visitStation, trackPad } from '../../src/station-walk.js'
import bounds from '../../src/station-bounds.json' with { type: 'json' }
import { doseRails, doseStep, doseDistanceHint } from '../../src/counter-dose.js'
import { carryStep, passStep, staffPassDelay, loadKind } from '../../src/aisle.js'
import { staffSpace, doseLane } from '../../src/staff-space.js'
import { beyondFixed } from '../../src/fixed-reach.js'
import { keepInShop } from '../../src/stance.js'
import { pairStart, inPairReach } from '../../src/paired.js'
import { act, tick, operate } from '../../src/shop.js'
import { pads, refillPad } from '../../src/prep.js'
import { carrying } from '../../src/supply.js'
import { rear } from '../../src/drinks.js'
import { pocketActions } from '../../src/bag-pocket.js'
import { bays } from '../../src/packing.js'
import {
  stationPoint,
  outOfReach,
  interactionRange,
  printerHome,
  printerTravel,
} from '../../src/layout.js'
function centre([x, , , right]) {
  return (x + right) / 2
}
const front = {
  摇茶机: 0.69,
  装压盖: centre(bounds.装压盖),
  改装封膜: centre(bounds.压盖开关),
  压盖开关: centre(bounds.压盖开关),
  左盖仓: 1.72,
  右盖仓: 2.04,
  ...bays,
  甲位吸管: bays.甲位,
  乙位吸管: bays.乙位,
  甲位封袋: bays.甲位,
  乙位封袋: bays.乙位,
  打包袋: 2.39,
  出餐: 2.34,
  整摞袋: 2.39,
  撑袋架: 3.745,
  茶阀: 0,
  排茶: -0.219,
  封杯: 1.72,
  取杯: -1.78,
  小茶包: 0.625,
  烧水机: -0.525,
  按单烧水: -0.525,
  补到三升: -0.525,
  续烧一升: -0.525,
  补水开关: -0.525,
  泡茶: 0,
  茶包: 0.625,
  取茶渣: 0,
  备茶桶: 0.68,
  备桶取渣: 0.68,
  备桶提篮器: 0.68,
  空桶自补: 0.68,
  装备料屏: 3.33,
  店员管茶: centre(bounds.店员管茶),
  茶单范围: centre(bounds.店员管茶),
  订茶: 0.625,
  大口阀: 0.067,
  壶座: 0.067,
  五杯锤: -1.4,
  洗锤头: centre(bounds.洗锤头),
  联动泵: -1.4,
  整排自启: -1.4,
  读签秤: -0.405,
  定量壶嘴: -0.405,
  取瓜: -4.03,
  洗瓜: -3.53,
  切瓜: -3,
  切配机: -3,
  店员清皮: -2.91,
  清果皮: -3.29,
  订瓜: -3.64,
  订三箱: -3.64,
  清洗站: 2.94,
  洗糖嘴: 2.94,
  倒掉: -3.97,
  扎袋: -3.94,
  五连杯: -2.16,
  瓜盆: -1.54,
  接瓜盒: -2.4,

  请店员: 1.4,
  接杯区域: centre(bounds.接杯区域),
  空台接杯: centre(bounds.接杯区域),
  店员装袋: 1.4,
  店员补冰: 1.4,
  店员分瓜: -2.4,
  店员备瓜: -3.55,
  请备料员: -4.01,
  店员补杯: -4.01,
  取净壶: 2.94,
  抹布: 2.94,
  旧纸板: centre(bounds.旧纸板),
  拖把: centre(bounds.拖把),
  地面积茶: centre(bounds.地面积茶),
  捣棒: -0.92,
  原位洗棒: -0.96,
  暴锤: -1.1,
  柠檬片: centre(bounds.柠檬片),
  捶皮: centre(bounds.捶皮),
  台上制冰: 1.1,
  制冰加十: 1.1,
  制冰加一: 1.1,
  打烊: 4.04,
  定量阀: 3.47,
  接单开关: 2.34,
}
const back = {
  红茶包: -2.055,
  泡红茶: -2.055,
  店员红壶: -2.055,
  店员接红茶: -1.931,
  接红茶: -2.055,
  接红尾茶: -2.055,
  双杯红茶: -2.055,
  洗红壶: -2.055,
  动线屏: -1.57,
  ...rear,
  单杯奶糖: (rear.鲜奶 + rear.糖泵) / 2,
  读签头: rear.糖泵,
  订干珠: 2.25,
  干珠架: 2.25,
  收干珠: -2.055,
  清锅: 1.62,
  珍珠份量: rear.珍珠锅,
  珍珠盒: 2.25,
  洗珍珠盒: 2.25,
  奶架: 0.86,
  开早订奶: 0.86,
  撤余奶: 0.63,
  收奶: -1.52,
  订奶: 0.205,
  订小奶: 0.205,
  店员奶糖: rear.鲜奶,
  糖瓶架: -0.47,
  双取白瓶: -0.47,
  双瓶归架: -0.47,
  双瓶换糖: centre(bounds.糖浆交接),
  白糖瓶: -0.47,
  加急换糖: centre(bounds.加急换糖),
  糖浆交接: centre(bounds.糖浆交接),
  制冰机: -2.64,
  四份冰: centre(bounds.四份冰),
  上架melon: -0.465,
  上架jasmine: -0.465,
  收货: -3.82,
  收茶: -1.52,
  收杯: -1.52,
  收袋: -1.52,
  订袋: -1.52,
  订杯: -1.52,
  厨余桶: 3.54,
}
export function approachPoint(s, id, stand, physical) {
  const approach = (x, z = stand) => [x, z]
  if (menuKey(id)) return approach(menuFaces[menuKey(id)][0], 1.3)
  if (id === '撤冰清洗') id = '加冰'
  if (typeof id === 'number' && pads[id]?.[1] > 2) return approach(pads[id][0], 2.2)
  if (id === '揭盖') id = '封杯'
  if (id === '标签机' || id === '双贴卷')
    return approach(printerHome + (s.printerNear ? printerTravel : 0))
  else if (id === '双列杯架' || id === '整包杯') {
    const [x, z] = stationPoint(s, '取杯')
    return approach(x, z > 2 ? 2.2 + (z - 3.21) : stand + z)
  } else if (Object.hasOwn(s.layout, id)) {
    const [x, z] = stationPoint(s, id)
    return approach(x, z > 2 ? 2.2 + (z - 3.21) : stand + z)
  } else if (typeof id === 'string' && id.startsWith('收备料款')) {
    return approach(2.34)
  } else if (pocketActions.has(id)) return approach(pocketActions.get(id).x)
  else if (id in back) return approach(back[id], physical && id === '收货' ? 2 : 2.2)
  else if (pairStart(id) != null) return approach(pads[pairStart(id)][0] + 0.16)
  else if (refillPad(id) != null)
    return approach(pads[refillPad(id)][0], Math.max(stand, 1.72))
  else return approach(typeof id === 'number' ? pads[id][0] : front[id])
}
export function operator(
  s,
  stand = 1.54,
  observe = () => {},
  reach = 0,
  timed = false,
  physical = false,
) {
  const player = { x: 0, z: 1.54 }
  let walked = 0,
    blocked = 0,
    actions = 0
  const wait = (dt) => {
    while (dt > 1e-8) {
      const d = Math.min(dt, 0.1)
      const tips = doseLane(s, player, s.time)
      tick(s, d, tips.length ? [player, ...tips] : player)
      dwell(s, 0, player, d)
      observe(s, d)
      if (s.staff?.task === '借过一下！') blocked += d
      dt -= d
    }
  }
  // Feed the real collision and reach predicates at a fixed simulation
  // cadence. Camera aim and the choice of target remain scripted.
  function walk(x, z, yaw = player.yaw ?? 0, aiming = false) {
    const load = loadKind(s, s.moving)
    let elapsed = 0
    while (true) {
      const dx = x - player.x,
        dz = z - player.z,
        d = Math.hypot(dx, dz)
      const turn = yaw - (player.yaw ?? 0)
      if (
        // A colleague can block the ideal standing point even when the
        // target is reachable. Only station actions recheck reach below.
        (d < 0.001 ||
          (elapsed > staffPassDelay && d < 0.08) ||
          (aiming &&
            elapsed > 8 &&
            d < 0.2 &&
            s.staff?.task === '借过一下！')) &&
        Math.abs(turn) < 0.001
      )
        return
      if (!Number.isFinite(d) || elapsed > 8)
        throw Error(
          JSON.stringify({ x, z, yaw, player, staff: s.staff?.task, load }),
        )
      const speed = load ? 1.43 : 2.25
      const dt = Math.min(0.05, Math.max(d / speed, Math.abs(turn) / 5))
      const k = d ? Math.min((dt * speed) / d, 1) : 0
      const proposed = keepInShop({
        x: player.x + dx * k,
        z: player.z + dz * k,
        yaw:
          (player.yaw ?? 0) +
          Math.sign(turn) * Math.min(Math.abs(turn), dt * 5),
      })
      const rails = doseRails(s.hands, player)
      const to = doseStep(s.hands, player, proposed, rails)
      const space = staffSpace(s)
      const pos =
        !load && !rails.length && elapsed >= staffPassDelay
          ? passStep(player, to, null, space, [s.staff, s.prepper])
          : carryStep(player, to, load, null, space, false, rails)
      stride(s, 0, pos.x - player.x, pos.z - player.z)
      walked += Math.hypot(pos.x - player.x, pos.z - player.z)
      Object.assign(player, pos)
      wait(dt)
      elapsed += dt
    }
  }
  function move(x, z = stand, aiming = false) {
    if (physical) {
      // Clear the delivery wall before turning the 74 cm case.
      if (carrying(s) && player.yaw) {
        walk(-3.38, 1.7)
        walk(-3.38, 1.7, 0)
      }
      return walk(x, z, z >= 2 ? Math.PI : 0, aiming)
    }
    const dx = x - player.x,
      dz = z - player.z
    const dist = Math.hypot(dx, dz)
    if (!Number.isFinite(dist)) throw Error('未知工位')
    const t = dist / (carrying(s) ? 1.43 : 2.25)
    walked += dist
    const steps = Math.ceil(t / 0.08)
    for (let i = 0; i < steps; i++) {
      stride(s, 0, dx / steps, dz / steps)
      player.x += dx / steps
      player.z += dz / steps
      wait(t / steps)
    }
  }
  function approach(x, z) {
    move(Math.max(x - reach, Math.min(x + reach, player.x)), z, true)
  }
  function use(id, h = 0) {
    const [x, z] = approachPoint(s, id, stand, physical)
    approach(x, z)
    wait(0.14)
    if (physical) {
      const warning = doseDistanceHint(s.hands[h], id, player)
      if (warning) throw Error(warning)
      const pair = pairStart(id)
      const pad = typeof id === 'number' ? id : refillPad(id)
      const far =
        pad != null &&
        Math.hypot(player.x - pads[pad][0], player.z - pads[pad][1]) >
          interactionRange
      if (
        far ||
        (pair != null && !inPairReach(player, pair, interactionRange)) ||
        outOfReach(s, player, id) ||
        beyondFixed(player, id, interactionRange)
      )
        throw Error('够不到 ' + id + JSON.stringify(player))
    }
    actions++
    visitStation(s, 0, id)
    const finish = trackPad(s, 0, id, h)
    const message =
      timed && ['鲜奶', '糖泵', '接红茶', '接红尾茶', '单杯奶糖', '读签头'].includes(id) ? operate(s, id, h) : act(s, id, h)
    finish?.()
    return message
  }
  const seq = (...ids) => ids.forEach((id) => use(id))
  function until(done, limit = 100) {
    const at = s.time
    while (!done()) {
      if (s.time - at > limit)
        throw Error(
          JSON.stringify({
            time: s.time,
            player,
            staff: s.staff,
            prepper: s.prepper,
            slots: s.slots,
            press: s.press,
            jug: s.jug,
            hands: s.hands,
            leaves: s.leaves,
          }),
        )
      wait(0.1)
    }
  }

  function makeWay(w) {
    const {yieldKey:key,yieldDistance:d}=w
    if(!key || !d || w.yieldSeat!==0) return false
    const x=Math.cos(player.yaw??0), z=Math.sin(player.yaw??0)
    const [dx,dz]={A:[-x,z],D:[x,-z],S:[z,x],W:[-z,-x]}[key]
    walk(player.x+d*dx,player.z+d*dz)
    return true
  }
  return {
    makeWay,
    pose:()=>({...player,pitch:-.35}),
    wait,
    move,
    use,
    seq,
    until,
    stats: () => ({ walked, blocked, actions }),
  }
}

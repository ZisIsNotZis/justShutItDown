import { redBatch } from './staff-red.js'
import { basketStage } from './basket-cycle.js'
import { dutyControls } from './duty-controls.js'
import { blackStage } from './black-pot-state.js'
// Control faces in world metres, plus the nearest edges of their clickable
// housings. Use a box rather than a point for the very wide order screen.
export const orderFace = [2.34, 1.68, -0.29]
export const heaterX = -0.525
export const tapFace = [0, 1.407, 0.314]
export const refillFace = [heaterX, 1.105, -0.125]
export const sensorFace = [0.235, 1.316, 0.142]
const tapBox = [...tapFace, 0.23, 0.15, 0.018]
const orderBox = [...orderFace, 1.53, 0.75, 0]
const controls = {
  街坊作证: [-1, 2.23, -0.36, 1.5, 0.45, 0],
  茶阀: tapBox,
  小流量: tapBox,
  杯签感应: [...sensorFace, 0.26, 0.22, 0.045],
  烧水机: [heaterX, 1.4, -0.118, 0.38, 0.97, 0],
  补到三升: [...refillFace, 0.326, 0.115, 0],
  续烧一升: [...refillFace, 0.326, 0.115, 0],
  按单烧水: [...refillFace, 0.326, 0.115, 0],
  补水开关: [...refillFace, 0.326, 0.115, 0],
  接单开关: orderBox,
  接校庆: orderBox,
  推校庆: orderBox,
}
const carton = [heaterX, 1.45, -0.073, 0.46, 1.24, 0]
export function beyondControl(s, pose, id, range) {
  const key = menuKey(id)
  if (key) {
    const [x, y, z, w, h] = menuFaces[key]
    return (
      Math.hypot(
        Math.max(0, Math.abs(pose.x - x) - w / 2),
        Math.max(0, Math.abs(y - 1.57) - h / 2),
        pose.z - z,
      ) >
      range + 1e-6
    )
  }
  if (!Object.hasOwn(controls, id)) return false
  const [x, y, z, w, h, d] =
    id === '烧水机' && s.cartons?.烧水机 ? carton : controls[id]
  return (
    Math.hypot(
      Math.max(0, Math.abs(pose.x - x) - w / 2),
      Math.max(0, Math.abs(y - 1.57) - h / 2),
      Math.max(0, pose.z - z - d),
    ) >
    range + 1e-6
  )
}

// Only changes to the switch itself invalidate a click. A filling boiler
// and a live queue change every frame, even with nobody touching controls.
export const switches = {
  ...dutyControls,
  街坊作证: (s) => s.book.host?.event ?? (s.phase === 'prep' ? '未约' : '已过开早'),
  取茶渣: (s) => basketStage(s.leaves) || '无湿茶包',
  备桶取渣: (s) => basketStage(s.reserve?.leaves) || '无湿茶包',
  扩容仓: (s) => s.iceBank == null ? '未安装' : s.iceBank ? '蓄冰中' : '停蓄',
  洗退冰槽: (s) => s.ice?.returnWash
    ? '洗消中'
    : s.ice?.returnUsed || s.ice?.reserveAges?.length
      ? '第 ' + (s.ice.returnSerial || 1) + ' 次退冰 · 剩 ' + (s.ice.reserveAges?.length || 0) + ' 份'
      : '已净',
  撤冰清洗: (s) =>
    s.ice?.wash
      ? '冲洗中'
      : (s.ice?.bin ?? 0) + ' 份冰' + (s.maker?.on ? ' · 制冰中' : ''),
  红茶包: (s) =>
    s.redStock?.count
      ? '余 ' + s.redStock.count + ' 包'
      : s.redStock?.eta == null
        ? '空架'
        : s.redStock.eta
          ? '在途'
          : '到货',
  店员接红茶: (s) => [!!s.staff?.active, !!s.staff?.redTap].join('/'),
  店员红壶: (s) => {
    const duty = s.prepper?.redOrder
    const plan = duty === true ? redBatch(s) : duty
    return [redState(s), s.blackPot?.ready, !!duty, duty?.id, plan?.id, plan?.left].join('/')
  },
  泡红茶: (s) => redState(s),
  洗红壶: (s) => redState(s),
  接红茶: (s) => redState(s),
  接红尾茶: (s) => [redState(s), s.blackPot?.ready].join('/'),
  接单开关: (s) =>
    s.phase === 'prep' ? '未开门' : s.book.accepting ? '接单中' : '已停单',
  烧水机: (s) => (s.boiler.on ? '烧水中' : '已关机'),
  补水开关: (s) =>
    s.boiler.limit == null
      ? s.boiler.hold
        ? '已停补'
        : '自动补水'
      : '预订 ' +
        s.boiler.limit +
        ' 升' +
        (s.boiler.hold ? '已停补 · 余 ' + s.boiler.litres + ' 升' : '烧够停补'),
  杯签感应: (s) =>
    s.sensor == null ? '未安装' : s.sensor ? '感应开' : '感应关',
}

function redState(s) {
  const stage = blackStage(s)
  return stage === '可接茶' ? '余 ' + s.blackPot.ml + ' ml' : stage
}

// Rear menu locations do not depend on recipe declaration order.
const board = [
  'lemon',
  'cloud',
  'melonFoam',
  'pearlSnow',
  'sunset',
  'pink',
  'melon',
  'jasmine',
  'latte',
  'snow',
  'foam',
  'boba',
  'pearlCloud',
  'melonLemon',
]
export const blenderX = 2.85
export const menuFaces = Object.fromEntries(
  board.map((key, i) => [
    key,
    [
      -0.465,
      1.953 - (i - 6) * 0.145,
      key === 'melonLemon' ? 3.09 : key === 'lemon' ? 3.14 : 3.24,
      0.68,
      0.13,
    ],
  ]),
)
menuFaces.pearlSunset = [1.84, 2.71, 2.87, 0.68, 0.13]
menuFaces.pearlPink = [1.84, 2.56, 2.87, 0.68, 0.13]
menuFaces.warmBoba = [1.84, 2.41, 2.87, 0.68, 0.13]
menuFaces.warmLatte = [1.84, 2.26, 2.87, 0.68, 0.13]
menuFaces.warmLemon = [1.84, 1.96, 2.87, 0.68, 0.13]
menuFaces.hotPearl = [1.84, 2.11, 2.87, 0.68, 0.13]
menuFaces.blackFoam = [-2.56, 2.76, 2.82, 0.512, 0.128]
menuFaces.blackCloud = [-2.56, 2.92, 2.82, 0.512, 0.128]
menuFaces.blackLemon = [-2.56, 2.44, 2.82, 0.512, 0.128]
menuFaces.hotBlackLemon = [-2.56, 2.60, 2.82, 0.512, 0.128]
menuFaces.warmBlackMilk = [-2.56, 1.96, 2.82, 0.512, 0.128]
menuFaces.warmBlackPearl = [-2.56, 1.80, 2.82, 0.512, 0.128]
menuFaces.blackMilk = [-2.56, 2.28, 2.82, 0.512, 0.128]
menuFaces.blackPearl = [-2.56, 2.12, 2.82, 0.512, 0.128]
menuFaces.warm = [-0.465, 0.88, 2.79, 0.68, 0.13]
for (const [key, y] of [
  ['velvet', 2.13],
  ['slush', 1.97],
  ['pearlVelvet', 2.29],
  ['pearlSlush', 2.45],
])
  menuFaces[key] = [blenderX, y, 2.86, 0.49, 0.117]

export function menuKey(id) {
  if (typeof id !== 'string' || !/^(上架|下架|限售|共奶|共珠|推荐|让价)/.test(id)) return
  const [key, to, ...extra] = id.slice(2).split('>')
  if (!Object.hasOwn(menuFaces, key) || extra.length) return
  if (
    id.startsWith('让价')
      ? to == null || (to && !Object.hasOwn(menuFaces, to))
      : to != null
  )
    return
  return key
}
export function menuStamp(s, key) {
  const b = s.book
  return [
    s.day,
    !!b.off?.[key],
    b.remaining?.[key] ?? '-',
    b.milkLimit ?? '-',
    b.pearlLimit ?? '-',
    b.suggest?.[key] ?? '',
    b.concessions?.[key] ?? 0,
  ].join('/')
}

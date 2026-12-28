import { beyondControl, menuKey, menuStamp } from './counter-controls.js'
import { docked } from './dock-alignment.js'
import { beyondFixed } from './fixed-reach.js'
import { makerControl } from './counter-ice.js'
export const bagDockPoint = [-1.52, 1.76, 2.9]
export const cupDockPoint = [-1.52, 1.21, 2.9]
export const miniOrderPoint = [-3.94, 1.52, 0.19]
export const trayHome = [-2.4, 0.966, 0.43]
export const spots = {
  左一: [-2.4, 0],
  左二: [-1.78, 0],
  右一: [1.1, 0],
  右二: [1.72, 0],
  后台: [2.27, 3.21],
}
// Permanent ids keep a late network click tied to the same countertop.
// Rear cups face the aisle, so the player's left is positive world X.
const worktops = ['左一', '左二', '右一', '右二', '后台']
export const fixedCount = 13
export const workPads = worktops.flatMap((key) => {
  const [x, z] = spots[key]
  return [-1, 1].map((side) => [
    x + side * (z ? -0.13 : 0.13),
    z + (z ? -0.045 : 0.045),
  ])
})
export function worktop(i) {
  if (!Number.isInteger(i)) return
  return worktops[Math.floor((i - fixedCount) / 2)]
}
// A duty follows the spare surface. Suspend pickup during a move so
// neither carrier commits to the same landing point as the other.
const benchPairs = worktops.map((_, i) => [fixedCount + i * 2, fixedCount + i * 2 + 1])
export function spareBench(s) {
  if (s.moving || s.partner?.moving) return
  const occupied = Object.values(s.layout)
  return benchPairs[worktops.findIndex(key => !occupied.includes(key))]
}
export function padOpen(s, i) {
  if (i < fixedCount) return true
  const key = worktop(i)
  return !!key && !Object.values(s.layout).includes(key)
}
export function freePad(s, accept = () => true) {
  return s.slots.findIndex((c, i) => !c && padOpen(s, i) && accept(i))
}
export function benchBlock(s, key) {
  const first = fixedCount + 2 * worktops.indexOf(key)
  if (first < fixedCount) return
  for (const i of [first, first + 1]) {
    if (s.slots[i]) return '先移走' + key + '台面的杯子'
    if (s.clean.pearls?.[i] || s.clean.splashes?.[i])
      return '先擦净' + key + '台面'
    if (
      [...s.hands, ...(s.partner?.hands ?? [])].some((c) => c?.drop?.pad === i)
    )
      return '等珍珠落稳再搬台'
  }
}
export const initialLayout = {
  加瓜: '左一',
  取杯: '左二',
  加冰: '右一',
  封杯: '右二',
}
// Slots retain their old names for saves and attachment decisions. Offsets
// are signed, integral centimetres along world X. Reserve room for the tea
// rack, cutting board and service counter at the ends of each rail.
const limits = {
  左一: [-4, 12],
  左二: [-12, 12],
  右一: [0, 12],
  右二: [-8, 12],
  后台: [-8, 8],
}
export function stationPoint(s, name) {
  const anchor = spots[s.layout[name]]
  if (!anchor) return
  const cm = s.offsets?.[name] ?? 0
  const depth = s.depths?.[name] ?? 0
  return cm || depth
    ? [anchor[0] + cm / 100, anchor[1] + (anchor[1] ? -depth : depth) / 100]
    : anchor
}
export function stationLabel(s, name) {
  const cm = s.offsets?.[name] ?? 0
  const depth = s.depths?.[name] ?? 0
  return (
    s.layout[name] +
    (cm ? (cm > 0 ? '+' : '') + cm : '') +
    (depth ? '/' + depth : '')
  )
}
export function landing(s, id) {
  if (!s.moving || !Object.hasOwn(spots, id)) return
  const [x, z] = spots[id]
  let [lo, hi] = limits[id]
  for (const [name, key] of Object.entries(s.layout)) {
    if (name === s.moving) continue
    if (key === id) return
    if (spots[key][1] !== z) continue
    const [nx] = stationPoint(s, name)
    const d = Math.round((nx - x) * 100)
    // The scoop hook extends toward positive X on the front bench.
    if (d > 0) hi = Math.min(hi, d - (s.moving === '加冰' ? 54 : 50))
    else lo = Math.max(lo, d + (name === '加冰' ? 54 : 50))
  }
  const old = s.layout[s.moving] === id ? (s.offsets?.[s.moving] ?? 0) : 0
  const cm = Math.min(hi, Math.max(lo, s.slide?.id === id ? s.slide.cm : old))
  // Positive is toward the operator. The front cup row leaves 4 cm
  // before the sign touches a rim. The rear shelf is shallower.
  const rear = z > 2
  const minDepth = rear ? -8 : -12,
    maxDepth = rear ? 8 : 4
  const saved = s.layout[s.moving] === id ? s.depths?.[s.moving] : 0
  const depth = Math.min(
    maxDepth,
    Math.max(minDepth, (s.slide?.id === id ? s.slide.depth : saved) ?? 0),
  )
  return {
    cm,
    x: x + cm / 100,
    z: z + (rear ? -depth : depth) / 100,
    lo,
    hi,
    depth,
    minDepth,
    maxDepth,
    rear,
  }
}
export const printerHome = -2.7
export const printerTravel = 1.47
export function moveStation(s, id, step, foreAft = false) {
  if (s.phase === 'closed') return '今天已经打烊'
  if (id === '标签机' && !s.moving && step === undefined) {
    if (s.hands.some(Boolean)) return '空出双手再推签机'
    if (s.printer.roll.length && !s.foldTray) return '先取完纸签，别把卷纸扯断了'
    if (s.printer.roll.some((l) => l.at > s.time)) return '还在出纸，停稳再推'
    s.printerNear = !s.printerNear
    return s.printerNear ? '签机卡在杯架侧' : '签机卡在砧板侧'
  }
  if (step !== undefined) {
    const p = landing(s, id)
    if (!p || ![-1, 1].includes(step)) return '对准黄色空位滚动'
    if (foreAft) {
      const depth = p.depth + step * 4
      if (depth < p.minDepth || depth > p.maxDepth)
        return '到边了 · 不能挡杯或探出台面'
      s.slide = { id, cm: p.cm, depth }
      return (
        id +
        ' · ' +
        (depth > 0
          ? '拉近 ' + depth
          : depth < 0
            ? '推远 ' + -depth
            : '回到中线') +
        (depth ? ' 厘米' : '')
      )
    }
    const cm = p.cm + step * 4 * (p.rear ? -1 : 1)
    if (cm < p.lo || cm > p.hi) return '到边了 · 给旁边的设备留空'
    s.slide = { id, cm, depth: p.depth }
    return id + ' · 横移 ' + cm + ' 厘米'
  }
  if (!s.moving) {
    delete s.slide
    if (!Object.hasOwn(initialLayout, id)) return '可搬取杯、加瓜、加冰或封杯台'
    if (s.hands.some(Boolean)) return '腾出双手才能搬台'
    s.moving = id
    return '端稳了，找块空台面'
  }
  if (!Object.hasOwn(spots, id)) return '对准黄色空位，按 F 放下'
  const name = s.moving
  if (Object.entries(s.layout).some(([key, p]) => key !== name && p === id))
    return '这里已经占了'
  const block = benchBlock(s, id)
  if (block) return block
  const { cm, depth } = landing(s, id)
  if (depth) (s.depths ??= {})[name] = depth
  else if (s.depths) delete s.depths[name]
  if (cm) (s.offsets ??= {})[name] = cm
  else if (s.offsets) delete s.offsets[name]
  delete s.slide
  s.layout[name] = id
  s.moving = null
  const placed = name === '加瓜' && !fruitDocked(s)
    ? '加瓜台已离开出料口 · 切瓜落进接瓜盒'
    : name + '台已放稳'
  const bench = s.staff?.benchDuty && spareBench(s)
  return bench ? placed + ' · 阿满兼接' + worktop(bench[0]) + '空台' : placed
}

const iceControls = new Set([
  '冰斗',
  '冰斗排水',
  '冰斗扩格',
  '撤冰清洗',
  '单格加冰',
])
function moduleFor(id) {
  if (id === '撤临期瓜') return '加瓜'
  if (id === '双抽杯' || id === '整包杯' || id === '双列杯架') return '取杯'
  if (id === '按袋取盖' || id === '揭盖') return '封杯'
  return iceControls.has(id) ? '加冰' : id
}

function printerPart(id) {
  return (
    id === '标签机' ||
    (typeof id === 'string' && id.startsWith('双贴')) ||
    id === '急单先印' ||
    id === '折签盒' ||
    id === '补鞋印签' ||
    (typeof id === 'string' && id.startsWith('选签'))
  )
}
export function moduleLocation(s, id) {
  const key = menuKey(id)
  if (key) return menuStamp(s, key)
  if(id==='定时洗锤')return s.press?.stage==='wash'?'清洗中':s.press?.timedWash==null?'未安装':s.press.timedWash?'自洗开':'自洗关'
  if (id === '单杯感应')
    return s.press?.trigger == null ? '未安装' : s.press.trigger ? '感应开' : '感应关'
  if (id === '店员冰袋') return s.staff?.coldDuty ? '阿满备冰袋' : '自己备冰袋'
  if (id === '临期先递') return s.staff?.rushDuty ? '阿满先递' : '自行先递'
  if (id === '订袋') return s.opener?.autoBuy ? '阿满订袋' : '自己订袋'
  if (id === '撑袋架')
    return !s.opener ? '未安装' : s.opener.restock ? '阿满补袋' : '自己补袋'
  if (printerPart(id)) return s.printerNear ? '杯架侧' : '砧板侧'
  if (makerControl(id))
    return !s.maker ? '未安装' : s.maker.on ? '已开机' : '已关机'
  const name = moduleFor(id)
  if (Object.hasOwn(initialLayout, name)) return stationLabel(s, name)
}

// Recheck late inputs against the current bench. The camera ray can hit
// the near edge of a sign, so testing only the centre rejects valid clicks.
export const interactionRange = 2.1
// These actions also validate reach during direct, in-process operation.
// Socket input validates every fixed target before dispatch.
const directChecks = new Set(
  '退半升 半升档 整升档 店员红壶 店员接红茶 接红尾茶 双杯红茶 红茶包 泡红茶 接红茶 洗红壶 街坊作证 装备料屏 看备料 看明早 错峰取餐 看余签 回订单 固定合算 货架感应 算缺口 派洗糖嘴 派装糖嘴 开早订奶 店员订奶 店员收废杯 等客擦台 店员保冷 保冷冰 按签装奶 双杯奶糖 单杯奶糖 双杯量奶 双杯读糖 双口出冰 装双口 双手洗净 双杯回收 洗手池 珍珠提篮器 撤余奶 装洗棒座 原位洗棒 开启自洗棒 关闭自洗棒 取小瓜 订小瓜 店员冰袋 临期先递 店员订瓜 店员补杯 收杯 订杯 收袋 订袋 收柠檬 柠檬架 撑袋架 整摞袋 甲位封袋 乙位封袋 甲位吸管 乙位吸管 撤盘冲洗 切柠檬 续切柠檬 偏心锤头 单杯感应 定时洗锤 装电切 电切一颗 电切满盘 停电切 捶皮 柠檬片 只夹自切 急拆柠檬 取餐复秤 接瓜盒'.split(
    ' ',
  ),
)
export function outOfReach(s, pose, id, move) {
  if (beyondControl(s, pose, id, interactionRange)) return true
  if (
    directChecks.has(id) ||
    /^清废袋[0-4]$/.test(id) ||
    (id === '洗瓜' && ['sink', 'hand'].includes(s.citrusStock?.place))
  )
    return beyondFixed(pose, id, interactionRange)
  if (printerPart(id)) {
    const x = printerHome + (s.printerNear ? printerTravel : 0)
    return (
      Math.hypot(
        Math.max(0, Math.abs(pose.x - x) - 0.21),
        Math.max(0, pose.z - 0.61),
      ) > interactionRange
    )
  }
  const name = moduleFor(id)
  let point
  if (makerControl(id))
    return (
      Math.hypot(
        Math.max(0, Math.abs(pose.x - spots.右一[0]) - 0.28),
        Math.max(0, pose.z - 0.06),
        0.39,
      ) > interactionRange
    )
  if (move && s.moving) {
    const target = landing(s, id)
    if (target) point = [target.x, target.z]
  } else if (Object.hasOwn(initialLayout, name) && name !== s.moving) {
    point = stationPoint(s, name)
  }
  if (!point) return false
  const [x, z] = point
  const dx = Math.max(0, Math.abs(pose.x - x) - 0.23)
  const face = z > 2 ? -1 : 1
  const depth = (pose.z - z) * face
  const dz =
    id === '冰斗' || id === '冰斗排水' || id === '冰斗扩格'
      ? Math.abs(depth + 0.14)
      : Math.max(0, depth - 0.272, -depth - 0.255)
  return Math.hypot(dx, dz) > interactionRange + 1e-6
}

// A carried station still owns its attachments. Other workers keep both hands.
export function unavailable(s, id) {
  return !!s.moving && moduleFor(id) === s.moving
}

// The cutter discharges directly only into the neighbouring station.
export function fruitDocked(s) {
  return docked(s, '加瓜')
}

// Cup position at the near edge of the work area. Shared by the worker's
// swept reach check and the visible hand pose, including a relocated lid rack.
export function finishPoint(s, id) {
  const [x, rear] = id === '出餐' ? [2.34, 0] : stationPoint(s, id)
  return { x, z: rear > 2 ? rear - 0.43 : rear + 0.46, back: rear > 2 }
}

import { pairStart } from './paired.js'
import { worktop } from './layout.js'
// Only recognised physical interactions can anchor a leg. Keep the anchor
// out of saves and network snapshots, and never bridge a break in coverage.
const anchors = new WeakMap()
const coverage = new WeakMap()
const stations = new Set(
  '取杯 标签机 加瓜 暴锤 茶阀 加冰 封杯 出餐 甲位 乙位 清锅 订干珠 收干珠 干珠架 订奶 收奶 糖瓶架 糖浆交接 制冰机 取瓜 洗瓜 切瓜 接瓜盒 订瓜 收货 清洗站 原位洗棒 倒掉 厨余桶 扎袋 清果皮 红茶包 泡红茶 接红茶 洗红壶 茶包 泡茶 取茶渣 烧水机 收茶 订茶 收杯 收袋 撑袋架 备茶桶 珍珠锅 珍珠盒 奶架 加奶 加糖 雪克杯 摇茶机 捣棒 五连杯 瓜盆 冰斗 打包袋 窗口 接单开关'.split(
    ' ',
  ),
)
function station(id) {
  if (
    typeof id === 'string' &&
    (id.startsWith('双贴') || id.startsWith('选签'))
  )
    return '标签机'
  if (/^抽[甲乙]位[0-3]$/.test(id)) return id.slice(1, 3)
  if (['双取白瓶', '双瓶归架', '白糖瓶'].includes(id)) return '糖瓶架'
  if (id === '双瓶换糖' || id === '加急换糖') return '糖浆交接'
  if (id === '订小奶') return '订奶'
  if (id === '小茶包' || id === '退半升') return '茶包'
  if (id === '整摞袋') return '打包袋'
  if (id === '按签装奶' || id === '双杯奶糖' || id === '单杯奶糖' || id === '双杯量奶' || id === '鲜奶') return '加奶'
  if (id === '双杯读糖') return '加糖'
  if (id === '开启自洗棒' || id === '关闭自洗棒') return '原位洗棒'
  const pair = pairStart(id)
  if (pair != null) return station(pair)
  if (['装压盖', '改装封膜', '卷膜架', '另买卷膜', '压盖开关', '左盖仓', '右盖仓'].includes(id))
    return '压盖机'
  if (
    ['整排自启', '定时洗锤', '单杯感应', '五杯锤', '偏心锤头', '联动泵', '洗锤头'].includes(
      id,
    )
  )
    return '五杯锤'
  if (
    ['切柠檬', '续切柠檬', '装电切', '电切一颗', '电切满盘', '停电切'].includes(
      id,
    )
  )
    return '切柠檬'
  if (['柠檬片', '捶皮', '收柠檬', '柠檬架'].includes(id)) return id
  if (id === '撤临期瓜') return '加瓜'
  if (id === '双杯回收' || /^清废袋[0-4]$/.test(id)) return '倒掉'
  if (/^(改冰|改糖|加杯)[0-9]+$/.test(id)) return '窗口'
  if (id === '订袋') return '收袋'
  if (id === '订杯') return '收杯'
  if (id === '双抽杯' || id === '整包杯' || id === '双列杯架') return '取杯'
  if (
    typeof id === 'number' ||
    /^(分茶|细倒|补位)([0-9]|1[0-9]|2[0-2])$/.test(id)
  ) {
    const i = typeof id === 'number' ? id : Number(id.slice(2))
    if (worktop(i)) return worktop(i) + '暂放'
    if (i === 1) return '阀下'
    if (i === 0) return '阀左垫'
    if (i === 2) return '阀右垫'
    if (i >= 3 && i < 13) return i < 8 ? '左排' : '右排'
    return
  }
  if (id === '按袋取盖' || id === '揭盖') return '封杯'
  if (id === '空台接杯') return '接杯区域'
  if (id === '双杯红茶' || id === '接红尾茶') return '接红茶'
  if (id === '店员分瓜') return '店员补瓜'
  if (id === '店员接红茶') return '接红茶'
  if (id === '店员红壶') return '泡红茶'
  if (id === '小流量') return '茶阀'
  if (id === '取小瓜') return '收货'
  if (id === '订小瓜' || id === '订三箱') return '订瓜'
  if (id === '撤余奶') return '加奶'
  if (id === '洗糖嘴' || id === '双手洗净' || id === '洗手池') return '清洗站'
  if (id === '糖泵' || id === '读签头') return '加糖'
  if (id === '扩容仓' || id === '洗退冰槽' || id === '四份冰' || id === '保冷冰') return '制冰机'
  if (id === '双口出冰' || id === '装双口') return '制冰机'
  if (id === '单格加冰' || id === '单格制冰机') return id.slice(2)
  if (stations.has(id)) return id
}
export function breakWalk(s, seat) {
  const a = s.bands?.[seat]?.current
  if (!a) return
  anchors.delete(a)
  coverage.set(a, {})
}
export function visitStation(s, seat, id) {
  const a = s.bands?.[seat]?.current
  if (!a || s.phase === 'closed') return
  // Shaking belongs to the cup, even while walking to the pickup bay.
  if (id === '摇匀' || id === '手中贴签' || id === '袋内取放') return
  const to = station(id)
  if (!to) return breakWalk(s, seat)
  const prev = anchors.get(a)
  const free = a.distances[0]
  anchors.set(a, { to, metres: a.metres, free })
  if (!prev || prev.to === to) return
  const d = a.metres - prev.metres
  if (d < 0.001) return
  const routes = (a.routes ??= {})
  const key = prev.to + ' → ' + to
  const leg = (routes[key] ??= { count: 0, metres: 0 })
  leg.count++
  leg.metres += d
  const empty = free - prev.free
  if (empty > 0.001) {
    const returns = (a.emptyRoutes ??= {})
    returns[key] = (returns[key] ?? 0) + empty
  }
}
export function longestRoutes(b) {
  const now = b.current.routes ?? {},
    old = b.reference?.routes ?? {}
  const names = new Set([...Object.keys(now), ...Object.keys(old)])
  return [...names]
    .map((name) => ({ name, now: now[name], old: old[name] }))
    .sort(
      (x, y) =>
        Math.max(y.now?.metres ?? 0, y.old?.metres ?? 0) -
        Math.max(x.now?.metres ?? 0, x.old?.metres ?? 0),
    )
    .slice(0, 5)
}

// Compare actual, repeated travel. Route lengths are observations, not
// predictions of how many metres the proposed change will save.
export function routeAdvice(s, b) {
  const sample = b.current.routes ? b.current : b.reference
  if (!sample?.routes) return
  const prefix = sample === b.current ? '' : '上段'
  const routes = Object.entries(sample.routes).filter(([, r]) => r.count >= 3)
  const distance = (pattern) =>
    routes.reduce(
      (sum, [name, r]) => sum + (pattern.test(name) ? r.metres : 0),
      0,
    )
  const relay = distance(/^(甲位|乙位) → 取杯$|^封杯 → (甲位|乙位)$/)
  const paper = distance(/^取杯 → 标签机$|^标签机 → 阀下$/)
  const milk = distance(/^阀下 → 加奶$/)
  const options = []
  if (!s.printerNear && s.layout.取杯 === '左二')
    options.push([paper, '取杯贴签', '开单前空手对签机按 F 移近杯架'])
  if (!s.staff?.bagging && (s.staff?.active || !s.staff))
    options.push([
      relay,
      '装袋往返',
      s.staff ? '试给阿满派装袋，按接杯区交杯' : '试请阿满接杯装袋，记得算工资',
    ])
  if (s.staff?.active && !s.staff.dairy)
    options.push([milk, '阀下到奶台', '试派奶糖，留意顾客多等了多久'])
  const best = options.find(([m]) => m >= 3)
  if (best)
    return prefix + best[1] + ' ' + Math.round(best[0]) + ' 米 · ' + best[2]
}

// Associate a real valve pickup with the same cup being dropped and
// collected. Object identities and in-flight legs never survive a reload.
const handovers = new WeakMap()
export function trackPad(s, seat, id, h) {
  if (!s.bands?.[seat]) return
  const pair = pairStart(id)
  if (pair != null) {
    const [left, right] = s.hands
    return () => {
      padTransfer(s, seat, pair, 0, left)
      padTransfer(s, seat, pair + 1, 1, right)
    }
  }
  if (!Number.isInteger(id)) return
  const old = s.hands[h]
  return () => padTransfer(s, seat, id, h, old)
}
function padTransfer(s, seat, id, h, old) {
  const b = s.bands?.[seat]
  if (!b || !Number.isInteger(id) || s.phase === 'closed') return
  const cup = s.hands[h]
  if (!old && cup) {
    handovers.delete(cup)
    if (id === 1 && cup.label && cup.tea > 0)
      handovers.set(cup, {
        sample: b.current,
        coverage: coverage.get(b.current),
        start: b.current.metres,
      })
  } else if (old && !cup && s.slots[id] === old) {
    const leg = handovers.get(old)
    handovers.delete(old)
    if (
      id < 2 ||
      !leg ||
      leg.sample !== b.current ||
      leg.coverage !== coverage.get(b.current) ||
      leg.pad != null
    )
      return
    handovers.set(old, {
      sample: b.current,
      pad: id,
      metres: b.current.metres - leg.start,
      placed: s.time,
      seat,
    })
  }
}
export function confirmPickup(s, cup, pad) {
  const leg = handovers.get(cup)
  handovers.delete(cup)
  if (!leg || leg.pad !== pad || s.bands?.[leg.seat]?.current !== leg.sample)
    return
  const rows = (leg.sample.pickups ??= {})
  const key = worktop(pad) ? '空台' : pad === 2 ? '阀右垫' : pad < 8 ? '左排' : '右排'
  const r = (rows[key] ??= { cups: 0, metres: 0, wait: 0 })
  r.cups++
  r.metres += leg.metres
  r.wait += s.time - leg.placed
}

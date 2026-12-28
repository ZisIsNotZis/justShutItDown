import { workRows, workReading, workTip, sealingCounts } from './badge-work.js'
import { badgeRows, yieldPeak } from './motion-grid.js'
import { iceTime, bagTime, serviceSpan } from './staff-cost.js'
import { longestRoutes, routeAdvice } from './station-walk.js'
import { selected, loads, bandPrice } from './bands.js'
import * as T from 'three'
import {
  prepRoutes,
  columns,
  legs,
  monitorPrice,
  perCup,
  carryText,
} from './motion.js'
export function motionView(shape, box, sign, c) {
  const x = -1.57,
    y = 2.12,
    z = 3.2
  // Put the display above the loaded bag shelf, flush with its front edge.
  const screenY = 2.34,
    screenZ = 2.9
  const buy = sign(
    '工牌动线屏 ¥' + monitorPrice,
    x,
    y,
    z,
    1.14,
    0.21,
    '#f4c253',
    '#193330',
    '动线屏',
  )
  function button(title, bg) {
    const key = sign(
      title,
      x,
      2.89,
      screenZ,
      1.1,
      0.155,
      bg,
      '#fff8db',
      '当班手环',
    )
    key.rotation.y = Math.PI
    return key
  }
  const buyBand = button('加装当班手环 ¥' + bandPrice, '#94431d')
  const cycle = button('换人 · 工牌 / 手环', '#126252')
  const split = sign(
    '留样 · 开始下一段',
    x + 0.25,
    1.98,
    screenZ,
    0.84,
    0.154,
    '#126252',
    '#fff2cd',
    '动线留样',
  )
  const detail = sign(
    '接杯明细',
    x - 0.45,
    1.98,
    screenZ,
    0.51,
    0.154,
    '#b54425',
    '#fff8df',
    '接杯明细',
  )
  const routes = sign(
    '工位路程',
    x - 0.45,
    1.98,
    screenZ,
    0.51,
    0.154,
    '#b54425',
    '#fff8df',
    '工位路程',
  )
  routes.rotation.y = detail.rotation.y = Math.PI
  const bezel = box(
    x,
    screenY,
    screenZ + 0.04,
    1.38,
    0.91,
    0.061,
    0x132f2e,
    '动线屏',
  )
  const panel = shape(
    new T.PlaneGeometry(1.34, 0.69),
    0xffffff,
    x,
    screenY + 0.09,
    screenZ,
    '动线屏',
  )
  for (const m of [panel, buy, split]) m.rotation.y = Math.PI
  c.width = 1160
  c.height = 800
  const g = c.getContext('2d'),
    map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  panel.material = new T.MeshBasicMaterial({ map })
  const ink = '#102f32',
    cream = '#fff6db',
    mint = '#99ebcd',
    yellow = '#ffce53'
  function text(str, x, y, size, color = cream, maxWidth = 1160) {
    g.fillStyle = color
    g.font = 'bold ' + size + 'px sans-serif'
    g.fillText(str, x, y, maxWidth)
  }
  function workTable(now, old) {
    const rows = workRows(now, old)
    text('阿满  /  工位对照', 42, 70, 50)
    text('米  /  用时秒  /  其中受阻秒', 538, 68, 40, mint)
    text('走向', 42, 145, 40)
    for (const [i, bucket] of [old, now].entries()) {
      const title = (i ? '本段' : '上段') + (!bucket ? ' · 未留样' : !bucket.work
        ? ' · 未记录' : (bucket.work.partial ? ' · 部分' : '') + ' · ' + bucket.cups + ' 杯')
      text(title, 310 + i * 420, 145, 40, i ? yellow : mint, 394)
    }
    const gap = Math.min(50, Math.floor(505 / rows.length))
    rows.forEach((row, i) => {
      const y = 206 + i * gap
      if (!(i % 2)) {
        g.fillStyle = '#1b4548'
        g.fillRect(24, y - 36, 1112, gap - 1)
      }
      text(row.name, 42, y, 37, cream, 247)
      text(workReading(row.old, old), 310, y, 37, mint, 385)
      text(workReading(row.now, now), 730, y, 37, yellow, 385)
    })
    if (!rows.length) text('阿满开始工作后，这里会逐站记账', 141, 409, 48)
    text(workTip(rows, now, old) || '点下方留样，再换一种分工试试。', 42, 719, 36, yellow, 1070)
    text('手扣 / 送压次数', 42, 772, 34, cream, 246)
    text(sealingCounts(old?.work), 310, 772, 34, mint, 380)
    text(sealingCounts(now.work), 730, 772, 34, yellow, 235)
    text('点屏返回', 975, 772, 32, mint, 150)
  }
  function compare(current, reference) {
    const samples = [reference, current]
    text('阿满  /  接杯明细', 44, 77, 54)
    text('点屏回热图', 850, 76, 42, mint)
    samples.forEach((r, i) => {
      const label = i ? '本段' : '上段'
      text(
        label + (r ? ' · 第' + r.day + '天' : ' · 未留样'),
        430 + i * 364,
        160,
        43,
        i ? yellow : mint,
      )
    })
    const fields = [
      [
        '杯数 · 首接到末杯',
        (r) => r.cups + ' 杯 · ' + (serviceSpan(r.service) ?? '—'),
      ],
      [
        '每杯路程',
        (r) => (r.cups ? (r.metres / r.cups).toFixed(1) + ' 米' : '—'),
      ],
      ['接杯趟数', (r) => r.trips.starts + ' 趟'],
      ['其中双杯', (r) => r.trips.pairs + ' 趟'],
      ['左排起步', (r) => carryText(r, 'left')],
      ['右排起步', (r) => carryText(r, 'right')],
      ['阀右垫起步', (r) => carryText(r, 'near')],
      ['空台起步', (r) => carryText(r, 'bench')],
      ['手取空袋', (r) => r.trips.manual + ' 次'],
      ['撑袋架开袋', (r) => r.trips.opened + ' 次'],
      ['补冰＋后门取冰', (r) => (r.service ? iceTime(r.service) : '—')],
      ['取放空袋', (r) => (r.service ? bagTime(r.service) : '—')],
    ]
    fields.forEach(([label, value], j) => {
      const y = 204 + j * 44
      if (j % 2 === 0) {
        g.fillStyle = '#1b4548'
        g.fillRect(24, y - 37, 1112, 43)
      }
      text(label, 46, y, 37, cream, 360)
      samples.forEach((r, i) => {
        const available = r && (j < 2 || r.trips)
        text(
          available ? value(r) : '—',
          430 + i * 364,
          y,
          38,
          i ? yellow : mint,
          327,
        )
      })
    })
    const old = samples.some(
      (r) =>
        r &&
        (!r.service ||
          r.service.partial ||
          !r.trips ||
          r.trips.partial ||
          !r.carry ||
          r.carry.partial),
    )
    const cut = samples.some(
      (r) => r?.trips?.carried || (r?.trips?.pending && r === reference),
    )
    text(
      old
        ? '旧记录不全 · 建议重新留样'
        : cut
          ? '跨段在手杯 · 新段不计这趟持杯路程'
          : reference
            ? '按首杯所在排算持杯路程 · 双杯同走算一趟'
            : '点留样键，再跑一批同样的单',
      44,
      752,
      40,
      mint,
    )
  }
  function handoffTable(b, channel, staff) {
    text(channel + ' 号位  /  阀下到交接', 44, 73, 53)
    text('点屏回热图', 850, 73, 42, mint)
    text('阿满接走', 44, 151, 40, mint)
    text('杯数', 380, 151, 40, mint)
    text('手持米/杯', 575, 151, 40, mint)
    text('放下后秒/杯', 843, 151, 40, mint)
    const keys = ['左排', '右排', '阀右垫', '空台']
    for (const [i, a] of [b.reference, b.current].entries()) {
      const y = 214 + i * 247
      const color = i ? yellow : mint
      g.fillStyle = '#1b4548'
      g.fillRect(24, y - 48, 1112, 240)
      text(i ? '本段' : '上段', 44, y, 40, color)
      if (!a?.pickups) {
        text(a ? '没有完整交接记录' : '还没留样', 210, y, 42, color)
        continue
      }
      text('第' + a.day + '天', 44, y + 66, 33, color, 130)
      keys.forEach((key, j) => {
        const row = a.pickups[key],
          base = y + j * 59
        text(key, 207, base, 41, color)
        text(row ? String(row.cups) : '—', 380, base, 44)
        text(row ? (row.metres / row.cups).toFixed(2) : '—', 580, base, 44)
        text(row ? (row.wait / row.cups).toFixed(1) : '—', 855, base, 44)
      })
    }
    const suggest =
      staff?.active && !staff.nearTap && b.current.pickups?.右排?.metres > 0
    text(
      suggest
        ? '试试 Shift + 左键点接杯区域牌，让阿满兼接阀右垫'
        : '双手各计一杯 · 等待从放上垫子算到阿满取走',
      44,
      754,
      39,
      mint,
      1070,
    )
  }
  function routeTable(s, b, channel) {
    text(channel + ' 号位  /  工位路程', 44, 76, 53)
    text('点屏回热图', 850, 76, 42, mint)
    text('相邻操作', 44, 161, 42, mint)
    text(
      b.reference ? '上段 · 第' + b.reference.day + '天' : '未留样',
      490,
      161,
      40,
      mint,
    )
    text('本段 · 第' + b.current.day + '天', 823, 161, 40, yellow)
    const rows = longestRoutes(b)
    if (!rows.length) {
      text('还没记录到两站之间的脚步', 196, 365, 54)
      text('试试拿杯，走到签机再贴签', 213, 465, 50, mint)
    }
    const distance = (r) =>
      r
        ? (r.metres < 0.05 ? '<0.1' : r.metres.toFixed(1)) +
          '米 / ' +
          r.count +
          '趟'
        : '—'
    rows.forEach(({ name, old, now }, i) => {
      const y = 251 + i * 96
      if (!(i % 2)) {
        g.fillStyle = '#1b4548'
        g.fillRect(24, y - 62, 1112, 90)
      }
      const empty = b.current.emptyRoutes?.[name]
      if (empty >= 0.1) {
        text(name, 44, y - 18, Math.min(39, 420 / name.length))
        text('本段空手 ' + empty.toFixed(1) + ' 米', 44, y + 17, 30, mint, 415)
      } else text(name, 44, y, Math.min(45, 420 / name.length))
      text(distance(old), 490, y, 40, mint, 295)
      text(distance(now), 823, y, 40, yellow, 295)
    })
    const tip = routeAdvice(s, b)
    text(
      tip || '两段取前五 · 右键工位路程看交接',
      44,
      750,
      37,
      tip ? yellow : mint,
      1070,
    )
  }
  function prepTable(log) {
    text('小禾  /  当班工牌', 44, 76, 54)
    text('点屏回热图', 850, 76, 42, mint)
    if (!log) {
      text('还没采到脚步 · 请小禾上班', 44, 240, 46, yellow)
      return
    }
    text('前往工位', 44, 157, 40, mint)
    text('步行 ' + log.metres.toFixed(1) + ' 米', 458, 157, 40, mint, 306)
    text(
      '受阻 ' + (log.blocked / 10).toFixed(1) + ' 秒',
      815,
      157,
      40,
      mint,
      306,
    )
    const peak = yieldPeak(log)
    prepRoutes(log)
      .slice(0, 5)
      .forEach(([name, row], i) => {
        const y = peak ? 219 + 60 * i : 248 + 90 * i
        if (!(i % 2)) {
          g.fillStyle = '#1b4548'
          g.fillRect(24, y - (peak ? 44 : 62), 1112, peak ? 58 : 86)
        }
        text(name, 44, y, 44, cream, 390)
        text(row.metres.toFixed(1) + ' 米', 460, y, 42)
        text((row.blocked / 10).toFixed(1) + ' 秒', 820, y, 42, yellow)
      })
    if (peak) {
      text('前台', 44, 523, 36, mint)
      text('后场', 44, 610, 36, mint)
      for (let i = 0; i < columns * badgeRows; i++) {
        g.fillStyle = i === peak.cell ? yellow : '#295657'
        g.fillRect(
          149 + 69 * (i % columns),
          492 + Math.floor(i / columns) * 31,
          64,
          26,
        )
      }
      g.fillStyle = mint
      g.fillRect(149 + 69 * 7 - 5, 482, 5, 138)
    }
    const b = log.longest
    text(
      b
        ? '最长一次 · 去' +
            b.key +
            '时受阻 ' +
            (b.ticks / 10).toFixed(1) +
            ' 秒'
        : '尚未受阻',
      44,
      684,
      43,
      yellow,
      1060,
    )
    text(
      peak?.label ?? '按受阻时间排前五 · 工位是目的地，堵点可能在途中',
      44,
      756,
      36,
      mint,
      1070,
    )
  }
  let last
  return (s) => {
    const m = selected(s)
    const channel = s.monitor?.channel ?? 0
    buyBand.visible = !!m && !s.bands
    cycle.visible = !!s.bands
    buy.visible = !m
    panel.visible = bezel.visible = split.visible = !!m
    routes.visible = !!m && !!channel
    detail.visible = !!m && !channel
    if (!m) return
    const a = m.review ? m.reference : m.current,
      b = m.reference
    const key = [
      channel,
      m.review,
      m.details,
      m.details === 'prep'
        ? Math.floor((s.ledger.prepMotion?.steps ?? 0) / 5)
        : null,
      s.staff?.nearTap,
      s.staff?.bagging,
      s.staff?.dairy,
      s.printerNear,
      s.layout.取杯,
      s.staff?.active,
      m.current.trips?.starts,
      m.current.trips?.pairs,
      m.current.trips?.manual,
      m.current.trips?.opened,
      m.current.cups,
      Math.floor(channel ? m.current.seconds * 2 : m.current.steps / 5),
      a.day,
      channel ? Math.floor(a.seconds * 2) : Math.floor(a.steps / 5),
      a.cups,
      a.buckets,
      a.directIce,
      Math.floor((a.iceDetour ?? 0) * 10),
      s.staff?.task,
      b?.steps,
      b?.metres,
    ].join('/')
    if (key === last) return
    last = key
    g.fillStyle = ink
    g.fillRect(0, 0, 1160, 800)
    if (m.details) {
      if (!channel && m.details === 'work') workTable(m.current, b)
      else if (!channel && m.details === 'prep') prepTable(s.ledger.prepMotion)
      else if (channel && m.details === 'pickups')
        handoffTable(m, channel, s.staff)
      else if (channel) routeTable(s, m, channel)
      else compare(m.current, b)
      map.needsUpdate = true
      return
    }
    text(
      (m.review ? '上段' : '本段') +
        (channel ? ' · ' + channel + ' 号位  /  第 ' : ' · 阿满  /  第 ') +
        a.day +
        ' 天',
      44,
      74,
      50,
    )
    text(
      m.review
        ? '点屏回本段'
        : channel
          ? '手环记录'
          : (s.staff?.task ?? '等工牌上班'),
      800,
      74,
      41,
      mint,
    )
    text(
      channel ? Math.floor(a.seconds) + ' 秒' : '收尾 ' + a.cups + ' 杯',
      44,
      164,
      55,
      yellow,
    )
    text(a.metres.toFixed(1) + ' 米', 360, 164, 61, yellow)
    text(
      channel
        ? '空手 ' +
            (a.metres
              ? Math.round((a.distances[0] * 100) / a.metres) + '%'
              : '—')
        : '受阻 ' + (a.blocked / 10).toFixed(1) + ' 秒',
      754,
      164,
      48,
    )
    if (channel && (a.valveNear || a.valveAway))
      text(
        '开阀时   桶前 ' +
          (a.valveNear ?? 0).toFixed(1) +
          ' 秒   ·   别处 ' +
          (a.valveAway ?? 0).toFixed(1) +
          ' 秒',
        44,
        211,
        34,
        mint,
      )
    if (!channel && (a.buckets || a.directIce || a.iceDetour))
      text(
        '后门取冰   提桶 ' +
          (a.buckets ?? 0) +
          ' 次  ·  直接加冰 ' +
          (a.directIce ?? 0) +
          ' 份' +
          (a.iceDetour
            ? '  ·  冰台受阻改道 ' + a.iceDetour.toFixed(1) + ' 米'
            : ''),
        44,
        211,
        34,
        a.iceDetour ? yellow : mint,
        1072,
      )
    text('前台', 44, 248, 35, mint)
    for (const [name, x] of [
      ['切瓜', -3],
      ['茶桶', 0],
      ['出餐', 2.34],
    ])
      text(name, 542 + x * 128, 248, 38, mint)
    const hotspot = !channel && yieldPeak(a)
    const peak = Math.max(0.001, ...a.grid)
    const gap = channel ? 28 : 43
    const colors = ['#38867b', '#6edeb3', '#ffd05c', '#ff8054']
    for (let i = 0; i < a.grid.length; i++) {
      const n = a.grid[i]
      g.fillStyle = n
        ? colors[Math.min(3, Math.floor(4 * Math.sqrt(n / peak)))]
        : '#21484b'
      g.fillRect(
        45 + (i % columns) * 77,
        275 + Math.floor(i / columns) * gap,
        72,
        gap - 5,
      )
    }
    if (hotspot) {
      const { cell, label } = hotspot
      const x = 45 + (cell % columns) * 77
      const y = 275 + Math.floor(cell / columns) * gap
      g.strokeStyle = cream
      g.lineWidth = 5
      g.strokeRect(x + 3, y + 3, 66, gap - 11)
      text('白框 · ' + label, 44, 500, 37, yellow, 1072)
    } else {
      text('后场', 44, 500, 37, mint)
      text('停留   短', 540, 500, 36, mint)
      colors.forEach((color, i) => {
        g.fillStyle = color
        g.fillRect(720 + i * 55, 469, 49, 30)
      })
      text('长', 956, 500, 36, mint)
    }
    for (let i = 0; i < legs.length; i++) {
      const spot = a.stations?.[legs[i]]
      text(channel ? loads[i] : legs[i], 45 + i * 217, 579, 43)
      if (spot) text(spot, 140 + i * 217, 579, 35, mint, 110)
      text(a.distances[i].toFixed(1) + ' m', 45 + i * 217, 638, 41, yellow)
    }
    const metric = (r) => (channel ? r.metres.toFixed(1) + ' 米' : perCup(r))
    text('本段  ' + metric(m.current), 45, 745, 43)
    text(
      b
        ? '上段 ' + (channel ? '' : b.cups + ' 杯  ') + metric(b)
        : '下方按键留一段作对照',
      552,
      745,
      39,
      mint,
    )
    map.needsUpdate = true
  }
}

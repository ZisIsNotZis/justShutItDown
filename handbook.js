import { cupCheck } from './cup-check.js'
import { stationLesson } from './lessons.js'
import { allHands } from './hands.js'
import {
  menu,
  customRecipes,
  doublePages,
  recipe,
  iceNeeded,
  sweetness,
} from './drinks.js'
import { nextLabel, printedChoice } from './labels.js'

export const clips = {
  前台夹: [-1.42, 1.995, 0.14],
  后档夹: [1.22, 2.24, 2.88],
}
export const pages = [
  '开早',
  'melon',
  '泡茶',
  'jasmine',
  'latte',
  '煮珠',
  'boba',
  '收瓜',
  '出杯',
  '装袋',
  '连做',
  '收尾',
  ...Object.keys(customRecipes),
  ...Object.keys(menu).filter(
    (k) => !['melon', 'jasmine', 'latte', 'boba'].includes(k),
  ),
]
const basics = {
  收瓜: [
    '收瓜切瓜',
    '瓜箱要空出双手',
    [
      '挂好册子，到后门收货',
      '点瓜筐拆箱，单手拿整瓜',
      '放洗瓜池，绿灯再拿出来',
      '点砧板放下，按住切七刀',
      '一颗出五份，皮桶满了清',
    ],
    '两只手都占着，拿什么搬箱？',
  ],
  出杯: [
    '西瓜茶出杯',
    '绿屏开单，再点停单',
    [
      '拿杯点标签机，核对糖冰',
      '点加瓜，暴锤捣透四下',
      '杯放阀下，点红阀开始接',
      '接近三百毫升，再点关阀',
      '按签加冰，封杯递出餐口',
    ],
    '人走了，茶阀可没走。',
  ],
  装袋: [
    '核杯装袋',
    '一袋最多四杯',
    [
      '拿袋放甲位或乙位',
      '按签装同一单，核对杯号',
      '要换杯就瞄准杯盖按 Q / E',
      '骑手单配齐吸管再压封签',
      '留时间核单，提袋会重计',
    ],
    '提早装好，也得等人来。',
  ],
  连做: [
    '排杯连做',
    '先看杯签再扫',
    [
      '排好敞口杯，贴签核糖冰',
      '拿棒按 Shift 起手扫瓜杯',
      '端珠盒按 Shift 按签扫珠',
      '奶壶扫过开口杯，每份 130 ml',
      'Shift 起扫，按签加奶、冰或瓜',
    ],
    '手快一秒，返工一排。',
  ],
  收尾: [
    '最后一班',
    '按 C 跟着收尾',
    [
      '暂停接单，完成在手订单',
      '清锅、关烧水机，处理余料',
      '工具送洗，擦台、拖地',
      '清空垃圾，脏手记得洗净',
      '按 Tab 查漏，盘点后打烊',
    ],
    '明早的你也要用这张台。',
  ],
  开早: [
    '七点开早',
    '开门前先备料',
    [
      '烧水机撕条，双手抬箱再开',
      '后场收茶盒，放上茶包架',
      '两手搬瓜箱，点瓜筐拆箱',
      '取瓜冲洗，绿灯拿上砧板',
      '按住切完，泡茶见第 3 页',
    ],
    '梁叔：开早不是早点开门。',
  ],
  泡茶: [
    '泡茉莉茶',
    '蓝牌一升，红牌半升',
    [
      '看烧水机亮了几格绿灯',
      '空手 Shift 点牌换档，取包点桶',
      '泡好响两声，点桶提篮',
      '取旧茶包，弃掉洗手',
      '滤篮冲净后再投新茶',
    ],
    '提篮晚了，整桶茶都苦。',
  ],
  煮珠: [
    '珍珠开锅',
    '后场珍珠锅',
    [
      '备热水和干珠，空手点锅',
      '按住搅三下，等煮好焖透',
      '响铃提篮，等水沥干',
      '按住拌糖两下，拿杯来舀',
      '一份一勺，双份要换茶量',
    ],
    '锅里有活，手上也能有活。',
  ],
}
export function pageOf(s) {
  return pages.includes(s.handbook?.page) ? s.handbook.page : pages[0]
}
export function cardText(key, ticket = false) {
  if (Object.hasOwn(basics, key)) return basics[key]
  const r = customRecipes[key] ?? menu[key]
  if (r.black && r.lemon)
    return [
      r.name,
      '红茶 ' + r.tea + ' ± ' + r.tolerance + ' ml',
      [
        '投包入红壶，12 秒提篮',
        ...(r.hot ? [
          '七片柠檬，不捶，不加糖冰',
          '签杯接红茶，敞口放热垫',
          '升温后浸四秒，绿灯封杯',
          '趁热交，不用摇',
        ] : [
          '七片柠檬，一份冰',
          '中心两下，沿壁两下',
          '签杯接红茶，糖一泵',
          '压盖摇四下，趁泡沫还在交',
        ]),
      ],
      r.hot ? '热垫在茉莉阀下，别开阀。' : '泡沫消了再摇四下。',
    ]
  if (r.black && r.hot)
    return [
      r.name,
      '红茶 ' + r.tea + ' ± ' + r.tolerance + ' ml',
      [
        '红壶投包，12 秒提篮',
        (r.pearls ? '舀珠 ' + r.pearls + ' 勺，' : '') + '持签杯接红茶',
        '奶 130 ml，' + (ticket ? '糖 ' + ticket.sugar + ' 泵' : '按签加糖') + '，无冰',
        '敞口放热垫约 ' + r.heatSeconds + ' 秒',
        '绿灯封杯，别摇，趁热送',
      ],
      '用茉莉阀下的热垫，别开阀。',
    ]
  if (r.black && r.foam)
    return [
      r.name,
      '红茶 ' + r.tea + ' ± ' + r.tolerance + ' ml',
      [
        '红壶投包，12 秒提篮',
        '持签杯接红茶',
        r.milk ? '加 130 ml 奶' : '不加奶',
        '一泵糖、一份冰，压盖',
        r.milk ? '摇四下，再摇四下' : '摇四下起泡',
      ],
      '30 秒内交，消泡补摇四下。',
    ]
  if (r.black)
    return [
      r.name,
      '红茶 ' + r.tea + ' ± ' + r.tolerance + ' ml',
      [
        '后场红壶，上架取包投壶',
        '12 秒提篮，持签杯接茶',
        r.pearls ? '加' + (r.pearls === 2 ? '两' : '一') + '勺珠和 130 ml 奶' : '加 130 ml 鲜奶',
        ticket
          ? '糖 ' + ticket.sugar + ' 泵，冰 ' + iceNeeded(ticket) + ' 份'
          : '按签加糖、冰',
        '压盖，摇四下',
      ],
      '红壶在收货架旁，别接茉莉。',
    ]
  if (r.infusion)
    return [
      r.name,
      '茉莉茶 360 ± 20 ml',
      [
        '夹七片柠檬，不加冰和糖',
        '不捶，接茶关阀，敞口留垫',
        '升温后热浸四秒，绿灯取杯',
        '压盖趁热交，不用摇',
      ],
      '离垫暂停热浸。凉了揭盖回温。',
    ]
  if (r.lemon && r.fruit)
    return [
      r.name,
      '茉莉茶 200 ± 20 ml',
      [
        '夹七片柠檬，加一份冰',
        '中心两下，沿壁两下',
        '加一份西瓜，回中心捣四下',
        '接茶，糖一泵，封杯摇四下',
      ],
      '柠檬出香了，瓜还得捣。',
    ]
  if (r.lemon)
    return [
      r.name,
      '茉莉茶 300 ± 20 ml',
      [
        '夹七片或拆包，加一份冰',
        '暴锤两下取汁',
        '换捶皮牌，沿壁两下取香',
        '接茶，糖一泵，封杯摇四下',
      ],
      '空手按住切片器可省四毛。',
    ]
  const pump = ticket
    ? ticket.sugar
      ? '加糖 ' + ticket.sugar + ' 泵'
      : '跳过糖泵'
    : '按签加糖浆 0、1 或 2 泵'
  const lines = []
  if (r.fruit) lines.push(r.blended ? '鲜瓜一份，留块免捣' : '鲜瓜一份，捣四下')
  if (r.blended && r.pearls)
    return [
      r.name,
      '茉莉茶 ' + r.tea + ' ± ' + r.tolerance + ' ml',
      [
        ...lines,
        r.icePortions
          ? '一泵糖，三份冰，不加奶'
          : '鲜奶 ' + r.milk + ' ml，一泵糖一份冰',
        '开口入机，珍珠别进缸',
        r.pearls === 2 ? '接料杯铺两勺珍珠' : '接料杯铺一勺珍珠',
        '绿灯接回封杯，空手洗缸',
      ],
      '只打瓜，不打珠。',
    ]
  if (r.hot && r.milk && r.pearls)
    return [
      r.name,
      '茉莉茶 ' + r.tea + ' ± ' + r.tolerance + ' ml',
      [
        '珍珠' + r.pearls + ' 勺，鲜奶 ' + r.milk + ' ml',
        pump + '，无冰',
        '关阀敞口旋杯约 ' + r.heatSeconds + ' 秒',
        '绿灯封杯，别摇，趁热送',
        '凉了揭盖，回热垫复温',
      ],
      '多一勺珠，少接 45 ml 茶。',
    ]
  if (r.pearls && r.fruit)
    return [
      r.name,
      '茉莉茶 ' + r.tea + ' ± ' + r.tolerance + ' ml',
      [
        ...lines,
        r.pearls === 2 ? '捣完再下两勺珍珠，别锤裂' : '捣完再下一勺珍珠，别锤裂',
        r.layered ? '鲜奶 130 ml，两泵糖和冰' : '鲜奶 130 ml，接茶',
        r.layered ? '另杯沿冰缓倒，按住 Q / E' : pump,
        r.layered
          ? '封杯别摇'
          : (ticket ? (ticket.ice ? '加冰' : '去冰') : '按签加冰') +
            '，封杯摇四下',
      ],
      r.layered ? '别把雪线摇成鲜奶茶。' : '瓜碎，珠子整。',
    ]
  if (r.pearls)
    lines.push('珍珠' + r.pearls + ' 勺' + (r.layered ? '，先下珍珠' : ''))
  if (r.milk)
    lines.push('鲜奶 ' + r.milk + ' ml' + (r.layered ? '，两泵糖和冰打底' : ''))
  if (r.layered)
    lines.push('另拿一杯接茶，沿冰缓倒', '对准底杯按住 Q / E', '封杯，别摇')
  else if (r.blended)
    lines.push(
      '一泵糖、' + (r.icePortions ? '三份冰' : '一份冰'),
      '开口入机，绿灯接回封杯',
      '空手洗缸',
    )
  else if (r.hot && r.milk)
    lines.push(
      pump + '，不加冰',
      '敞口放阀下，旋杯升温',
      '绿灯取杯，封好别摇',
      '凉了揭盖回原垫复温',
    )
  else if (r.hot)
    lines.push(
      '贴热饮签，阀下接纯茶',
      '关阀留杯，垫上等绿灯',
      '取杯封盖，趁热交付',
      '凉了揭盖，回原垫复温',
    )
  else if (r.foam && r.milk)
    lines.push(
      '半糖一泵，正常冰',
      '贴签封杯，摇四下混匀',
      '再摇四下起泡，消泡补四下',
    )
  else if (r.foam)
    lines.push('半糖一泵，正常冰', '封杯摇四下', '泡沫落了可再摇')
  else {
    if (r.milk && !ticket) lines.push(pump)
    if (key === 'melon') lines.push('放阀下，点红阀出茶', '到量再点一次关阀')
    lines.push(
      ...(ticket
        ? [
            ...(key !== 'melon' ? ['接茶到 ' + r.tea + ' ml'] : []),
            ...(ticket.sugar ? ['加糖 ' + ticket.sugar + ' 泵'] : []),
            iceNeeded(ticket)
              ? '加冰 ' + iceNeeded(ticket) + ' 份'
              : '去冰，不加冰',
          ]
        : ['按签加冰，去冰就跳过']),
      r.milk ? '封杯摇四下再出餐' : '封杯，点出餐牌',
    )
  }
  return [
    r.name,
    '茉莉茶 ' + r.tea + ' ± ' + r.tolerance + ' ml',
    lines,
    r.layered
      ? '茶在上面，奶在下面。'
      : r.foam
        ? '趁泡沫还厚，赶紧送。'
        : '先贴杯签，再看糖冰。',
  ]
}
export function dock(s) {
  if (allHands(s).some((c) => c?.tool === '配方册')) return null
  return Object.hasOwn(clips, s.handbook?.dock) ? s.handbook.dock : '前台夹'
}
export function clipFor(id) {
  return typeof id === 'string' && /^(翻|回)?(前台夹|后档夹)$/.test(id)
    ? id.slice(-3)
    : null
}
export function isBookAction(s, id, h) {
  return (
    s.hands[h]?.tool === '配方册' ||
    clipFor(id) ||
    id === '配方下一页' ||
    id === '配方上一页'
  )
}
// A handwritten copy, never a second label or a live feed from the queue.
function noteFor(label) {
  const taste = sweetness(label)
  const sugar = taste ? taste + ' ' + label.sugar + ' 泵' : ''
  const ice = iceNeeded(label)
  return [
    '#' + label.id + ' · ' + label.n + '/' + label.qty,
    sugar,
    menu[label.drink]?.hot ? '热饮' : ice ? ice + ' 份冰' : '去冰',
  ]
    .filter(Boolean)
    .join('  ')
}
export function bookAction(s, id, h) {
  const item = s.hands[h],
    holding = item?.tool === '配方册'
  const clip = clipFor(id)
  const location = dock(s)
  const current = pageOf(s)
  const show = (page, where = s.handbook?.dock ?? '前台夹', note) => {
    s.handbook = { page, dock: where, ...(note && { note }) }
    return '配方册 · ' + cardText(page)[0]
  }
  if (holding && clip && clip === id) {
    s.hands[h] = null
    return show(current, clip, s.handbook?.note) + '挂好了'
  }
  if (s.clean.hands[h]) return '先洗手再翻配方册'
  if (clip && location !== clip)
    return location ? '配方册在' + location : '配方册在手里'
  if (clip && clip === id && !item) {
    s.hands[h] = { tool: '配方册' }
    return '配方册 · 滚轮翻页，点任意夹挂好'
  }
  if (clip && clip !== id && item) return '空手才能翻页'
  if (
    (clip && clip !== id) ||
    (holding && ['配方上一页', '配方下一页'].includes(id))
  ) {
    const back = id === '配方上一页' || id.startsWith('回')
    return show(
      pages[
        (pages.indexOf(current) + (back ? -1 : 1) + pages.length) % pages.length
      ],
    )
  }
  const lesson = holding && stationLesson(id)
  if (lesson && id !== '标签机' && !(id === '接杯架' && s.blender?.cup?.label))
    return show(lesson.page) + ' · Esc 看「' + lesson.title + '」'
  const choice = typeof id === 'string' && id.startsWith('选签')
  if (
    (holding &&
      (typeof id === 'number' ||
        id === '接杯架' ||
        id === '标签机' ||
        choice)) ||
    (clip && (item?.label || item?.strip))
  ) {
    let label
    if (clip) label = item.label ?? item.strip[0]
    else if (choice) label = printedChoice(s, id)?.first
    else if (id === '标签机') label = nextLabel(s)
    else if (id === '接杯架') label = s.blender?.cup?.label
    else label = s.slots[id]?.label
    if (!label || label.void || !recipe(label)) return '找一张有效的杯签'
    const page = recipePage(label)
    const note = label.n && label.qty ? noteFor(label) : undefined
    return show(page, undefined, note) + (note ? ' · ' + note : '')
  }
  return holding
    ? '拿册点标签机、选签夹或杯垫查签，点配方夹挂回'
    : '空手拿册，持贴签杯可对配方'
}

function recipePage(label) {
  if (label.extraPearls && Object.hasOwn(doublePages, label.drink))
    return doublePages[label.drink]
  return label.drink ?? 'melon'
}

export function quickReference(s, id) {
  const tap = id === '茶阀' || id === '小流量'
  const aimed = tap
    ? s.slots[1]
    : id === '接杯架'
      ? s.blender?.cup
      : typeof id === 'number'
        ? s.slots[id]
        : null
  if ((tap || id === 1) && s.open && !aimed?.label)
    return [
      {
        source: '阀下',
        detail: aimed ? '这杯没有签，先核对杯号和配方。' : '没有接茶的杯子。',
      },
    ]
  const tickets = []
  if (aimed?.label)
    tickets.push([tap ? '阀下的杯子' : '准星下的杯子', aimed.label, aimed])
  else if (id === '标签机') tickets.push(['标签机', nextLabel(s)])
  else if (typeof id === 'string' && id.startsWith('选签'))
    tickets.push(['选签夹', printedChoice(s, id)?.first])
  else
    s.hands.forEach((item, h) => {
      const label = item?.label ?? item?.strip?.[0]
      if (label)
        tickets.push([
          (h ? '右手' : '左手') + (item.strip ? '首签' : ''),
          label,
          item,
        ])
    })
  const lesson = !tickets.length && stationLesson(id)
  if (lesson)
    return [{ source: lesson.title, detail: lesson.detail + '　Esc 看实操' }]
  if (!tickets.length && s.phase === 'prep')
    return [
      {
        source: '七点开早',
        detail: basics.开早[2].slice(0, 4).join(' → ') + ' → 按住切完',
      },
      {
        source: '泡茉莉茶',
        detail: '蓝牌一升，红牌半升。空手 Shift 点牌换档，取包点桶，响两声提篮。',
      },
    ]
  return tickets.map(([source, label, cup]) => {
    if (!label) return { source, detail: '还没有可取的杯签' }
    if (label.void || !recipe(label)) return { source, detail: '废签，请换签' }
    const key = recipePage(label)
    const [name, amount, steps] = cardText(key, label)
    return {
      key,
      check: cupCheck(s, cup),
      source: source + '　' + name,
      detail: noteFor(label) + '　' + amount + '　' + steps.join(' → '),
    }
  })
}

// Only instructions go on the shift slip. Hands, paths, dirt, incomplete
// work, break status and production counters belong to the current shift.
export const assignments = [
  '右排单杯',
  '左排单杯',
  '左排双手',
  '右排双手',
  '左排＋双头',
]
export const relayAssignment = assignments.indexOf('左排＋双头')
const duties = {
  staff: {
    collectStand: '接杯架',
    nearTap: '阀右垫',
    benchDuty: '空台接杯',
    dairy: '奶糖',
    redTap: '接红茶',
    portionDuty: '补珍珠',
    openCartons: '开奶换糖',
    bagging: '装袋',
    earlyBag: '预摆袋',
    fixIce: '查漏冰',
    coldDuty: '备冰袋',
    rushDuty: '临期先递',
    refill: '补冰',
    forecastIce: '提前备冰',
    clearCups: '收废杯',
    fruitPrep: '洗切',
    fruitRunner: '送瓜',
  },
  prepper: {
    potDuty: '煮珠',
    dryDuty: '代订干珠',
    teaSupply: '代订茶',
    melonOrders: '代订瓜',
    cupOrders: '代订杯',
    fruitPrep: '洗切',
    receive: '收瓜',
    fruitRunner: '送瓜',
    fruitLeft: '左排分瓜',
    fruitRight: '右排分瓜',
    milkDuty: '收奶',
    milkOrders: '代订奶',
    teaDuty: '管茶',
    handBrew: '空桶续泡',
    teaQueue: '全队算茶',
    teaReserve: '备桶投茶',
    cupDuty: '补杯',
    autoClean: '倒厨余和收班清洁',
    idleWipe: '等客擦台',
    recycle: '纸板回收',
  },
}
function copy(role, source) {
  const result = {}
  for (const key of Object.keys(duties[role]))
    if (source[key] === true) result[key] = true
  if (role === 'staff')
    result.assignment =
      Number.isInteger(source.assignment) && assignments[source.assignment]
        ? source.assignment
        : 0
  return result
}
// Attribute completed actions, never pending jobs or time spent walking.
// This table is also the unit legend for the historical receipts.
const tasks = {
  firstLitres: '首泡 升',
  refillLitres: '续泡 升',
  reserveLitres: '备茶 升',
  teaLoaded: '预投 升份',
  teaWaste: '清茶渣 次',
  teaShelved: '茶上架 袋',
  pots: '开珠锅 次',
  potScoops: '下锅 份',
  dryShelved: '干珠上架 袋',
  milkShelved: '奶入柜 盒',
  cupLoads: '补杯 次',
  received: '收瓜 箱',
  staffFruitCups: '按签分瓜 杯',
  lemonLoads: '切柠檬 份',
  prepperStarts: '电切启动 次',
  fruitLoaded: '上板 颗',
  fruitMoved: '送瓜 份',
  iceMoved: '补冰 份',
  staffFruitIce: '瓜台铺冰 份',
  filmLoads: '换膜 次',
  sleeves: '补袋 次',
  staffRedMl: '接红茶 毫升',
  staffPearls: '舀珠 份',
  staffWarmLoads: '回热 杯',
  staffLiners: '装冰袋 次',
  milkRepairs: '补奶 杯',
  pearlRepairs: '补珠 杯',
  iceRepairs: '补冰返工 杯',
  rushBags: '递临期袋 袋',
  staffTipFits: '装糖嘴 次',
  staffTipLoads: '送洗糖嘴 次',
  staffDiscarded: '弃杯 杯',
  trashBags: '倒厨余 袋',
  recycled: '回收纸板 张',
  mopped: '拖地 毫升',
  wipes: '擦台 次',
  milk: '订奶 次',
  dry: '订干珠 次',
  melons: '订瓜箱 次',
  mini: '订小瓜 次',
  cups: '订杯 次',
  bags: '订袋 次',
  tea: '订茶 次',
}
export function recordOutput(worker, role, a, b, task, amount = 1) {
  if (!(a > 0 || b > 0 || (tasks[task] && amount > 0))) return
  const plan = copy(role, worker)
  // a/b represent direct/packed cups for staff and loaded/sent fruit for prep.
  const rows = (worker.outputs ??= [])
  const key = dutyText(role, plan)
  let row = rows.find((r) => dutyText(role, r.plan) === key)
  if (!row) {
    row = { plan, a: 0, b: 0 }
    rows.push(row)
  }
  row.a += a
  row.b += b
  if (task) {
    const counts = (row.tasks ??= {})
    counts[task] = (counts[task] ?? 0) + amount
  }
}
function workText(role, { a, b, tasks: counts }, brief = false) {
  const primary =
    role === 'staff'
      ? '直交 ' + a + ' · 装袋 ' + b + ' 杯'
      : '上板 ' + a + ' 颗 · 送瓜 ' + b + ' 份'
  const items = []
  for (const [key, value] of Object.entries(counts ?? {})) {
    if (!Object.hasOwn(tasks, key)) continue
    const [label, unit] = tasks[key].split(' ')
    items.push(label + ' ' + Number(value.toFixed(2)) + ' ' + unit)
  }
  if (!items.length) return primary
  if (a || b) items.unshift(primary)
  return brief && items.length > 2
    ? items.slice(0, 2).join(' · ') + ' 等'
    : items.join(' · ')
}
export function shiftRoster(s, live = false) {
  const roster = {}
  for (const role of Object.keys(duties)) {
    if (!s[role]) continue
    const worker = s[role]
    const plan = copy(role, worker)
    // Show the current shift only on the working slip. A closing receipt
    // must not turn a break or an unfinished order into a rehire instruction.
    if (worker.hiredFrom) plan.hiredFrom = worker.hiredFrom
    if (worker.outputs) {
      plan.outputs = structuredClone(worker.outputs)
      const total =
        role === 'staff'
          ? worker.served + (worker.packed ?? 0)
          : (worker.fruitLoaded ?? 0) + (worker.fruitMoved ?? 0)
      if (total > worker.outputs.reduce((n, r) => n + r.a + r.b, 0))
        plan.partialOutputs = true
    }
    if (worker.fromOutput) plan.fromOutput = true
    if (live) {
      plan.status = worker.active
        ? worker.task && worker.task !== '休息'
          ? '在岗 · ' + worker.task
          : '在岗'
        : worker.hands.some(Boolean)
          ? '已停接 · 手上的做完再休息'
          : '已暂停'
    }
    roster[role] = plan
  }
  if (roster.staff || roster.prepper) return roster
}
export function recordRoster(s) {
  const roster = shiftRoster(s)
  if (roster) s.ledger.roster = roster
}
export function showRoster(roster, add, live = false) {
  if (!roster) return
  add(
    'p',
    live ? '本班分工 · 打烊时记下最后安排' : '收班分工 · 下次在招工牌右键沿用',
    'dash',
  )
  for (const [role, name] of [
    ['staff', '阿满'],
    ['prepper', '小禾'],
  ]) {
    const plan = roster[role]
    if (plan) {
      const status = live && plan.status ? plan.status + ' · ' : ''
      const source = plan.hiredFrom
        ? ' · 起班照第 ' + plan.hiredFrom + ' 天'
        : ''
      add(
        'small',
        name +
          ' · ' +
          status +
          dutyText(role, plan) +
          source +
          (plan.fromOutput ? '途中分工' : ''),
      )
      for (const row of plan.outputs ?? []) {
        if (
          row.tasks ||
          plan.outputs.length > 1 ||
          dutyText(role, row.plan) !== dutyText(role, plan)
        )
          add(
            'small',
            (plan.partialOutputs ? '部分记录 · ' : '完成时 · ') +
              dutyText(role, row.plan) +
              ' · ' +
              workText(role, row),
          )
      }
    }
  }
}
export function dutyText(role, plan) {
  const words =
    role === 'staff' ? [assignments[plan.assignment] ?? assignments[0]] : []
  for (const [key, text] of Object.entries(duties[role])) {
    if (plan[key])
      words.push(key === 'fixIce' && plan.portionDuty ? '复秤查冰和珍珠' : text)
  }
  return words.join('、') || '待命'
}
export function hiringRole(id) {
  return id === '请店员' ? 'staff' : id === '请备料员' ? 'prepper' : undefined
}

// The client selects a receipt, never sends permissions to copy. Sanitize
// against today's equipment and the other hire on both preview and use.
function job(s, role, day, index) {
  const closing = day.roster[role]
  const original = index === undefined ? closing : closing.outputs[index].plan
  const plan = copy(role, original)
  if (role === 'staff' && s.prepper) {
    delete plan.fruitRunner
    delete plan.fruitPrep
  }
  // Hiring the prepper hands off an existing fruit route even when
  // the selected receipt predates that duty.
  if (role === 'prepper' && s.staff?.fruitRunner) plan.fruitRunner = true
  if (plan.assignment === relayAssignment && !s.shaker?.feed)
    plan.assignment = 2
  if (s.loader || !plan.teaDuty) delete plan.handBrew
  if (!s.autoFeed) delete plan.teaReserve
  if (!s.prepPage) delete plan.teaQueue
  const result = { day: day.day, plan }
  if (index !== undefined) result.ticket = day.day + '/' + role + '/' + index
  return result
}
export function previousJob(s, role, selected) {
  if (typeof selected === 'string')
    return jobChoices(s, role).find((option) => option.ticket === selected)
  const day = s.history?.find(
    (d) => d.roster?.[role] && (selected === undefined || d.day === selected),
  )
  if (day) return job(s, role, day)
}

export function jobChoices(s, role) {
  const seen = new Set()
  const result = []
  for (const day of s.history ?? []) {
    if (!day.roster?.[role]) continue
    const closing = day.roster[role]
    const rows = closing.outputs ?? []
    const order = rows.map((_, i) => i)
    if (role === 'staff')
      order.sort((i, j) => rows[j].a + rows[j].b - rows[i].a - rows[i].b)
    for (const i of [undefined, ...order]) {
      const option = job(s, role, day, i)
      const key = dutyText(role, option.plan)
      if (seen.has(key)) continue
      seen.add(key)
      const row =
        i === undefined
          ? rows.find((r) => dutyText(role, r.plan) === dutyText(role, closing))
          : rows[i]
      const original = i === undefined ? closing : row.plan
      result.push({
        ...option,
        receipt: day,
        row: row ?? (rows.length ? { a: 0, b: 0 } : null),
        adjusted: key !== dutyText(role, original),
      })
    }
  }
  return result
}

// Keep browsing local to each seat. Neither the till nor the other seat's
// cursor changes until this player actually clicks the hiring sign.
export function hiringSlips() {
  const chosen = new Map()
  let shift
  function selected(s, role) {
    if (s.day !== shift) {
      shift = s.day
      chosen.clear()
    }
    if (s[role] || !chosen.has(role)) return
    const day = chosen.get(role)
    if (
      jobChoices(s, role).some(
        (option) => (option.ticket ?? option.day) === day,
      )
    )
      return day
    chosen.delete(role)
  }
  function turn(s, role, delta) {
    if (!role || s[role] || !delta) return
    const list = jobChoices(s, role)
    if (list.length < 2) return
    const day = selected(s, role)
    const at = Math.max(
      0,
      list.findIndex((entry) => (entry.ticket ?? entry.day) === day),
    )
    const next = list[(at + Math.sign(delta) + list.length) % list.length]
    chosen.set(role, next.ticket ?? next.day)
  }
  return { selected, turn }
}

export function rehireHint(s, role, selected) {
  const list = jobChoices(s, role)
  if (!list.length) return ''
  const at = list.findIndex((entry) => (entry.ticket ?? entry.day) === selected)
  const old = list[Math.max(0, at)]
  const d = old.receipt
  const work = old.row
    ? (d.roster[role].partialOutputs ? '部分记录 ' : '') +
      workText(role, old.row, true)
    : '全班 ' +
      (role === 'staff'
        ? '直交 ' +
          (d.staffCups ?? 0) +
          ' · 装袋 ' +
          (d.staffPacked ?? 0) +
          ' 杯'
        : '上板 ' +
          (d.prepper?.loaded ?? 0) +
          ' 颗 · 送瓜 ' +
          (d.prepper?.moved ?? 0) +
          ' 份')
  return (
    '\n右键照第 ' +
    old.day +
    ' 天分工' +
    (old.ticket ? '（途中）' : '') +
    (old.adjusted ? '（已调整）' : '') +
    ' · ' +
    dutyText(role, old.plan) +
    (list.length > 1
      ? '\n滚轮换班单 ' +
        (Math.max(0, at) + 1) +
        '/' +
        list.length +
        ' · ' +
        work
      : '')
  )
}

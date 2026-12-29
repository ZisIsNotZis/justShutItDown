import { shopReturn } from './shop-return.js'
import { stockChange } from './stock-value.js'
import { openingIngredients, ingredients } from './ingredient-value.js'
import { openPackaging, packaging } from './packaging.js'
import { startLog, logPurchase, idleReply } from './machine-log.js'
import { reviewCleanup } from './waste.js'
import { returnQuote } from './return-slips.js'
import { saveFirstSlip } from './first-slip.js'
import { scoreCentury, scoreSchool } from './century.js'
import { shopHour } from './labor.js'
import { waterBill } from './boiler.js'
import { keepTastes } from './reunion.js'
import { closeVisit } from './neighborhood.js'
import { changeBalance, money, refundable } from './cash.js'
// Two real seconds per shop minute. Service cut-off does not cancel accepted work.
export const cutoff = 14 * shopHour
export function clock(time) {
  const minutes = 420 + Math.floor(time / (shopHour / 60))
  return (
    (minutes >= 1440 ? '次日 ' : '') +
    String(Math.floor(minutes / 60) % 24).padStart(2, '0') +
    ':' +
    String(minutes % 60).padStart(2, '0')
  )
}
export const rent = 800
export function startLedger(s) {
  return {
    ...(s.wins === bets.length && !s.calls?.plaque
      ? { street: { byDrink: {}, sales: 0, touches: 0 } }
      : {}),
    ...(s.counterInstalled ? { machineLog: startLog(s) } : {}),
    rawLots: openingIngredients(s),
    openingPack: openPackaging(s),
    opening: Math.round(s.money * 100),
    flows: {},
    milkLots: {},
    milkFlow: {},
    pearlFlow: {},
    bagSupply: { bought: 0, byStaff: 0, paidUsed: 0, loose: 0 },
    cupSupply: { cases: 0, packs: 0, loose: 0, cents: 0 },
    opened: null,
    morningSteps: {},
    hostLesson: s.wins >= bets.length,
    pairedTime: 0,
    missed: 0,
    errors: 0,
    spilled: 0,
    wasteTea: 0,
    wasteFruit: 0,
    contracts: 0,
  }
}
export function post(s, category, cents, prepaid = 0) {
  const flows = s.ledger.flows
  flows[category] = (flows[category] || 0) + cents
  changeBalance(s, cents - prepaid)
}
export function receiveCost(s, kind, count, category, cents) {
  post(s, category, -cents)
  const entry = s.ledger.rawLots?.[kind]
  if (entry) {
    entry.bought += count
    entry.paid += cents
  }
}
export function migrateDay(s) {
  if (s.phase) return
  s.phase = 'service'
  s.history = []
  s.ledger = startLedger(s)
  s.ledger.opened = 0
  // Legacy saves lack itemized purchases. Keep pre-migration balances explicit.
  const oldStart = Math.round(((s.bill ?? 0) + 30) * 100)
  const delta = s.ledger.opening - oldStart
  s.ledger.opening = oldStart
  s.ledger.legacy = true
  if (delta) s.ledger.flows['旧档净收支'] = delta
  delete s.bill
}
function cleanDelivery(s) {
  const { errors, missed } = s.ledger
  return [
    errors && '退杯 ' + errors + ' 单',
    missed && '取消 ' + missed + ' 杯',
  ].filter(Boolean)
}
function spillGap(s) {
  return s.ledger.spilled ? ['已洒 ' + Math.ceil(s.ledger.spilled) + ' ml'] : []
}
function groupGap(s, qty) {
  return s.ledger.contracts >= qty
    ? ''
    : '已交齐的最大一单 ' + s.ledger.contracts + ' 杯'
}
function cupGap(s, qty) {
  return s.served >= qty ? '' : '还差 ' + (qty - s.served) + ' 杯'
}
function tenCupReply(s) {
  const kinds = Object.values(s.ledger.sales ?? {}).filter(
    (row) => row.cups,
  ).length
  if (kinds >= 4)
    return (
      '我光念这 ' +
      kinds +
      ' 款都差点串行。你出了 ' +
      s.served +
      ' 杯，愣是没一单退回来。'
    )
  return (
    s.served +
    ' 杯，没退也没超时取消。盯到 ' +
    clock(s.time) +
    '，我这挑刺的先下班了。'
  )
}
export const firstTarget = 3
export const bets = [
  {
    goal: '一天卖满 ' + firstTarget + ' 杯，扣租后经营现金为正',
    bonus: 1200,
    gaps: (s, net) =>
      [
        cupGap(s, firstTarget),
        net <= 0 && '净现金再多 ' + money(1 - net) + ' 才转正',
      ].filter(Boolean),
    reply: '行，房东那份挣回来了。明天别光顾数钱。',
  },
  {
    goal: '单日 10 杯，无退杯、无超时取消',
    bonus: 2000,
    failed: cleanDelivery,
    gaps: (s) => [cupGap(s, 10), ...cleanDelivery(s)].filter(Boolean),
    reply: (s) =>
      s.ledger.partyGuest
        ? s.ledger.partyGuest +
          (s.ledger.partyQty === 100
            ? (s.ledger.partyEvent === '撤场班组' ? '撤场一百杯' : '校庆一百杯') +
              (s.ledger.partyBags
                ? '，装了 ' + s.ledger.partyBags + ' 袋'
                : '') +
              (s.ledger.partyEvent === '撤场班组'
                ? '。台子拆了，没把你的招牌拆了。'
                : '。你小子真把全校叫来了。')
            : s.ledger.partyQty === 24
              ? '运动会二十四杯。你今天跑了几趟？'
              : s.ledger.partyQty === 16
                ? '晨跑十六杯。跑得最勤的我看是你。'
                : '头回来就买一杯。现在人家替你拉了十二杯，你那加盟广告拉来几杯？')
        : tenCupReply(s),
  },
  {
    goal: '交齐 30 杯以上团单，收工前没洒茶',
    bonus: 5000,
    failed: spillGap,
    gaps: (s) => [groupGap(s, 30), ...spillGap(s)].filter(Boolean),
    reply: (s) =>
      s.ledger.contracts >= 100 && s.ledger.staffPacked === 100
        ? '我押你三十杯就得洒。阿满装到第一百杯，我这毛巾还没派上用场。'
        : s.ledger.contracts + ' 杯，茶阀底下一滴没洒。',
  },
  {
    goal: '百杯团单限时交齐，当天零退杯、零取消',
    bonus: 10000,
    failed: cleanDelivery,
    gaps: (s) => [groupGap(s, 100), ...cleanDelivery(s)].filter(Boolean),
    detail: '取消前交齐算赢。过了久等线，客人还是会扣口碑。',
    reply: ({ ledger }) => {
      const run = ledger.strikeRun ?? ledger.festivalRun
      const paid = run?.splits[3]
      const group = ledger.groups?.[run?.id]
      let note = ''
      if (paid != null && group?.paid === 100) {
        if (paid > run.limit)
          note = '赌的是交齐，人家可没赌要站那儿等你。'
        else if (group.bags && run.event === '撤场班组')
          note = '撤场这 ' + group.bags + ' 袋，我光数空瓶都没跟上。'
        else if (group.bags)
          note = '校庆这 ' + group.bags + ' 袋，真让你赶上了。'
      }
      return '百杯这局我认输。' + note + '明天开早，我来跟你学。'
    },
  },
]
// Keep only the evidence shown in the call log, independent of rolling receipts.
function record(log, d) {
  if (d.plaque) log.plaque = { ...d.plaque }
  if (d.won) {
    const i = d.round ?? bets.findIndex((b) => b.goal === d.goal)
    if (i >= 0)
      log.rounds[i] = {
        day: d.day,
        quote: d.quote,
        bonus: d.flows.赌约奖金,
        cups: d.cups,
      }
  }
  if (d.legacy || d.opened == null) return
  reviewCleanup(log, d)
  saveFirstSlip(log, d)
  scoreCentury(log, d)
  scoreSchool(log, d)
  if (d.cups && !d.errors && !d.missed && d.cups > (log.clean?.cups ?? 0))
    log.clean = { day: d.day, cups: d.cups }
  if (d.net > 0 && d.net > (log.best?.net ?? 0))
    log.best = { day: d.day, net: d.net }
}
export function restoreCalls(s) {
  if (s.calls) {
    if (!s.calls.schoolTimes) {
      for (const d of [...s.history].reverse()) scoreSchool(s.calls, d)
    }
    return
  }
  s.calls = { rounds: {}, from: s.history.at(-1)?.day ?? s.day }
  for (const d of [...s.history].reverse()) record(s.calls, d)
}
export function operatingNet(flows) {
  return Object.entries(flows).reduce(
    (sum, [k, v]) => sum + (k === '设备' || k === '赌约奖金' ? 0 : v),
    0,
  )
}
export function settle(s) {
  const l = s.ledger
  if (s.blender?.register) {
    const r = s.blender.register
    l.blender = { ...r }
    if (r.cost && r.sales >= r.cost && !r.crossed) {
      r.crossed = s.day
      l.blender.crossed = s.day
    }
  }
  if (l.bagSupply)
    Object.assign(l.bagSupply, {
      rack: s.opener?.paid || 0,
      dock: s.bagDock?.left || 0,
      transit: !!s.bagDock?.eta,
    })
  const bill = waterBill(s)
  if (bill) post(s, '烧水费', -bill)
  post(s, '房租', -rent)
  const net = operatingNet(l.flows)
  const bet = bets[s.wins]
  const won = !!bet && !l.legacy && !bet.gaps(s, net).length
  if (won) {
    s.wins++
    post(s, '赌约奖金', bet.bonus)
  }
  const stock = { ingredients: ingredients(s), packaging: packaging(s) }
  const quote = won
    ? typeof bet.reply === 'function'
      ? bet.reply(s)
      : bet.reply
    : reviewShift(s, net, l.legacy ? undefined : stockChange([stock]))
  const report = {
    ...l,
    ...stock,
    day: s.day,
    closed: s.time,
    cups: s.served,
    net,
    closing: Math.round(s.money * 100),
    won,
    round: won ? s.wins - 1 : null,
    goal: bet?.goal ?? '继续守住口碑',
    quote,
  }
  const cumulative = shopReturn(report, s.history)
  if (cumulative) report.shopReturn = cumulative
  closeVisit(s, report)
  if (report.plaque) keepTastes(report.plaque, s.history[0])
  keepTastes(report.plaque ?? s.calls.plaque,report)
  if (l.reunion) report.quote = l.reunion.quote
  if (l.table) report.quote = l.table.quote
  if (l.reputation?.卫生 && !report.plaque) {
    report.quote =
      (won ? report.quote + ' ' : '') +
      (l.reputation.卫生 === 1
        ? '人家点的去冰还是正常冰，你记得。瓜皮上那几只，谁点的？'
        : '今天 ' +
          l.reputation.卫生 +
          ' 单都提了果蝇。你这店，回头客里有几只能飞？')
  }
  record(s.calls, report)
  s.history.unshift(report)
  s.history.length = Math.min(30, s.history.length)
  if (s.handbook) delete s.handbook.note
  s.phase = 'closed'
  s.book.accepting = false
  return report.quote
}

function reviewShift(s, net, change) {
  const l = s.ledger
  if (l.advance?.refunded && s.money < 0)
    return (
      '小叶没拿到的茶，退了 ' +
      l.advance.refunded / 100 +
      ' 块。你这单忙完，倒欠 ' +
      (-s.money).toFixed(2) +
      ' 块。'
    )
  if (
    l.prepper &&
    !l.prepper.milkShelved &&
    !l.prepper.pots &&
    !l.prepper.dryShelved &&
    !l.prepper.teaShelved &&
    !l.prepper.redBrews &&
    !l.prepper.redLifts &&
    !l.prepper.refillBatches &&
    !l.prepper.firstLitres &&
    !l.prepper.teaLoaded &&
    !l.prepper.reserveLitres &&
    !l.cupSupply?.loads &&
    !l.prepper.lemonLoads &&
    !l.prepperStarts &&
    !l.prepper.received &&
    !l.prepper.loaded &&
    !l.prepper.moved &&
    !l.prepper.recycled &&
    !l.prepper.mopped &&
    !l.prepper.wipes &&
    !l.prepper.bags
  )
    return '小禾来了一班，瓜没碰着。下回先看一眼订单。'
  if (l.prepper?.lemonLoads && !s.served)
    return '小禾切了 ' + l.prepper.lemonLoads + ' 份柠檬。今天就你俩闻着香了。'
  if (l.prepper?.loaded && !s.served)
    return '小禾上板 ' + l.prepper.loaded + ' 颗瓜，你一杯没卖。'
  if (l.staffFruit && !l.staffCups && !l.staffPacked && !s.served)
    return '阿满给你送了 ' + l.staffFruit + ' 份瓜。你倒是给客人送一杯啊。'
  if (l.staffLoaded && !l.staffCups && !l.staffPacked && !s.served)
    return '阿满搬上砧板 ' + l.staffLoaded + ' 颗瓜。你收银机上还是个零。'
  if (
    l.flows.工资 &&
    !l.prepper &&
    l.staffCups === 0 &&
    !l.staffPacked &&
    !l.staffFruit &&
    !l.staffLoaded
  ) {
    if (l.rushBags)
      return (
        '阿满赶在到期前递了 ' + l.rushCups + ' 杯。下次早点儿，别拿人家当秒表。'
      )
    if (l.staffSleeves)
      return (
        '阿满补了 ' +
        l.staffSleeves +
        ' 摞袋。下回也分几杯给人家装，别光顾着自己忙。'
      )
    if (l.bagSupply?.byStaff)
      return (
        '阿满订了 ' + l.bagSupply.byStaff + ' 只袋。你连一杯都没分给人家装。'
      )
    if (l.staffLiners) {
      if (l.machineLog?.cold?.past)
        return (
          '阿满跑后场装了 ' +
          l.staffLiners +
          ' 只冰袋。全店今天交的冰沙，照原来的钟，有 ' +
          l.machineLog.cold.past +
          ' 杯该叫西瓜汁了。'
        )
      return (
        '阿满装了 ' +
        l.staffLiners +
        ' 只冰袋。下回看一眼取件时间，别让冰比客人先下班。'
      )
    }
    if (l.staffPearls)
      return (
        '阿满给你舀了 ' +
        l.staffPearls +
        ' 勺珍珠。数勺这活儿，隔着屏幕看才轻松。'
      )
    if (l.staffTipLoads)
      return '阿满把糖嘴洗了。下回分他几杯，别等到收摊才想起你有个员工。'
    if (l.staffTrash)
      return '阿满倒了 ' + l.staffTrash + ' 袋厨余。你只给交杯的人算工啊？'
    if (l.staffIce)
      return (
        '阿满补了 ' + l.staffIce + ' 份冰。接杯这活儿，你是打算留给自己加班？'
      )
    return '阿满的工资你结了。右排一杯没给人家留。'
  }
  if (l.expiredSyrup >= 10 && !l.errors && !l.missed)
    return (
      '过期那瓶还剩 ' + l.expiredSyrup + ' 泵。你这店里，糖浆住得比客人久。'
    )
  if (l.missed) return '跑了 ' + l.missed + ' 杯。平台能停单，客人的表可不停。'
  if (l.errors)
    return (
      returnQuote(l) ?? '今天退了 ' + l.errors + ' 单。标签上的字，也算配方。'
    )
  if (!l.prepper && l.flows.工资 && l.flows.售茶 === -l.flows.工资 && net < 0)
    return (
      '今天卖了 ' +
      l.flows.售茶 / 100 +
      ' 块，正好够发阿满的工资。你俩谁给谁打工呢？'
    )
  if (
    !l.prepper &&
    l.staffPacked > 0 &&
    l.flows.工资 < net &&
    net < 0 &&
    l.flows.售茶 > 0
  )
    return (
      '阿满装了 ' +
      l.staffPacked +
      ' 杯，该拿的 ' +
      -l.flows.工资 / 100 +
      ' 块一分没少。你这老板，今天贴了 ' +
      (-net / 100).toFixed(2) +
      ' 块。'
    )
  for (const [key, name] of [
    ['main', '主桶'],
    ['reserve', '备桶'],
  ]) {
    const b = l.baskets?.[key]
    if (!b) continue
    if (b.bitter)
      return (
        name +
        '泡苦了 ' +
        b.bitter / 1000 +
        ' 升。下回听见响，先把滤篮提了再回我话。'
      )
    if (b.purchased && !b.automatic)
      return name + '提篮器第一天上班，一次篮都没提。它也上五休二？'
  }
  if (l.blender) {
    if (l.blender.from === s.day && l.blender.cost && !l.blends)
      return '搅拌机买回来，连个响都没听着。你拿它镇店啊？'
    if (l.blends && !l.blenderSales)
      return '机器打了 ' + l.blends + ' 缸，收银机一杯搅打饮品都没见着。'
    if (l.blender.crossed === s.day)
      return l.blender.hasSlush
        ? '搅打饮品流水够买台搅拌机了。先扣扣原料钱。'
        : '绵瓜流水够买台搅拌机了。先别庆祝，瓜和奶是谁送你的？'
  }
  const idle = idleReply(s)
  if (idle) return idle
  const overnight = l.cupWaste?.groups.隔夜
  if (overnight)
    return (
      '今天倒了 ' + overnight.count + ' 杯隔夜的。昨天舍不得，今天还得洗手。'
    )
  const dumped = l.cupWaste?.groups.自行倒掉
  if (dumped?.tea >= 600)
    return (
      '你自己倒了 ' +
      Math.round(dumped.tea) +
      ' 毫升茶。手重了趁没加料，找个空杯分一分。'
    )
  if (l.splashed >= 30) return '你这捣棒一下去，杯子瘦了，抹布喝饱了。'
  const previous = s.calls.clean
  if (
    s.wins === bets.length &&
    previous &&
    s.served > previous.cups &&
    net > 0 &&
    !l.legacy
  )
    return (
      '第' +
      previous.day +
      '天，' +
      previous.cups +
      '杯。今天' +
      s.served +
      '杯，还是没人退。来，镜头往下挪挪，我看看你怎么摆的。'
    )
  if (l.floorTea >= 300) return '你这地板也点了杯茉莉茶？'
  if (l.lastBrew && !l.lastBrew.needed)
    return '最后这桶，开张没等到，倒是赶上打烊了。'
  if (l.lastBrew)
    return (
      '末桶泡了' +
      l.lastBrew.litres +
      '升，才用了' +
      l.lastBrew.drawn +
      '毫升。下回这点量，蓝牌点' +
      l.lastBrew.needed +
      '下就够了。'
    )
  if (l.closingTea >= 1000)
    return '打烊还剩 ' + l.closingTea + ' 毫升。给水槽办月卡了？'
  if (!s.served) return '今天店里最忙的是房租，到点就扣。'
  if (net <= 0 && l.closingFruit >= 3 && !l.legacy) {
    const last = s.history[0]
    if (last?.day === s.day - 1 && last.closingFruit > l.closingFruit)
      return (
        '比昨天少扔了 ' +
        (last.closingFruit - l.closingFruit) +
        ' 份瓜。别急着笑，今天还扔了 ' +
        l.closingFruit +
        ' 份。'
      )
    const prior = s.history[1]
    if (
      last?.day === s.day - 1 &&
      prior?.day === s.day - 2 &&
      last.closingFruit === l.closingFruit &&
      prior.closingFruit === l.closingFruit
    )
      return (
        '连着三晚，倒了 ' +
        3 * l.closingFruit +
        ' 份瓜。明早先看几杯预订，再瞅瞅洗瓜池上头那块小瓜牌。'
      )
    if (last?.day === s.day - 1 && last.closingFruit >= 3)
      return (
        '昨晚剩 ' +
        last.closingFruit +
        ' 份瓜，今晚剩 ' +
        l.closingFruit +
        ' 份。你这儿最稳定的回头客，是厨余桶。'
      )
    return (
      '卖了 ' +
      s.served +
      ' 杯，收工还剩 ' +
      l.closingFruit +
      ' 份瓜。下回下刀前，先数数签上几杯要瓜。'
    )
  }
  const result = net + (change ?? 0)
  if (net <= 0 && result > 0)
    return (
      '今天钱没多，货架倒是胖了。按出库算还剩' +
      (result / 100).toFixed(2) +
      '块。明天先看看架上还有啥，再点订货。'
    )
  if (net > 0 && result <= 0)
    return (
      '今天现金多了' +
      (net / 100).toFixed(2) +
      '块。把以前买、今天用掉的货算上，' +
      (result ? '还差' + (-result / 100).toFixed(2) + '块。' : '刚好打平。')
    )
  if (net <= 0) return '卖了 ' + s.served + ' 杯，房东比你先回本。'
  if (
    !l.legacy &&
    s.time >= 8 * shopHour &&
    result < rent &&
    l.pairedTime != null
  )
    return (
      '从早七点熬到' +
      clock(s.time) +
      (change ? '，按出库算，今天就剩' : '，房租一扣，今天就剩') +
      (result / 100).toFixed(2) +
      '块。' +
      (l.pairedTime ? '你俩怎么分？' : '你自己那份工钱，打算找谁要？')
    )
  return '这账比你当初连麦时算得明白。'
}

export function buyEquipment(s, name, cents) {
  post(s, '设备', -cents)
  logPurchase(s, name, cents)
  const cash = Math.round(s.money * 100)
  const pending = refundable(s.ledger.advance)
  ;(s.ledger.purchases ??= []).push({
    name,
    cents,
    at: s.time,
    cups: s.served,
    cash,
    pending,
  })
}

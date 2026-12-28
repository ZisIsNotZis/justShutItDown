import { showSealing } from './badge-work.js'
import { ticketValue, ticketSupplies } from './ticket-value.js'
import { shopReturn, showReturn } from './shop-return.js'
import { showDeadlines } from './deadline-readings.js'
import { showPearlLoss } from './pearl-loss.js'
import { closingFruit } from './melon.js'
import { fruitBreakdown, showFruitLoss } from './fruit-loss.js'
import { tableEvent, tableReceipt } from './regular-table.js'
import { nightCharge } from './ice-limits.js'
import { openingNotes, showMorning } from './opening-notes.js'
import { afterSaleWalk, showAfterSale } from './after-sale-walk.js'
import { laborLines } from './labor.js'
import { ingredients, showIngredients } from './ingredient-value.js'
import { packaging, showPackaging } from './packaging.js'
import { showService } from './staff-cost.js'
import { filmReceipt } from './film.js'
import { showTeaLoss, teaBreakdown } from './tea-loss.js'
import { showMilkFlow, showMilkLoss, milkBreakdown } from './milk-loss.js'
import { caseBalance, showCaseOrders } from './case-budget.js'
import { shiftRoster, showRoster } from './roster.js'
import { showPurchases } from './purchase-slip.js'
import { showReturns } from './return-slips.js'
import { waterBill } from './boiler.js'
import { money, balance, refundable } from './cash.js'
import { clock, bets, operatingNet, rent, firstTarget, cutoff } from './day.js'
import { availableCups, looseCost } from './cup-stock.js'
import { streetResult, streetGap } from './neighborhood.js'
import { menu, iceNeeded, recipe, description } from './drinks.js'
import { teaExpired, fruitExpired, emptyTeaMl } from './freshness.js'

// A worked example using only the open counter, never future arrivals.
// Use only simple unsweetened drinks. Beyond five cups a new purchase can
// change the break-even point and the estimate would be misleading.
function firstEstimate(s, net) {
  if (
    s.wins ||
    s.ledger.legacy ||
    s.phase !== 'service' ||
    !s.served ||
    s.book.queue.length ||
    s.time >= cutoff ||
    (s.served >= firstTarget && net > 0)
  )
    return
  // Switch examples only after a real sale. Don't invent a market for
  // pure tea simply because the owner declined the office order.
  const pure =
    (s.book.off?.melon || s.book.remaining?.melon === 0) &&
    !s.book.off?.jasmine &&
    s.ledger.sales?.[menu.jasmine.name]?.cups > 0
  const drink = pure ? 'jasmine' : 'melon'
  const r = menu[drink]
  if (s.book.off?.[drink]) return { notice: r.name + '已下架，暂不试算这款。' }
  const limit = s.book.remaining?.[drink] ?? Infinity
  if (limit === 0) return { notice: r.name + '今日售罄，核对菜单限售。' }
  // Work backwards from the wager before checking the counter. Never
  // quote a profit for a batch that would require another purchase.
  for (let cups = 1; cups <= 5; cups++) {
    const cost = looseCost(s, cups)
    const sales = cups * r.price
    const after = net + sales - cost
    if (s.served + cups < firstTarget || after <= 0) continue
    const tea = cups * r.tea
    const fruit = pure ? null : s.melon
    const ice = cups * iceNeeded({ drink, ice: true })
    const missing = []
    if (limit < cups) missing.push('菜单限售只余 ' + limit + ' 杯')
    if (teaExpired(s)) missing.push('主桶茶到期，先撤茶')
    else if (s.tea + emptyTeaMl < tea)
      missing.push('主桶少 ' + Math.ceil(tea - s.tea - emptyTeaMl) + ' ml 茶')
    if (!pure && fruitExpired(s)) missing.push('切瓜到期，先撤下')
    else if (!pure && fruit < cups)
      missing.push('少 ' + (cups - fruit) + ' 份瓜')
    if (s.ice.bin < ice) missing.push('冰盒少 ' + (ice - s.ice.bin) + ' 份冰')
    const stock = availableCups(s)
    if (stock < cups) missing.push('杯架少 ' + (cups - stock) + ' 只杯')
    if (missing.length) {
      const hint =
        limit < cups
          ? '想多接单，空手 Shift 点后场菜单调整限售。'
          : !pure && fruitExpired(s)
            ? '空手点加瓜，清掉到期的瓜。'
            : s.ice.bin < ice
              ? '去后门制冰机提冰，倒进加冰台。'
              : null
      return { shortfall: { cups, missing, hint, ...(pure ? { drink } : {}) } }
    }
    return { example: { cups, cost, sales, after, tea, fruit } }
  }
  return { notice: '按原价再卖五杯' + r.name + '，经营净现金仍未转正。' }
}
// Called by the between-order guide every frame. Keep the detailed
// receipt, staff and purchase snapshots out of that path.
export function shiftChallenge(s) {
  const { flows, legacy } = s.ledger
  const heat = waterBill(s)
  const night = nightCharge(s)
  const net = operatingNet(flows) - rent - heat - night
  const bet = bets[s.wins]
  const gaps = bet?.gaps(s, net)
  const visit = streetResult(s, rent)
  return {
    heat,
    night,
    net,
    ...firstEstimate(s, net),
    goal: bet?.goal,
    failed: bet?.failed?.(s).join('，') || visit?.failed,
    visit: visit && { ...visit, byDrink: { ...s.ledger.street.byDrink } },
    gaps,
    met: !legacy && gaps?.length === 0,
    legacy,
    first: s.wins === 0,
  }
}
export function liveAccount(s) {
  const { flows } = s.ledger
  const challenge = shiftChallenge(s)
  const table = s.book.queue.find(o => o.event === tableEvent)
  return {
    day: s.day,
    closed: s.time,
    morning: openingNotes(s),
    table: table ? tableReceipt(s, table) : s.ledger.table && structuredClone(s.ledger.table),
    regulars: s.ledger.regulars && structuredClone(s.ledger.regulars),
    hostMissed: s.ledger.hostMissed,
    cancelledGroup: s.ledger.cancelledGroup && { ...s.ledger.cancelledGroup },
    afterSale: afterSaleWalk(s.ledger),
    pairedTime: s.ledger.pairedTime,
    witness: s.ledger.witness && structuredClone(s.ledger.witness),
    cups: s.served,
    ingredients: ingredients(s),
    packaging: packaging(s),
    film: filmReceipt(s.ledger),
    wasteTea: s.ledger.wasteTea,
    teaLoss: s.ledger.wasteTea && teaBreakdown(s.ledger),
    tankTea: Math.round(s.tea + (s.reserve?.tea || 0)),
    fruitLeft: closingFruit(s),
    pearlFlow: { ...s.ledger.pearlFlow },
    pearlLoss: { ...s.ledger.pearlLoss },
    wastePearls: s.ledger.wastePearls,
    wasteFruit: s.ledger.wasteFruit,
    fruitLoss: s.ledger.wasteFruit && fruitBreakdown(s.ledger),
    wasteMilk: s.ledger.wasteMilk,
    milkLoss: s.ledger.wasteMilk && milkBreakdown(s.ledger),
    halfLeft: s.ledger.halfLeft,
    milkFlow: s.ledger.milkFlow && { ...s.ledger.milkFlow },
    openMilk: s.kitchen.milk,
    flows: { ...flows },
    returnSlips: s.ledger.returnSlips && structuredClone(s.ledger.returnSlips),
    lostGroups: s.ledger.lostGroups && structuredClone(s.ledger.lostGroups),
    deadlineReadings: s.ledger.deadlineReadings && structuredClone(s.ledger.deadlineReadings),
    lateByKind: s.ledger.lateByKind && { ...s.ledger.lateByKind },
    changedTea: s.ledger.changedTea,
    swapsSold: s.ledger.swapsSold,
    changedSugar: s.ledger.changedSugar,
    changedIce: s.ledger.changedIce,
    timedIntake: s.ledger.timedIntake && structuredClone(s.ledger.timedIntake),
    pacing: s.ledger.pacing && structuredClone(s.ledger.pacing),
    timeAway: s.ledger.timeAway && { ...s.ledger.timeAway },
    diverted: s.ledger.diverted && { ...s.ledger.diverted },
    handHits: s.ledger.handHits,
    staffLiners: s.ledger.staffLiners,
    tipWashes: s.ledger.tipWashes,
    staffTipLoads: s.ledger.staffTipLoads,
    staffTipFits: s.ledger.staffTipFits,
    machineLog: s.ledger.machineLog && structuredClone(s.ledger.machineLog),
    machineHits: s.ledger.machineHits,
    pumpFills: s.ledger.pumpFills,
    caseBudget: s.protectCases ? Math.max(0, caseBalance(s)) : null,
    caseOrders: s.ledger.caseOrders && { ...s.ledger.caseOrders },
    work: s.ledger.motion?.work && structuredClone(s.ledger.motion.work),
    service:
      s.ledger.motion?.service && structuredClone(s.ledger.motion.service),
    roster: shiftRoster(s, true),
    purchases: s.ledger.purchases?.map((item) => ({ ...item })),
    pending: refundable(s.ledger.advance),
    ...challenge,
    tickets: ticketValue(s.book.queue, challenge.visit?.byDrink),
    supplies: ticketSupplies(s),
    shopReturn: shopReturn({ ...s.ledger, day: s.day, net: challenge.net }, s.history),
    cash: Math.round(s.money * 100),
    history: !!s.history.length,
  }
}
export function showStreetReceipts(d, add, line) {
  if (d.hostMissed) add('aside', d.hostMissed)
  if (d.table) {
    line(
      '街坊拼桌 · #' + d.table.id,
      d.table.paid + ' / ' + d.table.guests.length * 4 + ' 杯',
      'dash',
    )
    const { good, margin, waiting } = d.table
    const timing = margin < 0
      ? '超久等线 ' + -margin + ' 秒'
      : (good == null ? '距久等 ' : '余 ') + margin + ' 秒'
    line('梁叔等候 ' + waiting + ' 秒', timing)
    for (const g of d.table.guests)
      line(
        g.guest + ' · 照 #' + g.ids.join('、#'),
        g.paid + ' 杯 · ' + money(g.cents),
      )
  }
  for (const [guest, v] of Object.entries(d.regulars ?? {}))
    line(
      '回头票 · ' + guest + ' #' + v.id,
      v.good ? description(v.line) : '中断，重新攒',
    )
}

export function showCancelledGroup(group, add, line) {
  if (!group) return
  line(group.name + ' #' + group.id, '交 ' + group.paid + ' 杯 · 撤 ' + group.missed + ' 杯', 'dash')
  if (group.refund) line('未交部分已退预收款', money(group.refund))
  add('small', '按这单废签记 · 回收余饮 ' + group.discarded + ' 杯 · 空杯揭签 ' + group.peeled + ' 张')
}

export function showLiveAccount(a, add, line) {
  add('small', '一口瓜田　/　第 ' + a.day + ' 天　·　营业中仍计时')
  add('h2', '当班试算单')
  line('已交 ' + a.cups + ' 杯 · 售茶流水', money(a.flows.售茶 ?? 0), 'plus')
  showStreetReceipts(a, add, line)
  showCancelledGroup(a.cancelledGroup, add, line)
  showIntake(a, add, line)
  if (a.film) add('small', a.film)
  for (const [k, v] of Object.entries(a.flows)) {
    if (v && !['设备', '赌约奖金', '售茶'].includes(k)) line(k, money(v))
  }
  line('预扣房租', money(-rent), 'dash')
  line('烧水至今', money(-a.heat))
  if (a.night) line('若现在收班 · 上仓夜补', money(-a.night))
  line('经营净现金', money(a.net), 'dash total')
  if (a.flows.设备) line('另记设备', money(a.flows.设备))
  line('现在手头', balance(a.cash))
  const t = a.tickets
  const extra = a.supplies?.cost ?? 0
  if (t?.cups) {
    line('待交 ' + t.cups + ' 杯 · 按签价', money(t.sales), 'dash')
    line('全交再收现钱', money(t.sales - a.pending))
    if (a.supplies) {
      const { plan, pumps, bags, materials } = a.supplies
      const cups = [
        plan.cases && plan.cases + ' 箱',
        plan.packs && plan.packs + ' 包',
        plan.loose && plan.loose + ' 只散杯',
      ]
        .filter(Boolean)
        .join('、')
      line(
        '备料屏 · 糖 ' +
          pumps +
          ' 泵' +
          (cups ? ' · 补杯 ' + cups : ' · 杯够用'),
        money(-(extra - bags.cents - (materials?.total ?? 0))),
      )
      if (bags.need)
        line(
          '再用 ' +
            bags.need +
            ' 袋 · 另付 ' +
            bags.cases +
            ' 箱 ' +
            bags.loose +
            ' 散',
          money(-bags.cents),
        )
      if (materials) {
        line('货架感应 · 再订原料', money(-materials.purchases))
        line(
          '开料、泡茶、烧水和糖运费',
          money(materials.purchases - materials.total),
        )
      }
    }
    const base = a.net + t.sales - extra
    const film = a.supplies?.film
    line('全交后经营净现金试算', money(base))
    if (film?.need) {
      line('待封冷饮 ' + film.need + ' 杯 · 未占用膜 ' + film.stock + ' 张',
        '再买 ' + film.rolls + ' 卷 ' + money(film.cents))
      line('若剩余冷饮全封膜', money(base - film.cents))
      add('small', '上行按整卷付现，热饮扣盖。手扣原配杯盖不用另买膜。')
    }
    add(
      'small',
      a.supplies
        ? a.supplies.materials
          ? '按现签全交，预收抵杯款。按架上和在途存货估算，基础试算未计封膜、额外损耗和等货时间。'
          : '按现签全交，预收抵杯款。估算补杯、糖浆和预约、骑手、大单用袋。未扣其他补料和水电。'
        : '只算已接单，预收抵杯款。未扣接下来的杯袋、补料和水电。',
    )
  }
  showReturn(a.shopReturn, add, line, true)
  showMorning(a.morning, a.closed, add, line)
  showPackaging([a], a.net, add, line)
  showIngredients([a], a.net, add, line)
  laborLines([a], add, line)
  showAfterSale(a, null, add, line, true)
  if (a.visit) {
    const v = a.visit
    line(
      '梁叔回访 · ' + (v.prior ? '第二天' : '第一天'),
      v.cups + ' 杯 · ' + v.kinds + ' 款',
      'dash',
    )
    add(
      'small',
      Object.entries(v.byDrink)
        .map(([drink, n]) => recipe({ drink }).name + ' ×' + n)
        .join('、') || '没交街坊单',
    )
    line('街坊买茶', money(v.sales))
    line('全店支出含设备、预扣房租和烧水', money(v.left - v.sales))
    line('街坊结余', money(v.left), 'total')
    let projected
    if (!v.failed) {
      if (v.left > 0) line('保住正结余 · 最多再扣', money(v.left - 1))
      else line('转正至少还差', money(1 - v.left))
      if (t?.cups) {
        const after = v.left + t.streetSales - extra
        const gap = streetGap(v.cups + t.streetCups, t.streetKinds, after)
        projected = gap
          ? '按这批全交算，' + gap
          : '按这批全交算，三项都够。还得守住卫生，别退杯、别超时取消。'
        line('待交里街坊 ' + t.streetCups + ' 杯', money(t.streetSales))
        line(
          '街坊全交合计 ' +
            (v.cups + t.streetCups) +
            ' 杯 · ' +
            t.streetKinds +
            ' 款',
          '街坊余 ' + money(after),
        )
        add(
          'small',
          (a.supplies
            ? (a.supplies.materials || a.supplies.bags.cents
                ? '已预扣上列全店费用 '
                : '已预扣补杯和糖浆 ') +
              money(extra) +
              '，其他新开支另扣。'
            : '未扣后续开支。') +
            (after <= 0 ? '按此还差 ' + money(1 - after) + ' 才转正。' : ''),
        )
      }
    }
    add(
      'small',
      '小叶的单和纸板回收款不计收入。每天至少 5 杯、3 款，结余要大于零。',
    )
    add(
      'aside',
      v.failed
        ? v.failed + '，明天从第一天算起。'
        : projected ||
            v.reason ||
            (v.prior
              ? '今天守住，打烊挂匾。'
              : '打烊守住这一班，明天再来一天。'),
    )
  }
  if (a.pending) {
    const left = a.cash - a.pending - rent - a.heat - (a.night || 0)
    line('未交杯预收待抵', money(a.pending))
    line(
      a.night ? '若退款再结房租和水电' : '若退款再结房租和烧水费',
      balance(left),
      left < 0 ? 'dash loss' : 'dash',
    )
    add('small', '只算现在已发生的费用，不含后续补货。')
  }
  if (a.wasteTea) {
    line('已弃茶', Math.round(a.wasteTea) + ' ml', 'dash')
    showTeaLoss(a, line)
  }
  if (a.tankTea) line('若现在收班另弃桶中茶', a.tankTea + ' ml')
  if (a.wastePearls) line('已弃珍珠', a.wastePearls + ' 勺', 'dash')
  showPearlLoss(a, add, line)
  if (a.wasteFruit) {
    line('已弃瓜', a.wasteFruit + ' 份', 'dash')
    showFruitLoss(a, add, line)
  }
  if (a.fruitLeft) line('若现在收班另弃切瓜', a.fruitLeft + ' 份')
  showMilkFlow(a, line)
  if (a.wasteMilk) {
    line('已弃鲜奶', Math.round(a.wasteMilk) + ' ml', 'dash')
    showMilkLoss(a, add, line)
  }
  if (a.openMilk) line('若现在收班另弃开封奶', a.openMilk + ' ml')
  showWitness(a.witness, add, line)
  showPurchases(a, add, line)
  showRoster(a.roster, add, true)
  showService(a.service, add, line)
  showSealing(a.work, add, line)
  showCaseOrders(a.caseOrders, add)
  if (a.caseBudget != null) {
    line('杯袋、奶和干珠代订可用', money(a.caseBudget))
    add(
      'small',
      '先留未交杯退款、房租和已发生的烧水费。手动订货、散用和其他支出照常。',
    )
  }
  showReturns(a.returnSlips, add, line)
  if (a.example) {
    const e = a.example
    line(
      '假如再卖 ' +
        e.cups +
        ' 杯' +
        (e.fruit == null ? menu.jasmine.name : menu.melon.name),
      '原价收 ' + money(e.sales),
      'dash',
    )
    line(
      e.fruit == null
        ? '不加糖 · 正常冰'
        : '台上瓜用 ' + e.cups + ' / ' + e.fruit + ' 份',
      '主桶取 ' + e.tea + ' ml',
    )
    line('另付散杯 ' + money(e.cost), '净现金到 ' + money(e.after), 'plus')
    add('small', '只按现有料做正常冰，不算新开支。换口味就得重算。')
  }
  if (a.shortfall) {
    const { cups, missing, hint } = a.shortfall
    line(
      menu[a.shortfall.drink ?? 'melon'].name + ' · 按原价试算',
      '还需至少 ' + cups + ' 杯',
      'dash',
    )
    add('p', missing.join('，') + '。')
    add('small', (hint || '') + '按标准茶量、正常冰核对，补料后再算。')
  }
  if (a.notice) add('p', a.notice, 'dash')
  add('p', '采购按整批入账，设备和奖金另记。房租和烧水费打烊才扣。')
  if (a.legacy) add('aside', '旧档收支不全，这班不计赌约。')
  else if (a.goal) {
    const tease =
      a.first && a.cups === 1 && a.net < 0 && a.net + rent > 0
        ? '梁叔「你漏算了一位。房东，没点茶，也得给钱。」\n'
        : ''
    add(
      'aside',
      tease +
        '梁叔赌约 · ' +
        a.goal +
        '\n' +
        (a.met
          ? '眼下够了，打烊再对账。'
          : a.failed
            ? a.failed + '。这局明天再赌，今天照常结账。'
            : a.gaps.join('，') + '。'),
    )
  }
  add('footer', (a.history ? '↓ 最近一班　' : '') + '↑ 连麦记录　松开 B 返回')
}

// Admission decisions stay with their original setting, even if a player
// changes it or the last group leaves before the side cup is collected.
export function showIntake(d, add, line) {
  if (d.changedTea) line('换茉莉 · 改签 / 实交', d.changedTea + ' / ' + (d.swapsSold || 0) + ' 杯')
  if (d.changedSugar) line('窗口改糖 · 原签改写', d.changedSugar + ' 杯')
  if (d.changedIce) line('窗口改去冰 · 补印', d.changedIce + ' 张')
  if (d.lateByKind)
    add(
      'small',
      '超时未交 · ' +
        Object.entries(d.lateByKind)
          .map(([kind, n]) => kind + ' ' + n + ' 杯')
          .join('、'),
    )
  showDeadlines(d,add,line)
  if (d.diverted)
    line('限流让走', d.diverted.orders + ' 单 · ' + d.diverted.cups + ' 杯')
  if (d.timeAway)
    line(
      Object.values(d.timedIntake ?? {}).some((r) => r.buffered || r.waitAway)
        ? '其中余量不足'
        : '其中预计来不及',
      d.timeAway.orders + ' 单 · ' + d.timeAway.cups + ' 杯',
    )
  for (const [key, row] of Object.entries(d.timedIntake ?? {})) {
    const [seconds, margin] = key.replace('~', '').split('+')
    const open = row.accepted - row.cancelled - row.sold
    add(
      'small',
      seconds +
        ' 秒档' +
        (key.endsWith('~') ? ' · 保口碑' : '') +
        (margin ? ' · 整队留 ' + margin + ' 秒' : '') +
        ' · 散单接 ' +
        row.accepted +
        ' 杯，交 ' +
        row.sold +
        ' 杯' +
        (open ? '，待交 ' + open + ' 杯' : '') +
        (row.cancelled ? '，取消 ' + row.cancelled + ' 杯' : '') +
        '，让走 ' +
        row.away +
        ' 杯' +
        (row.waitAway ? '（其中 ' + row.waitAway + ' 杯防久等）' : '') +
        (row.buffered ? '（其中 ' + row.buffered + ' 杯因保留机动时间）' : '') +
        ' · 售茶已含 ' +
        money(row.cents),
    )
  }
  if (!d.pacing) return
  let rest = (d.diverted?.orders ?? 0) - (d.timeAway?.orders ?? 0)
  for (const [n, r] of Object.entries(d.pacing)) {
    rest -= r.away
    const open = r.admitted - r.sold - r.cancelled
    line('团单交 ' + n + ' 接一 · 散客售出 ' + r.sold + ' 杯', money(r.cents))
    add(
      'small',
      '放行 ' +
        r.admitted +
        ' 杯' +
        (open ? ' · 待交 ' + open + ' 杯' : '') +
        (r.cancelled ? ' · 取消 ' + r.cancelled + ' 杯' : '') +
        ' · 让走 ' +
        r.away +
        ' 单 ' +
        r.cups +
        ' 杯',
    )
  }
  if (rest > 0) line('其他限流让走', rest + ' 单')
  add('small', '散客收款已计入售茶。按接单时的档位统计。')
}

export function showWitness(w, add, line) {
  if (!w) return
  line(clock(w.at) + ' · #' + w.id + ' 看见果蝇', w.source)
  const name = w.worker ?? (w.assignment?.includes('阿满') ? '阿满' : '小禾')
  add(
    'small',
    '最早一批果皮从 ' +
      clock(w.since) +
      ' 放到目击时。' +
      w.assignment +
      (w.task ? ' · ' + name + '当时' + w.task : '') +
      '。',
  )
  if (w.orders > 1) line('目击果蝇', w.orders + ' 单')
  const office = w.admin ? w : w.office
  if (office) {
    const [place, ...waste] = office.source.split(' · ')
    add(
      'small',
      '小叶 #' +
        office.id +
        ' 在 ' +
        clock(office.at) +
        ' 看见了' +
        place +
        '旁的果蝇。' +
        (waste.length ? '当时桶里有' + waste.join('和') + '。' : ''),
    )
  }
  add(
    'small',
    '清皮、扎袋、送后场，再洗手。单机跟单按 Shift+J 排清运，G 喊员工跑一趟，Shift+G 切换小禾常清。',
  )
}

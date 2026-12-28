import { nightCharge } from './ice-limits.js'
import { brewSize } from './tea-portions.js'
import { redPotsFor, redPackCase, redPackCents } from './black-pot-state.js'
import { riskHint } from './ingredient-value.js'
import { prepCost } from './prep-cost.js'
import { bagPurchasePlan } from './bag-stock.js'
import { cupPurchasePlan, packSize } from './cup-stock.js'
import {
  arrived,
  basketPrice,
  singleFruitCents,
  slicedPackCents,
  dockBasket,
  boxCount as lemonsPerBasket,
} from './citrus-stock.js'
import { miniPrice, yieldOf } from './melon-lots.js'
import { money, refundable } from './cash.js'
import { settlementReserve } from './case-budget.js'
import { teaCentsPerLitre } from './brew.js'
import {
  scoopsPerBag,
  boxCount,
  boxPrice,
  dryCredit,
  shelfLimit,
} from './pearl-stock.js'
import { deliveries } from './delivery.js'
import {
  teaLitres,
  teaBoxSize,
  teaRackSpace,
  teaInTransit,
} from './tea-stock.js'
import { allHands, carriedPackaging } from './hands.js'
import {
  cartonMl,
  cartonVolume,
  milkPrice,
  smallMilkPrice,
  shelfSize,
} from './milk-stock.js'
import { crates, cratePrice } from './supply.js'

export const rackPrice = 24
export function dockReady(s) {
  return deliveries.some((d) => d.ready(s))
}

// Only unopened stock on shelves and at docks is visible.
// Delivery notices supply the countdown. No inference about opened stock.
export function rackReport(s) {
  const { supply, dairy, leaves } = s
  const stock = (name, n, unit, info) => [
    name,
    n + unit,
    info ?? (n ? '在架' : '空架'),
    !n,
  ]
  function milk(name, boxes, dock = false) {
    const valid = boxes.filter((b) => b.through >= s.day)
    const old = boxes.length - valid.length
    const today = valid.filter((b) => b.through === s.day).length
    const row = stock(
      name,
      valid.length,
      ' 盒',
      old
        ? old + ' 盒过期'
        : today
          ? today + ' 盒今到期'
          : dock
            ? '待收'
            : undefined,
    )
    if (valid.some((c) => c.small))
      row[1] = valid.reduce((n, c) => n + cartonVolume(c), 0) + ' ml'
    row[3] = !!(dock || old || today || !valid.length)
    return row
  }
  function inbound(name, eta, n, unit) {
    return eta > 0
      ? [name, Math.ceil(eta) + ' 秒', n + unit + '在途']
      : n
        ? [name, n + unit, '待收', true]
        : [name, '—', '无货']
  }
  const milkDock = dairy.dock.length
    ? milk('收奶', dairy.dock, true)
    : inbound(
        '收奶',
        dairy.eta,
        dairy.eta === null ? 0 : 2,
        dairy.small ? ' 小盒' : ' 盒',
      )
  const dates = [
    ...(supply.stockLots ?? []).slice(0, supply.stock),
    ...(supply.spareLots ?? []).slice(0, supply.spare ?? 0),
  ]
  const old = dates.filter((l) => l.through < s.day).length
  const today = dates.filter((l) => l.through === s.day).length
  const fruit = stock(
    supply.spare ? '前后瓜' : '瓜筐',
    supply.stock + (supply.spare ?? 0) - old,
    ' 颗',
    old ? old + ' 颗过期' : today ? today + ' 颗今到期' : undefined,
  )
  if (old || today) fruit[3] = true
  return {
    risk: riskHint(s),
    title: '货架感应  /  第 ' + s.day + ' 天',
    cells: [
      stock('茶包', teaLitres(leaves), ' 升份'),
      milk('奶柜', dairy.shelf),
      fruit,
      inbound(
        '收茶',
        leaves.eta,
        leaves.eta === null ? 0 : (leaves.dockBags ?? teaBoxSize * 3),
        leaves.dockBags % 1 ? ' 升份' : ' 袋',
      ),
      milkDock,
      supply.eta === 0 && supply.dockThrough < s.day
        ? ['后门', crates(supply) + ' 箱', '过期退箱', true]
        : inbound('后门', supply.eta, crates(supply), ' 箱'),
    ],
    note:
      '干珠架 ' +
      s.dry.count +
      ' 袋 · ' +
      (s.dry.eta > 0
        ? '还有 ' + Math.ceil(s.dry.eta) + ' 秒到货'
        : s.dry.eta === 0
          ? '待收 ' + s.dry.dock + ' 袋'
          : '无配送') +
      (s.cupDock?.packs
        ? ' · 空杯' +
          (s.cupDock.eta
            ? Math.ceil(s.cupDock.eta) + '秒到'
            : '待收' + s.cupDock.packs + '包')
        : '') +
      (supply.mini
        ? ' · 小瓜' +
          (supply.mini.eta
            ? Math.ceil(supply.mini.eta) + '秒到'
            : supply.mini.through < s.day
              ? '过期'
              : '待收两份')
        : '') +
      ' · 不计手持和开封',
  }
}

// Only installed readers and supplier notices contribute here.
// Loose hands, opened cartons and prepared ingredients are outside coverage.
export function shortageReport(s, demand, bagCount, day = s.day + Number(s.phase === 'service')) {
  const { leaves, dairy, supply } = s
  const valid = (lot) => lot.through >= day
  const fruit = [...(supply.stockLots ?? []), ...(supply.spareLots ?? [])]
  const rows = []
  // A supplier won't take another order while its previous delivery is
  // being put away. The terminal can see this lock, not the held quantity.
  const busy = (tool) => allHands(s).some((c) => c?.tool === tool) || s.prepper?.hands[0]?.tool===tool
  function row(
    name,
    need,
    shelf,
    delivery,
    size,
    pack,
    price,
    excluded,
    pending,
    buy,
  ) {
    const gap = Math.max(0, need - shelf - delivery)
    const packs = Math.ceil(gap / size)
    const next = need <= shelf ? '—' : pending || (gap ? buy(packs) : '—')
    rows.push({
      name,
      orderCents: 100 * price * packs,
      need,
      shelf,
      delivery,
      gap,
      packs,
      pack,
      excluded,
      next,
    })
  }
  const teaBox = teaBoxSize * 3
  const litres = teaLitres(leaves)
  const brewLitres = brewSize(s, demand.tea)
  const dryBags = Math.ceil((demand.pearls ?? 0) / scoopsPerBag)
  row(
    '茶/升份',
    brewLitres,
    litres,
    leaves.eta === null ? 0 : (leaves.dockBags ?? teaBox),
    teaBox,
    '盒',
    0,
    0,
    teaInTransit(s)
      ? '小禾搬茶'
      : busy('茶盒')
        ? '放茶盒'
        : leaves.eta > 0
          ? '等到货'
          : leaves.eta === 0
            ? !teaRackSpace(s)
              ? '先腾架'
              : '收茶'
            : null,
    () => '订茶',
  )
  const milk = dairy.shelf.filter(valid).length
  const dock = dairy.dock.filter(valid).length
  const expired = (lots) => lots.some((x) => x.through < s.day)
  function milkStep() {
    if (busy('奶盒')) return '放奶盒'
    if (s.prepper?.hands.some((c) => c?.tool === '奶盒')) return '小禾搬奶'
    if (dairy.eta !== null) return '等到货'
    if (expired(dairy.dock)) return '撤旧奶'
    if (dairy.dock.length > dock) return '明撤奶'
    if (!dock) return
    if (expired(dairy.shelf)) return '撤旧奶'
    return dairy.shelf.length === shelfSize ? '先腾柜' : '收奶'
  }
  // Keep physical slots separate from liquid coverage. A small delivery
  // covers six portions, so it saves money only on the last half-batch.
  const volume = (lots) =>
    lots.filter(valid).reduce((sum, c) => sum + cartonVolume(c), 0)
  const stocked = volume(dairy.shelf)
  const milkInbound =
    volume(dairy.dock) + (dairy.eta === null ? 0 : 2 * cartonVolume(dairy))
  const unit =
    dairy.small || [...dairy.shelf, ...dairy.dock].some((c) => c.small)
      ? 130
      : cartonMl
  const gap = Math.max(0, demand.milk - stocked - milkInbound)
  const tail = gap % (2 * cartonMl)
  const small = tail > 0 && tail <= cartonMl
  const onlySmall = small && gap <= cartonMl
  row(
    unit === 130 ? '奶/份' : '奶/盒',
    Math.ceil(demand.milk / unit),
    stocked / unit,
    milkInbound / unit,
    (2 * cartonMl) / unit,
    '批',
    milkPrice,
    dairy.shelf.length + dairy.dock.length - milk - dock,
    milkStep(),
    () =>
      s.money < (onlySmall ? smallMilkPrice : milkPrice)
        ? '查余额'
        : onlySmall
          ? '订小奶'
          : '订奶',
  )
  if (small) {
    const order = rows.at(-1)
    order.orderCents -= (milkPrice - smallMilkPrice) * 100
    order.smallLast = true
  }
  const whole = fruit.filter(valid).length
  const mini = supply.mini
  const smallDelivery = mini && !(mini.through < day) ? 2 : 0
  const portions = fruit
    .filter(valid)
    .reduce((sum, lot) => sum + yieldOf(lot), 0)
  const inbound = crates(supply) * 2
  const rejected = supply.eta === 0 && supply.dockThrough < day ? inbound : 0
  const lack =
    demand.fruit - portions - 5 * (inbound - rejected) - smallDelivery
  const buyMini = lack > 0 && lack <= 2
  const sizes = buyMini || !!mini || fruit.some((lot) => lot.mini)
  function melonStep() {
    if (s.prepper?.hands[0]?.tool === '瓜箱') return '小禾搬箱'
    if (busy('瓜箱')) return '放瓜箱'
    if (mini) return mini.eta ? '等小瓜' : smallDelivery ? '取小瓜' : '清小瓜'
    if (supply.eta > 0) return '等到货'
    if (rejected) return supply.dockThrough < s.day ? '退瓜箱' : '明退箱'
    if (inbound) return supply.stock ? '先腾筐' : '搬瓜箱'
  }
  row(
    sizes ? '瓜/份' : '瓜/颗',
    sizes ? demand.fruit : Math.ceil(demand.fruit / 5),
    sizes ? portions : whole,
    sizes ? 5 * (inbound - rejected) + smallDelivery : inbound - rejected,
    buyMini ? 2 : sizes ? 10 : 2,
    buyMini ? '小瓜' : '箱',
    buyMini ? miniPrice / 100 : cratePrice,
    fruit.length - whole + rejected + Number(!!mini && !smallDelivery),
    melonStep(),
    (packs) =>
      buyMini
        ? s.money * 100 < miniPrice
          ? '查余额'
          : '订小瓜'
        : s.money < cratePrice
          ? '查余额'
          : packs >= 3 && s.money >= 3 * cratePrice
            ? '订三箱'
            : '订一箱',
  )
  const dry = s.dry
  row(
    '珠/袋',
    dryBags,
    dry.count,
    dry.eta === null ? 0 : dry.dock,
    boxCount,
    '盒',
    boxPrice,
    0,
    busy('干珠盒')
      ? '放珠盒'
      : dry.eta > 0
        ? '等到货'
        : dry.eta === 0
          ? dry.count === shelfLimit
            ? '先腾架'
            : '收干珠'
          : null,
    () => (dryCredit(s) ? '赊一袋' : s.money < boxPrice ? '查余额' : '订干珠'),
  )
  if (demand.lemon) {
    const b = s.citrusStock
    const rack = b?.place === 'rack' ? b : null
    const dock = dockBasket(s)
    const count = (lot) => (lot && valid(lot) ? lot.count : 0)
    function basketStep() {
      if (!b) return
      if (b.place === 'hand') return '放果筐'
      if (b.place === 'sink') return '看洗池'
      if (!valid(b)) return b.through < s.day ? '退果筐' : '明退筐'
      if (b.place === 'dock') return arrived(s, b) ? '收柠檬' : '等到货'
      if (b.dayWashed !== day) return day > s.day ? '明重洗' : '重洗筐'
      if (dock) return arrived(s, dock) ? '先切完' : '等到货'
    }
    row(
      '柠檬/颗',
      demand.lemon,
      count(rack),
      count(dock),
      lemonsPerBasket,
      '筐',
      basketPrice,
      (rack?.count || 0) + (dock?.count || 0) - count(rack) - count(dock),
      basketStep(),
      () => {
        if (day === s.day) return '查切片'
        return s.money < basketPrice ? '查余额' : '订一筐'
      },
    )
    const citrus = rows.at(-1)
    if (citrus.shelf && b.dayWashed !== day) citrus.next = basketStep()
  }
  const prep = prepCost(s, demand, day, fruit, brewLitres, dryBags)
  const red = redPotsFor(demand)
  const shelf = s.redStock?.count ?? 0
  const inboundRed = s.redStock?.eta != null ? redPackCase : 0
  const redGap = Math.max(0, red - shelf - inboundRed)
  return {
    title: (day === s.day ? '开门' : '明早') + '缺口 / ' + demand.cups + ' 杯',
    rows,
    ...(red ? { red: { need: red, shelf, inbound: inboundRed, gap: redGap } } : {}),
    quote: purchaseQuote(s, rows, demand.cups || 0, bagCount, prep),
    note: '原料不计手持和开封 · 已领预付杯袋计入试算',
  }
}

// Only additional standard orders cost cash here. Do not rebill consignments,
// pending deliveries, or hypothetical borrowing. All amounts are cents.
function purchaseQuote(s, rows, cups, bagCount, prep) {
  const total = rows.reduce((sum, r) => sum + r.orderCents, 0)
  const balance = Math.round(s.money * 100)
  const shelf = s.cupStock || 0
  const dock = (s.cupDock?.packs || 0) * packSize
  const parcels = carriedPackaging(s)
  const carried = parcels.cups
  const gap = Math.max(0, cups - shelf - dock - carried)
  const plan = cupPurchasePlan(gap)
  const bags = bagCount ? bagPurchasePlan(s, bagCount, parcels) : null
  const pending = refundable(s.ledger.advance)
  const reserve = settlementReserve(s)
  function funds(total) {
    const short = total ? Math.max(0, total - balance) : 0
    const risk = pending ? Math.max(0, total + pending - balance) : 0
    return { total, short, pending, risk }
  }
  return {
    ...funds(total),
    reserve,
    night: nightCharge(s),
    afterReserve: balance - reserve,
    prep,
    afterPrep:
      balance - reserve - total - plan.cents - (bags?.cents ?? 0) - prep.total,
    cups: { need: cups, shelf, dock, carried, gap, ...plan },
    ...(bags ? { bags, packed: funds(total + plan.cents + bags.cents) } : {}),
    withCups: funds(total + plan.cents),
  }
}
export function quoteSummary({ total, short, risk }, label = '料＋杯 ') {
  return (
    label +
    money(total) +
    (short ? ' · 差 ' + money(short) : risk ? ' · 当心退款' : ' · 现款够')
  )
}
export function prepBalance(quote) {
  const net = quote.afterPrep
  return (net < 0 ? '差 ' : '余 ') + money(Math.abs(net))
}
// Show an alternative only when skipping bags actually closes the gap.
function handOption(quote) {
  const net = quote.afterPrep + (quote.bags?.cents ?? 0)
  return quote.afterPrep < 0 && net >= 0 ? ' · 手递余 ' + money(net) : ''
}
function afterClosing(quote) {
  const balance = quote.afterReserve - (quote.packed ?? quote.withCups).total
  return (balance < 0 ? '差 ' : '余 ') + money(Math.abs(balance))
}
// Rack sensors cannot tell whether the missing fruit is already on the tray.
function citrusChoices({ gap, packs, orderCents, next }) {
  const lines = [
    '柠檬 ' + packs + ' 筐 ' + money(orderCents) + ' · 只计后门和架上整果，洗池和切片另看',
  ]
  if (!gap) return lines
  if (next === '查切片') lines.push('先看刀盘和冷盘 · 已切的当天可用份数从缺口扣掉再买')
  const tail = gap % lemonsPerBasket
  const loose = tail * singleFruitCents
  const basket = basketPrice * 100
  if (tail && loose < basket) {
    lines.push('末筐改买 ' + tail + ' 颗净果自切 · 比上面预算少 ' + money(basket - loose))
  }
  lines.push('若还缺 ' + gap + ' 份 · 全买净果自切 ' + money(gap * singleFruitCents) + ' · 全拆包 ' + money(gap * slicedPackCents))
  return lines
}

function paceLine(pace) {
  if (!pace) return '　无已知预订'
  const { target, seconds, missed, late } = pace
  const t = missed ?? late ?? target
  const until = missed ? t.due : t.until
  const lead = '　' + t.guest + ' · ' + until + (missed ? ' 秒前' : ' 秒内') +
    '累计交 ' + t.cups + ' 杯'
  if (!seconds)
    return lead + ' · 每杯约 ' + (Math.floor(until * 10 / t.cups) / 10) + ' 秒'
  const delta = seconds * t.cups - until
  if (missed) return lead + ' · 预计撤单，到点还差 ' +
    (t.cups - Math.ceil(until / seconds) + 1) + ' 杯'
  return lead + (late ? ' · 预计久等，超 ' + delta + ' 秒' :
    ' · 按点交齐可余 ' + -delta + ' 秒')
}
export function quoteLines(report, options = []) {
  if (!report?.quote) return []
  const { cups, withCups, bags, packed, prep } = report.quote
  const { pending, risk } = withCups
  const buy = [
    cups.cases && cups.cases + ' 件',
    cups.packs && cups.packs + ' 包',
    cups.loose && '散买 ' + cups.loose + ' 只',
  ]
    .filter(Boolean)
    .join('、')
  const [tea, milk, melon, dry, citrus] = report.rows
  const items = [milk, melon, dry].map(
    (r, i) =>
      ['奶', '瓜', '干珠'][i] + r.packs + r.pack + ' ' + money(r.orderCents),
  )
  const old = [
    milk.excluded ? '奶 ' + milk.excluded + ' 盒' : '',
    citrus?.excluded ? '柠檬 ' + citrus.excluded + ' 颗' : '',
    melon.excluded ? '瓜 ' + melon.excluded + ' 颗' : '',
  ].filter(Boolean)
  return [
    report.title + ' · ' + quoteSummary(withCups),
    ...(report.red ? [
      '红茶需 ' + report.red.need + ' 包 · 架上 ' + report.red.shelf +
      ' · 待收 ' + report.red.inbound + ' · 缺 ' + report.red.gap +
      ' · 投包 ' + money(report.red.need * redPackCents) + ' 已计入投茶',
      ...(report.red.gap ? ['用完点壶顶架，分 ' + Math.ceil(report.red.gap / redPackCase) + ' 次补红茶'] : []),
    ] : []),
    ...(cups.need
      ? [
          '留款、' +
            (packed ? '装袋' : '手递') +
            '并开工后预计' +
            prepBalance(report.quote) + handOption(report.quote),
          '另备 ' +
            money(prep.total) +
            ' · 投茶 ' +
            money(prep.tea) +
            ' · 糖浆 ' +
            money(prep.sugar) +
            ' · 新烧水 ' +
            money(prep.water),
          ...(prep.freight ? ['换糖运费至少 ' + money(prep.freight) + ' · 已计入预留，分批早叫可能多跑'] : []),
          ...(prep.staleSugar
            ? ['按泵内现余量 · 换下过期糖浆 ' + money(prep.staleSugar) + '，已含在预留内']
            : []),
          '其中寄售 · 奶 ' +
            money(prep.milk) +
            ' · 瓜 ' +
            money(prep.melon) +
            ' · 干珠 ' +
            money(prep.pearls),
        ]
      : []),
    '原料补订 ' +
      money(report.quote.total) +
      ' · 空杯另需 ' +
      money(cups.cents),
    '杯架已付 ' +
      cups.shelf +
      ' 只 · 待收含在途 ' +
      cups.dock +
      (cups.carried ? ' 只 · 已领未装 ' + cups.carried : '') +
      ' 只 · 缺 ' +
      cups.gap +
      ' 只',
    ...(buy
      ? [
          buy +
            (cups.spare ? ' · 余 ' + cups.spare + ' 只' : '') +
            (cups.shelf || cups.dock || cups.carried ? ' · 先用已付杯' : ''),
        ]
      : []),
    ...(cups.cases ? ['每件 30 只 · 后场收完才能再订'] : []),
    ...(cups.packs ? ['每包 10 只 · 空手 Shift 点取杯，拆包装架'] : []),
    ...(bags
      ? [
          quoteSummary(packed, '全装袋 ') +
            ' · 分单装 ' +
            bags.need +
            ' 袋，加 ' +
            money(bags.cents),
          [
            bags.paid && '架上预付 ' + bags.paid + ' 只',
            bags.carried && '已领未装 ' + bags.carried + ' 只',
            bags.dock && '待收含在途 ' + bags.dock + ' 只',
            bags.cases && '订 ' + bags.cases + ' 件袋（每件 20 只）',
            bags.loose && '按只付 ' + bags.loose + ' 袋',
            bags.spare && '新件余 ' + bags.spare + ' 袋',
          ]
            .filter(Boolean)
            .join(' · '),
          ...(packed.risk ? ['装袋后预收全退还差 ' + money(packed.risk)] : []),
        ]
      : []),
    (report.quote.night ? '另留房租、烧水、夜补冰和未抵预收 ' : '另留房租、已烧水费和未抵预收 ') +
      money(report.quote.reserve) +
      ' · ' +
      (packed ? '全装袋后' : '备货后') +
      afterClosing(report.quote),
    ...(options.length
      ? [
          '小叶询单试算 · 含其他预订，点屏上方才改回复',
          '开门起按撤单先后做，只算已知预订' +
            (options.some(o => o.pace?.seconds)
              ? ' · 按设定每杯 ' + options.find(o => o.pace?.seconds).pace.seconds + ' 秒估算'
              : ' · 每杯用时按最紧一单倒推'),
          ...options.flatMap(
            ({ take, selected, cups, quote, pace }) => [
              (selected ? '▶ ' : '　') +
              (take ? '接 ' + take + ' 杯' : '不接') +
              ' / 共 ' +
              cups +
              ' 杯 · ' +
              quoteSummary(quote.withCups) +
              (quote.packed ? ' · 装袋 ' + money(quote.packed.total) : '') +
              ' · 留款后' +
              afterClosing(quote) +
              ' · 开工后' +
              prepBalance(quote) + handOption(quote),
              paceLine(pace),
            ],
          ),
        ]
      : []),
    items.join(' · '),
    ...(milk.smallLast ? ['奶最后一批订小奶 · 两盒各 390 ml'] : []),
    ...(citrus ? citrusChoices(citrus) : []),
    '茶 ' + tea.packs + ' 盒订货免付 · 投茶每升 ' + money(teaCentsPerLitre),
    ...(pending
      ? [
          '料＋杯 · 预收待抵 ' +
            money(pending) +
            (risk
              ? ' · 若补齐再全退，资金缺口 ' + money(risk)
              : ' · 补齐后仍够退款'),
        ]
      : []),
    ...(old.length ? ['按预订日剔除到期货 · ' + old.join('、')] : []),
    '原料按整批 · 不计手中和已开原料 · 未下单',
    '开工按先用临期库存、按需烧水投料 · 未计收款、工资、返工、加急、吸管和制冰保冷',
    '杯袋按现存留到预订日，先用架上袋 · 首盖含在杯价内',
  ]
}

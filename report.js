import { shopReturn, showReturn } from './shop-return.js'
import { showPearlLoss } from './pearl-loss.js'
import { showFruitLoss } from './fruit-loss.js'
import { tomorrow } from './traffic.js'
import { tableGuests } from './regular-table.js'
import { showMorning } from './opening-notes.js'
import { showAfterSale } from './after-sale-walk.js'
import { looseBagCost } from './bag-stock.js'
import { showIngredients } from './ingredient-value.js'
import { showPackaging } from './packaging.js'
import { yieldPeak } from './motion-grid.js'
import { showWork } from './badge-work.js'
import { showService } from './staff-cost.js'
import {filmReceipt} from './film.js'
import { showTeaLoss } from './tea-loss.js'
import { showMilkFlow, showMilkLoss } from './milk-loss.js'
import { showCaseOrders } from './case-budget.js'
import { showRoster } from './roster.js'
import { showPurchases } from './purchase-slip.js'
import { milkLines } from './milk-lots.js'
import { showReturns } from './return-slips.js'
import { liveAccount, showLiveAccount, showCancelledGroup, showStreetReceipts, showIntake, showWitness } from './live-account.js'
import { carryText } from './motion.js'
import { showFirstSlip } from './first-slip.js'
import { accountLine } from './renewal.js'
import { printCentury, printFestival } from './century.js'
import { replyTitle, nextVisit } from './office.js'
import { laborLines } from './labor.js'
import { weekView } from './week-view.js'
import { secondsPerLitre, centsPerLitre } from './boiler.js'
import { recipe } from './drinks.js'
import { hostHint } from './reunion.js'
import { streetGoal, streetResult } from './neighborhood.js'
import { contents } from './cup-waste.js'
import { points, reach } from './reputation.js'
import { balance, money } from './cash.js'
import { bets, clock, rent } from './day.js'
const yuan = (n) => (n / 100).toFixed(2)
function tipSummary(d, line) {
  const staff = d.staffTipFits || d.staffTipLoads
  if (!staff && !d.tipWashes) return
  const work = staff
    ? ' · 阿满送洗 ' + (d.staffTipLoads || 0) + ' 次、装回 ' + (d.staffTipFits || 0) + ' 次'
    : ''
  line('全店 · 糖嘴', '洗净 ' + (d.tipWashes || 0) + ' 次' + work)
}

export function ticketView(s) {
  const root = document.querySelector('#balance')
  let last, lastWeekly
  return (running, keys, index, weekly = false) => {
    const closed = s.phase === 'closed'
    root.hidden = !running || (!closed && !keys.KeyB)
    if (root.hidden) {
      last = null
      return
    }
    const archive = index === -1
    const live = !closed && !archive && (index === -2 || !s.history.length)
    const account = live && liveAccount(s)
    const d = live
      // Refresh the running clock once per shop second. Other changes
      // (including a sale within the same second) invalidate immediately.
      ? JSON.stringify({
          ...account,
          closed: Math.floor(account.closed),
          pairedTime: Math.floor(account.pairedTime),
        })
      : archive
        ? s.calls
        : s.history[Math.max(0, index)]
    if (!d) {
      root.textContent = '还没有日结单 · ↑ 连麦记录 · 松开 B 返回'
      last = null
      return
    }
    if (last === d && weekly === lastWeekly) return
    const scroll = live && typeof last === 'string' ? root.scrollTop : 0
    lastWeekly = weekly
    last = d
    root.replaceChildren()
    root.scrollTop = 0
    function add(tag, text, cls = '') {
      const el = document.createElement(tag)
      el.textContent = text
      el.className = cls
      root.append(el)
      return el
    }
    function line(label, value, cls = '') {
      const el = add('section', label, cls)
      const v = document.createElement('strong')
      v.textContent = value
      el.append(v)
    }
    if (live) {
      showLiveAccount(account, add, line)
      tipSummary(account, line)
      root.scrollTop = scroll
      return
    }
    if (weekly && !archive) return weekView(s.history, index, add, line, closed)
    if (archive) {
      add('small', '梁叔看铺   /   连麦记录     ' + s.wins + ' 场胜出')
      const hundred = Object.keys(d.centuries ?? {}).length ||
        Object.values(d.schoolTimes ?? {}).some(teams => Object.keys(teams).length)
      const replies = [
        '「你还是关店吧。」',
        '「房租有了。明天呢？」',
        '「十杯稳了。毛巾别收。」',
        hundred ? '「百杯，敢再来一回？」' : '「没洒。敢接百杯吗？」',
      ]
      add('h2', s.wins === bets.length ? '「明天开早，我来跟你学。」' : replies[s.wins])
      showFirstSlip(d, add, line)
      if (d.doubleWin) {
        line('年会和校庆 · 两百杯', '第 ' + d.doubleWin.day + ' 天', 'plus')
        add('small', d.doubleWin.quote)
      }
      if (d.cleanupDue) {
        const due = d.cleanupDue
        line(
          '梁叔等你再试 · 第 ' + due.day + ' 天有人看见果蝇',
          due.century
            ? '再交百杯团单'
            : '再交至少 ' + Math.max(1, due.cups) + ' 杯',
        )
        add(
          'small',
          '送走果皮，别让客人看见果蝇。全天零退杯、零取消、零洒漏，经营现金为正。',
        )
      }
      if (d.cleanupWin) {
        line('厨余回访', '第 ' + d.cleanupWin.day + ' 天', 'plus')
        add('small', d.cleanupWin.quote)
      }
      if (d.plaque) {
        line('街坊作证', '梁叔赠匾', 'plus')
        for (const v of [d.plaque.first, d.plaque.last])
          line(
            '第 ' + v.day + ' 天 · ' + v.kinds + ' 款 ' + v.cups + ' 杯',
            '余 ' + money(v.left),
          )
        add('small', '只算街坊收入，扣全店支出含设备')
        const served = d.plaque.served
        if (served) {
          line('挂匾酒 · 第 ' + served.day + ' 天', '梁叔收齐八杯', 'plus')
          add('small', served.quote)
          if (d.table) {
            line(
              '拼桌交齐获好评 · 累计 ' + d.table.count + ' 桌',
              '第 ' + d.table.day + ' 天',
            )
            add(
              'small',
              d.table.guests.map((g) => g.guest).join('、') +
                ' · ' +
                d.table.paid +
                ' 杯',
            )
          }
          line('回头票 · 开早点匾约拼桌', '两人起桌', 'dash')
          add(
            'small',
            '近七个已结营业日，保安、小周、会计、老秦各有两天普通单好评就能带三人来。按末单首杯留票，差评重攒，拼桌成功后重新算。',
          )
          for (const { guest, rows } of tableGuests(s))
            line(
              guest +
                ' · ' +
                rows.map((v) => '第' + v.day + '天 #' + v.id).join('、'),
              rows.length === 2 ? '可约四杯' : '还差一天',
            )
        }
      } else if (s.wins === bets.length) add('small', '回访 · ' + streetGoal)
      if (d.from > 1) add('small', '旧档可查记录从第 ' + d.from + ' 天起')
      if (d.clean)
        line(
          '零退杯零取消 · 第 ' + d.clean.day + ' 天',
          d.clean.cups + ' 杯',
          'plus',
        )
      if (Object.values(d.schoolTimes ?? {}).some(teams => Object.keys(teams).length))
        add('small', '学校百杯 · 七点起算，末杯须赶上久等线')
      for (const [event, teams] of Object.entries(d.schoolTimes ?? {}))
        for (const [crew, best] of Object.entries(teams))
          line(event + ' · ' + crew + ' · 第 ' + best.day + ' 天',
            best.splits[3].toFixed(1) + ' 秒', 'plus')
      for (const [crew, best] of Object.entries(d.centuries ?? {}))
        line(
          (crew.startsWith('送餐组') ? '' : '年会 · ') + crew + ' · 第 ' + best.day + ' 天',
          best.splits[3] + ' 秒',
          'plus',
        )
      if (d.best)
        line(
          '经营净现金最高 · 第 ' + d.best.day + ' 天',
          '¥' + yuan(d.best.net),
          'plus',
        )
      for (let i = 0; i < Math.min(bets.length, s.wins + 1); i++) {
        const call = d.rounds[i],
          bet = bets[i]
        if (i === s.wins) {
          line('下一场', '奖金 ¥' + yuan(bet.bonus), 'dash')
          add('aside', bet.goal)
        } else if (call) {
          line(
            '第 ' + call.day + ' 天 · ' + call.cups + ' 杯交付',
            call.bonus ? '奖金 ¥' + yuan(call.bonus) : '已胜出',
            'dash',
          )
          add('small', bet.goal)
          add('aside', '「' + call.quote + '」')
        } else {
          line('已胜出 · 原单未留存', '', 'dash')
          add('small', bet.goal)
        }
      }
      add(
        'footer',
        '↓ 返回日结单　滚轮翻阅' + (closed ? '　Enter 下班' : '　松开 B 返回'),
      )
      return
    }
    add(
      'small',
      '一 口 瓜 田    /    第 ' +
        d.day +
        ' 天     ·    ' +
        (index + 1) +
        ' / ' +
        s.history.length,
    )
    line(
      '经营净现金',
      (d.net < 0 ? '−' : d.net > 0 ? '+' : '') + money(Math.abs(d.net)),
      'total ' + (d.net < 0 ? 'loss' : 'plus'),
    )
    add('small', '不含设备、奖金　·　收班' + balance(d.closing))
    line(
      d.opened == null
        ? '今日未开门'
        : clock(d.opened) + ' — ' + clock(d.closed),
      d.cups + ' 杯交付',
      'dash',
    )
    if (d.morningSteps && !d.legacy)
      showMorning({
        steps: d.morningSteps,
        lesson: d.hostLesson,
        quiet: d.repeatLesson,
        first: s.calls.firstSlip?.day < d.day ? s.calls.firstSlip : undefined,
      }, d.closed, add, line, true)
    showStreetReceipts(d, add, line)
    showCancelledGroup(d.cancelledGroup, add, line)
    showWitness(d.witness, add, line)
    if (d.cleanupQuote) add('aside', '梁叔「' + d.cleanupQuote + '」')
    if (d.firstSlip)
      add('aside', '梁叔「这张小票我留着。以后每天早上到这个点，咱俩数杯子。」')
    const slip = s.calls.firstSlip
    if (slip && d.day > slip.day && d.opened != null && !d.legacy)
      line(
        '开早后 ' + slip.at.toFixed(1) + ' 秒内交付',
        (d.byFirstSlip || 0) + ' 杯 · 留票那天 ' + slip.count + ' 杯',
      )
    if (d.morningQuote) add('aside', '梁叔「' + d.morningQuote + '」')
    if (d.round === bets.length - 1)
      add('p', '梁叔明天回访 · 赢块「街坊作证」的匾\n' + streetGoal)
    if (d.visit) {
      const v = d.visit
      line(
        '梁叔回访 · 街坊 ' + v.cups + ' 杯 ' + v.kinds + ' 款',
        v.reason || v.streak + ' / 2 天',
        v.passed ? 'plus' : '',
      )
      add(
        'small',
        Object.entries(d.street.byDrink)
          .map(([drink, n]) => recipe({ drink }).name + ' ×' + n)
          .join('、') || '没交街坊单',
      )
      line('街坊 ' + money(v.sales) + ' 扣全店支出', '余 ' + money(v.left))
      add('small', streetGoal)
    }
    if (d.reputation) {
      const r = d.reputation
      line(
        (r.partial ? '接档后' : '街坊榜') + ' · ' + reach(r.closing),
        '口碑 ' + points(r.opening) + ' → ' + points(r.closing),
      )
      line(
        '评价记录',
        '好评 ' +
          r.好评 +
          ' · 退杯 ' +
          r.退杯 +
          ' · 久等 ' +
          r.久等 +
          ' · 取消 ' +
          r.取消 +
          (r.卫生 ? ' · 卫生 ' + r.卫生 : '') +
          (r.化冰 ? ' · 化冰 ' + r.化冰 : ''),
      )
    }
    showReturns(d.returnSlips, add, line)
    if (d.meltedCups)
      add(
        'p',
        '交到手时冰已化完 ' +
          d.meltedCups +
          ' 杯 · 普通冰饮可以晚点加冰，做完尽早送出',
      )
    if (d.office)
      line(
        (d.office.catering ? '送餐组去冰 ' : '小叶询单 ') + d.office.requested + ' 杯',
        '承接 ' + d.office.take + ' 杯',
      )
    if (d.reply) {
      line(replyTitle(d.reply), nextVisit(d.reply))
      add('small', (d.reply.recovered ? '回访 #' + d.reply.recovered + ' · ' : '') + d.reply.text)
    } else if (d.invitation)
      line(
        '小叶留言 · 来自 #' + d.invitation.from,
        '下次想订 ' + d.invitation.qty + ' 杯',
      )
    if (d.fromTail) line('队尾等到空位', d.fromTail + ' 单')
    if (d.fullAway)
      line('满单流失', d.fullAway.orders + ' 单 · ' + d.fullAway.cups + ' 杯')
    showIntake(d, add, line)
    for (const r of Object.values(d.suggestions ?? {})) {
      line(
        recipe({ drink: r.from }).name + ' → ' + recipe({ drink: r.to }).name,
        money(r.sales),
        'dash',
      )
      add(
        'small',
        '改点 ' +
          r.ordered +
          ' 杯 · 交付 ' +
          r.sold +
          ' 杯 · 超预算 ' +
          r.price +
          ' 人 · 不合口味 ' +
          r.taste +
          ' 人' +
          (r.discount ? ' · 已让 ' + money(r.discount) : ''),
      )
    }
    for (const [drink, cups] of Object.entries(d.limited ?? {}))
      line(recipe({ drink }).name + '限售 · 整单未接', cups + ' 杯')
    if (d.milkLimited) line('鲜奶共限 · 整单未接', d.milkLimited + ' 杯')
    if (d.pearlLimited) line('珍珠共限 · 整单未接', d.pearlLimited + ' 杯')
    if (d.steppedLabels)
      line('踩到外签 / 机上补印', d.steppedLabels + ' / ' + (d.reprintedMarks || 0) + ' 张')
    if (d.reliefs) line('搭档离线 · 原位接班', d.reliefs + ' 次')
    if (d.unlisted) line('因下架未接', d.unlisted + ' 杯')
    if (d.day === s.day) add('small', tomorrow(d.day))
    if (d.arrivals) {
      const sorted = Object.entries(d.arrivals).sort((a, b) => b[1] - a[1])
      line('接单最多 · ' + sorted[0][0], sorted[0][1] + ' 单')
    }
    for (const [id, g] of Object.entries(d.groups ?? {}))
      line(
        '团单 #' + id + ' · 收到 ' + g.bags + ' 袋',
        g.paid + '/' + g.qty + ' 杯结款',
      )
    if (d.accounts) {
      const a = d.accounts
      line(accountLine(a), '对账日', 'dash')
      add(
        'small',
        a.stop
          ? '未续订 · ' + a.stop
          : '第 ' + a.next + ' 天开门续订 12 杯 · 三个科各四杯',
      )
    }
    printCentury(d.century, line)
    printFestival(d.festivalRun, line)
    printFestival(d.strikeRun, line)
    if (d.doubleQuote) add('aside', '梁叔「' + d.doubleQuote + '」')
    if (d.century)
      add(
        'small',
        '入榜须全天净现金为正，无退杯、取消、洒漏和卫生扣分。按百杯收齐时的班底分榜。',
      )
    if (d.staffCups != null && d.flows.工资)
      line(
        d.staffIce ? '阿满 · 补冰 ' + d.staffIce + ' 份' : '阿满当班',
        '直交 ' +
          d.staffCups +
          ' · 装袋 ' +
          (d.staffPacked ?? 0) +
          (d.standCups ? ' · 架取 ' + d.standCups : ''),
      )
    const supply = d.cupSupply
    if (
      supply &&
      (supply.cents || supply.rack || supply.dock || supply.loads)
    ) {
      line('空杯进货（已计入杯材）', money(supply.cents))
      line(
        '整件 × ' + supply.cases + '（每件 30 只）',
        '单包 × ' + supply.packs + ' · 散杯 ' + supply.loose + ' 只',
      )
      if (supply.loads)
        line(
          '小禾 · 空杯上架',
          supply.loads +
            ' 包' +
            (supply.doubles ? ' · 双提 ' + supply.doubles + ' 趟' : ''),
        )
      line(
        '架上剩 ' + supply.rack + ' 只',
        (supply.transit ? '在途 ' : '后场 ') + supply.dock + ' 包',
      )
    }
    if (d.strawSupply)
      line(
        '独立吸管 · 用 ' + d.strawSupply.used + ' 支',
        '换了 ' + d.strawSupply.packs + ' 盒',
      )
    const bags = d.bagSupply
    if (
      bags &&
      (bags.bought || bags.paidUsed || bags.loose || bags.rack || bags.dock)
    ) {
      if (bags.bought)
        line(
          '预付进货 ' + bags.bought + ' 只',
          bags.byStaff ? '阿满订了 ' + bags.byStaff + ' 只' : '自己订货',
        )
      line(
        '打包袋 · 本班用量',
        '预付 ' + bags.paidUsed + ' 只 · 散取 ' + bags.loose + ' 只',
      )
      const stock = d.packaging?.bags
      if (stock && stock.paid !== stock.expense) {
        const loose = bags.loose * looseBagCost
        line('打包袋 · 实付 / 耗用', '¥' + yuan(stock.paid + loose) + ' / ¥' + yuan(stock.expense + loose))
        if (stock.value) line('预付袋留到明天', '库存值 ¥' + yuan(stock.value))
      }
      if (bags.rack || bags.dock)
        line(
          '预付结余',
          '架上 ' +
            bags.rack +
            ' 只 · ' +
            (bags.transit ? '在途 ' : '后场 ') +
            bags.dock +
            ' 只',
        )
    }
    if (d.rushBags)
      line('阿满 · 临期先递', d.rushBags + ' 袋 · ' + d.rushCups + ' 杯')
    if (d.portionLessons?.length)
      line('阿满 · 新学会', '按签补珍珠 ' + d.portionLessons.join('、') + ' 勺')
    if (d.handRinses) line('全店 · 洗手', d.handRinses + ' 次')
    tipSummary(d, line)
    if (d.staffTrash) line('阿满 · 临时清运', d.staffTrash + ' 袋')
    if (d.staffPearls)
      line(
        '阿满 · 实舀珍珠',
        d.staffPearls +
          ' 勺' +
          (d.staffTrayPearls ? ' · 其中盒取 ' + d.staffTrayPearls + ' 勺' : ''),
      )
    if (d.staffWarmLoads) line('阿满 · 补珠送回加热', d.staffWarmLoads + ' 杯')
    if (d.staffFilmLoads) line('阿满 · 封口机', '换了 ' + d.staffFilmLoads + ' 卷膜')
    if (d.staffSleeves) line('阿满 · 撑袋架', '补了 ' + d.staffSleeves + ' 摞')
    if (d.nearPickups) line('阿满 · 阀右绿垫', '接杯 ' + d.nearPickups + ' 次')
    showRoster(d.roster, add)
    showCaseOrders(d.caseOrders, add)
    if (d.motorLoads) line('电动压头 · 柠檬入盘', d.motorLoads + ' 份')
    if (d.prepperStarts) line('小禾 · 启动压头', d.prepperStarts + ' 次')
    if (d.rowDraws) line('读签秤 · 自动接茶', d.rowDraws + ' 趟')
    if (d.autoRows) line('读签秤 · 整排自启', d.autoRows + ' 趟')
    if (d.staffFruitCups) line('小禾 · 按签分瓜', d.staffFruitCups + ' 杯')
    if (d.prepper?.lemonLoads)
      line('小禾 · 柠檬入盘', d.prepper.lemonLoads + ' 份')
    if (d.prepper?.milkShelved)
      line('小禾 · 鲜奶入柜', d.prepper.milkShelved + ' 盒')
    if(d.prepper?.pots) line('小禾 · 开珍珠锅',d.prepper.pots+' 锅 · 投料 '+d.prepper.potScoops+' 份')
    if (d.prepper?.dryShelved) line('小禾 · 干珠补架', d.prepper.dryShelved + ' 袋')
    if (d.prepper?.redBrews || d.prepper?.redLifts)
      line('小禾 · 红壶', '投包 ' + (d.prepper.redBrews || 0) + ' 次 · 提篮 ' + (d.prepper.redLifts || 0) + ' 次')
    if (d.prepper?.refillBatches)
      line('小禾 · 手动续泡', d.prepper.refillBatches + ' 桶 · ' + d.prepper.refillLitres + ' 升')
    if (d.prepper?.firstLitres) line('小禾 · 开早投茶', d.prepper.firstLitres + ' 升')
    if (d.prepper?.teaShelved)
      line('小禾 · 茶架补货', d.prepper.teaShelved + ' 小袋')
    if (d.prepper?.reserveLitres)
      line('小禾 · 备桶浸泡', d.prepper.reserveLitres + ' 升')
    if (d.prepper?.teaWaste || d.prepper?.teaLoaded)
      line(
        '小禾 · 茶桶',
        '预投 ' +
          (d.prepper.teaLoaded ?? 0) +
          ' 升份 · 清渣 ' +
          (d.prepper.teaWaste ?? 0) +
          ' 次',
      )
    if (d.prepper)
      line(
        '小禾 · 上板 ' +
          d.prepper.loaded +
          ' 颗' +
          (d.prepper.received ? ' · 搬 ' + d.prepper.received + ' 箱' : ''),
        '补瓜 ' +
          d.prepper.moved +
          ' 份' +
          (d.prepper.mopped
            ? ' · 拖地 ' + Math.round(d.prepper.mopped) + ' ml'
            : '') +
          (d.prepper.wipes ? ' · 擦台 ' + d.prepper.wipes + ' 次' : '') +
          (d.prepper.bags ? ' · 厨余 ' + d.prepper.bags + ' 袋' : '') +
          (d.prepper.recycled ? ' · 回收 ' + d.prepper.recycled + ' 张' : ''),
      )
    if (d.staffRedMl) line('阿满 · 接红茶', d.staffRedMl + ' 毫升')
    if (d.combinedRepairs) {
      line('阿满 · 抽杯装回', d.repairCups + ' 杯 · 其中 ' + d.combinedRepairs + ' 杯一次补多项')
      add('small', '以下按配料分列，同一杯可计入多项。')
    }
    if (d.iceRepairs) line('阿满 · 抽杯补冰后装回', d.iceRepairs + ' 杯')
    if (d.milkLesson) line('阿满 · 复秤样杯', '学会查漏奶')
    if (d.milkRepairs) line('阿满 · 抽杯补奶后装回', d.milkRepairs + ' 杯')
    if (d.sugarHolds) line('复秤 · 糖线不符', d.sugarHolds + ' 次')
    if (d.sugarRepairs) line('阿满 · 抽杯补糖后装回', d.sugarRepairs + ' 杯 · ' + d.repairedPumps + ' 泵')
    if (d.pearlRepairs) line('阿满 · 抽杯补珠后装回', d.pearlRepairs + ' 杯')
    if (d.pullChecks)
      line(
        '抽杯减重',
        d.pullChecks.count + ' 次 · 超差 ' + d.pullChecks.off + ' 次',
      )
    if (d.weighing)
      line(
        '取餐复秤',
        d.weighing.count + (d.sugarHolds ? ' 次 · 拦杯 ' : ' 次 · 超差 ') + d.weighing.held + ' 次',
      )
    if (d.staffLoaded) line('阿满 · 洗好上板', d.staffLoaded + ' 颗')
    if (d.staffFruit) line('阿满 · 接瓜盒送到加瓜台', d.staffFruit + ' 份')
    if (d.prepMotion) {
      const p = d.prepMotion,
        b = p.longest
      line(
        '小禾工牌 · ' + p.metres.toFixed(1) + ' 米',
        '受阻约 ' + (p.blocked / 10).toFixed(1) + ' 秒',
      )
      if (b)
        add(
          'small',
          clock(b.at) +
            ' 去' +
            b.key +
            '途中连续受阻约 ' +
            (b.ticks / 10).toFixed(1) +
            ' 秒，当班最长。',
        )
    }
    if (d.motion)
      line(
        '工牌收尾 ' + d.motion.cups + ' 杯',
        d.motion.metres.toFixed(1) +
          ' 米 · 受阻 ' +
          (d.motion.blocked / 10).toFixed(1) +
          ' 秒',
      )
    for (const [name, log] of [['小禾', d.prepMotion], ['阿满', d.motion]]) {
      const peak = yieldPeak(log)
      if (peak) add('small', name + '最常受阻的玩家站位（面朝前台） · ' + peak.label)
    }
    showWork(d.motion, add, line)
    showService(d.motion?.service, add, line)
    if (d.motion?.trips) {
      const t = d.motion.trips
      line(
        t.partial ? '工牌 · 部分记录' : '阿满 · 接杯',
        t.starts + ' 趟 · 双杯 ' + t.pairs + ' 趟',
      )
      for (const side of ['left', 'right', 'near', 'bench']) {
        if (d.motion.carry?.[side]?.starts)
          line(
            (side === 'bench' ? '空台' : side === 'near' ? '阀右垫' : side === 'left' ? '左排' : '右排') +
              '起步 · 持杯' +
              (d.motion.carry.partial ? '（部分）' : ''),
            carryText(d.motion, side),
          )
      }
      if (t.manual || t.opened)
        line(
          '阿满 · 用袋动作',
          '手取 ' + t.manual + ' 次 · 撑袋 ' + t.opened + ' 次',
        )
    }
    showAfterSale(d, s.history[Math.max(0, index) + 1], add, line)
    for (const [seat, w] of Object.entries(d.walks ?? {}))
      line(
        '手环 · ' + (Number(seat) + 1) + ' 号位',
        w.metres.toFixed(1) + ' 米 · 空手 ' + w.free.toFixed(1) + ' 米',
      )
    line('早班', balance(d.opening))
    if (d.advance) {
      const a = d.advance
      line('团单 #' + a.id + ' 预收（另记）', money(a.received))
      line('已抵 / 已退', money(a.applied) + ' / ' + money(a.refunded))
    }
    for (const [k, n] of Object.entries(d.flows)) {
      if (n)
        line(k, (n > 0 ? '+ ' : '− ') + yuan(Math.abs(n)), n > 0 ? 'plus' : '')
    }
    showPurchases(d, add, line)
    if (d.plannedLitres) {
      line('开早定量 / 营业追加（升）', d.plannedLitres + ' / ' + (d.extraLitres || 0))
    }
    if (d.heating) {
      line(
        '加热 / 取用 / 排空（升）',
        [
          (d.heating / secondsPerLitre).toFixed(2),
          d.water || 0,
          (d.drainedWater || 0).toFixed(2),
        ].join(' / '),
      )
      if (d.drainedWater >= 1 && d.water > 0 && !d.plannedLitres &&
          Math.abs(d.heating / secondsPerLitre - d.water - d.drainedWater) < 0.001 &&
          -d.flows?.烧水费 === (d.water + d.drainedWater) * centsPerLitre)
        add('small', '排掉的热水花了 ¥' + yuan(d.drainedWater * centsPerLitre) +
          '，已含在烧水费里。只做预订时，开早看备料屏，Shift 点烧水机下牌按单烧水。')
    }
    if (d.credit) {
      line(
        '新欠 / 抵还（另记）',
        money(d.credit.drawn) + ' / ' + money(d.credit.repaid),
      )
      line('当班最高欠款', money(d.credit.peak))
    }
    line('收班', balance(d.closing), 'dash total')
    line('经营净现金（不含设备、奖金）', yuan(d.net))
    showReturn(shopReturn(d, s.history.slice(index + 1)), add, line)
    showPackaging([d], d.net, add, line)
    showIngredients([d], d.net, add, line)
    laborLines([d], add, line)
    if (d.sales) {
      const rows = Object.entries(d.sales).sort(
        (a, b) => b[1].cents - a[1].cents,
      )
      const accounted = rows.reduce((sum, [, row]) => sum + row.cents, 0)
      line(
        '售茶明细 · 已计入流水',
        accounted === d.flows.售茶 ? '按交杯计' : '仅接档后',
        'dash',
      )
      for (const [name, row] of rows)
        line(name + ' × ' + row.cups, money(row.cents))
    }
    if (d.twinPress)
      line('后机双口', d.twinPress + ' 次 · 出冰 ' + d.twinIce + ' 份')
    if (d.madeIce) line('台上制冰机', d.madeIce + ' 份 · 水电已入账')
    if (d.iceNight) {
      const {before, made, after} = d.iceNight
      line('后机留冰 ' + before + ' 份', '夜补 ' + made + ' 份 · 明早 ' + after + ' 份')
    }
    if (d.bankIce) line('扩容仓制冰 ' + d.bankIce + ' 份', '含夜补 · 水电 ¥' + (d.bankIce / 100).toFixed(2))
    if (d.blender) {
      const b = d.blender
      line(
        (b.partial && b.from === d.day ? '接档后 · 打 ' : '搅拌机 · 当班打 ') +
          (d.blends ?? 0) +
          ' 缸',
        '交 ' + (d.blenderSales ?? 0) + ' 杯',
        'dash',
      )
      if (d.manualRinses || d.autoRinses)
        line(
          '洗缸 · 手动 ' + (d.manualRinses ?? 0) + ' 次',
          '自动 ' + (d.autoRinses ?? 0) + ' 次',
        )
      if (d.mainWashes || d.reserveWashes)
        line("过期茶洗消启动", "主桶 " + (d.mainWashes || 0) + " 次 · 备桶 " + (d.reserveWashes || 0) + " 次")
      if (d.jarCycles)
        line(
          '搅拌缸清洗消毒 ' + d.jarCycles + ' 次',
          '含奶程序 ' + (d.dairyCycles ?? 0) + ' 次',
        )
      if (d.dumpedBlends) line('缸内弃料', d.dumpedBlends + ' 次')
      line(
        (b.partial ? '接档' : '购机') +
          '起 · 第 ' +
          b.from +
          ' 至 ' +
          d.day +
          ' 天',
        b.sold + ' 杯 ' + money(b.sales),
      )
      add(
        'small',
        (b.cost ? '购机 ' + money(b.cost) + '。' : '旧档购机价未记。') +
          '累计流水没扣原料和损耗，不能据此判定回本。',
      )
    }
    if(filmReceipt(d))add('small',filmReceipt(d))
    if (d.lastBrew) {
      const { litres, drawn, needed, cents } = d.lastBrew
      line(
        '末桶 ' + litres + ' 升 · 流出 ' + drawn + ' ml',
        '茶底可省 ' + money(cents),
      )
      add(
        'small',
        needed
          ? '按这回用量，点茶架蓝牌取 ' +
              needed +
              ' 小袋就够。只算茶底，没扣烧水费。'
          : '末桶一滴没动。下回等来单再烧？',
      )
    }
    if (d.redTailMl) line('签杯接红壶尾茶', d.redTailMl + ' ml · 已出壶')
    if (d.blackBrews)
      line(
        '红茶滤包 ' + d.blackBrews + ' 包',
        '壶内弃茶 ' + (d.blackWaste || 0) + ' ml · 已计入弃茶',
      )
    add(
      'p',
      (d.replacedLids ? '换盖 ' + d.replacedLids + ' 只　' : '') +
        '弃茶 ' +
        Math.round(d.wasteTea) +
        ' ml' +
        '　洒茶 ' +
        Math.round(d.spilled) +
        ' ml' +
        (d.floorTea
          ? '（其中流到地上 ' + Math.round(d.floorTea) + ' ml）'
          : '') +
        '　弃瓜 ' +
        d.wasteFruit +
        ' 份' +
        (d.earlyFruitWaste
          ? '（其中提前撤瓜 ' + d.earlyFruitWaste + ' 份）'
          : '') +
        (d.closingFruit ? '（含收工余瓜 ' + d.closingFruit + ' 份）' : '') +
        '　弃冰 ' +
        (d.wasteIce || 0) +
        ' 份' +
        (d.returnWaste ? '（含退冰槽 ' + d.returnWaste + ' 份）' : '') +
        (d.flyingIce ? '（含捣飞 ' + d.flyingIce + ' 份）' : '') +
        (d.fruitIce ? '　瓜台保冷用冰 ' + d.fruitIce + ' 份' + (d.staffFruitIce ? '（阿满 ' + d.staffFruitIce + ' 份）' : '') : '') +
        (d.wasteLemon ? '　弃柠檬 ' + d.wasteLemon + ' 份' : '') +
        (d.splashed
          ? '\n捣瓜溅出 ' + Math.round(d.splashed) + ' ml（已计入洒茶、弃奶）'
          : '') +
        '\n退杯 ' +
        d.errors +
        ' 单　超时取消 ' +
        d.missed +
        ' 杯' +
        (d.wasteMilk || d.wastePearls
          ? '\n弃奶 ' +
            Math.round(d.wasteMilk || 0) +
            ' ml　弃珍珠 ' +
            (d.wastePearls || 0) +
            ' 份'
          : ''),
    )
    showTeaLoss(d, line)
    showFruitLoss(d, add, line)
    showPearlLoss(d, add, line)
    showMilkFlow(d, line)
    showMilkLoss(d, add, line)
    for (const [label, value] of milkLines(d.milkLots))
      line((d.milkLots.partial ? '接档后' : '') + '鲜奶' + label, value)
    if (d.milkLots?.expired || d.milkLots?.warm)
      add('p', '整盒报废已计入弃奶。进货时已付款，撤货时不再扣钱。')
    if (d.preloaded)
      line(
        '主桶自动投茶',
        d.preloaded.batches + ' 批 · ' + d.preloaded.litres + ' 升',
      )
    for (const [key, name] of [
      ['main', '主桶'],
      ['reserve', '备桶'],
    ]) {
      const b = d.baskets?.[key]
      if (!b) continue
      line(
        name + '提篮' + (b.purchased ? ' · 今日装机' : ''),
        '手提 ' + b.manual + ' 次 / 自动 ' + b.automatic + ' 次',
      )
      if (b.meter) {
        const { paid, cycles, from } = b.meter
        const source = paid ? '购机' : '接档'
        add(
          'small',
          '第 ' +
            from +
            ' 天' +
            source +
            '起自动 ' +
            cycles +
            ' 次' +
            (paid
              ? ' · 购机 ' +
                money(paid) +
                (cycles ? '，折合每次 ' + money(Math.round(paid / cycles)) : '')
              : ' · 原价未记录'),
        )
      }
      if (b.bitter) line(name + '泡苦（已计入弃茶）', b.bitter + ' ml')
    }
    if (d.autoTea) line('空桶自动下放', d.autoTea + ' ml')
    if (d.replaceSyrup)
      line('下班交接 · 明早换糖', '泵里 ' + d.replaceSyrup + ' 泵不可用')
    if (d.expiredSyrup) line('泵内过期（计入弃糖浆）', d.expiredSyrup + ' 泵')
    if (d.wasteSugar) line('弃糖浆', d.wasteSugar + ' 泵')
    if (d.cupWaste) {
      if (d.staffDiscarded) line('阿满收废杯', d.staffDiscarded + ' 杯（已计入回收）')
      const w = d.cupWaste
      line(
        '回收口 · 倒掉 ' + w.filled + ' 杯',
        '空杯 ' + w.empty + ' 只',
        'dash',
      )
      for (const [reason, group] of Object.entries(w.groups)) {
        line(reason, group.count + ' 杯')
        add('small', contents(group))
      }
      if (w.filled) add('p', '杯内余料已计入上方损耗，按倒掉当天统计。')
    }
    if (d.remade) line('退杯后补交', d.remade + ' 杯')
    if (d.trash)
      add(
        'p',
        '厨余 ' +
          d.trash.bags +
          ' 袋 · 瓜皮 ' +
          d.trash.peels +
          ' 份 · 茶渣 ' +
          d.trash.tea +
          ' 包' +
          (d.trash.lemons ? ' · 柠檬 ' + d.trash.lemons + ' 颗' : ''),
      )
    add(
      'aside',
      (d.won ? '赌约达成' : '梁叔看铺') +
        ' · ' +
        d.goal +
        '\n「' +
        d.quote +
        '」',
    )
    add(
      'footer',
      '滚轮翻阅　↑ 连麦　T 七日账' +
        (s.history.length > 1 ? '　← → 翻单' : '') +
        '\n' +
        (closed
          ? '按 Enter 打卡下班，次日 07:00 到店'
          : '0 今日试算 · 松开 B 返回'),
    )
  }
}
export function wager(s) {
  if (s.calls.plaque) return '梁叔赠匾 · 街坊作证\n' + hostHint(s) + '\n按住 B 再按 ↑ 翻连麦记录'
  if (s.phase === 'closed' && s.wins === bets.length)
    return '次日回访 · ' + streetGoal
  const v = streetResult(s, rent)
  if (v) {
    const prior = v.prior
    return (
      '梁叔回访 · ' +
      (prior ? '已过一天' : '赢了挂匾') +
      '\n' +
      streetGoal +
      '\n今日 ' +
      v.cups +
      ' 杯 ' +
      v.kinds +
      ' 款 · 预扣租和烧水费后余 ' +
      money(v.left) +
      ' · ' +
      (v.failed ? v.failed+'，明天重来' : v.reason || '收好尾就行')
    )
  }
  const b = bets[s.wins]
  const failed = !s.ledger.legacy && s.phase !== 'closed' && b?.failed?.(s).join('，')
  return b
    ? '梁叔赌约 · ¥' + yuan(b.bonus) + '\n' + b.goal + (b.detail ? '\n' + b.detail : '') + (failed ? '\n' + failed + '，这局明天再赌' : '')
    : '梁叔：这家店，你开明白了。\n按住 B 再按 ↑ 翻连麦记录'
}

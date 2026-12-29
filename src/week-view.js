import { showPearlLoss } from './pearl-loss.js'
import { showFruitLoss } from './fruit-loss.js'
import { showIngredients } from './ingredient-value.js'
import { showPackaging } from './packaging.js'
import { showTeaLoss } from './tea-loss.js'
import { showMilkFlow, showMilkLoss } from './milk-loss.js'
import { showMachineLog } from './machine-log.js'
import { milkLines } from './milk-lots.js'
import { laborLines } from './labor.js'
import { stockComparison, week } from './week.js'
import { money } from './cash.js'
const signed = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + money(Math.abs(n))
export function weekView(history, index, add, line, closed) {
  const { current: d, previous, changes } = week(history, index)
  const days = d.days
  const range = days.at(-1).day + ' — ' + days[0].day
  add('small', '一 口 瓜 田　/　七日对账　　 第 ' + range + ' 天')
  line('经营净现金', signed(d.net), 'total')
  line('交付 ' + d.cups + ' 杯 · 售茶', money(d.flows.售茶 ?? 0))
  line('经营支出净额', money((d.flows.售茶 ?? 0) - d.net))
  add('small', '采购当日扣款 · 不含设备和赌约奖金')
  showPackaging(days, d.net, add, line)
  showIngredients(days, d.net, add, line)
  laborLines(days, add, line, previous?.days)
  const sumHits = (key) =>
    days.reduce((total, day) => total + (day[key] ?? 0), 0)
  const manual = sumHits('handHits'),
    automatic = sumHits('machineHits')
  if (manual || automatic)
    line('捣果 · 手捣 / 五杯锤', manual + ' / ' + automatic + ' 下')
  showMachineLog(days, add, line, true)
  const peak = Math.max(1, ...history.map((r) => Math.abs(r.net)))
  add('small', '\n每日净额 · 满格 ' + money(peak) + '（留存日结）')
  const chart = add('div', '', 'cashChart')
  for (const r of [...days].reverse()) {
    const row = document.createElement('div')
    row.className = r.net < 0 ? 'loss' : ''
    for (const text of [
      '第' + r.day + '天',
      r.opened == null ? '未开' : r.cups + '杯',
      '',
      signed(r.net),
    ]) {
      const cell = document.createElement('span')
      cell.textContent = text
      if (!text) {
        const bar = document.createElement('i')
        bar.style.width = (Math.abs(r.net) / peak) * 100 + '%'
        if (r.net) {
          bar.style.minWidth = '2px'
          cell.append(bar)
        }
      }
      row.append(cell)
    }
    chart.append(row)
  }
  if (previous) {
    line('比前七天', signed(d.net - previous.net), 'dash')
    const comparison = stockComparison(d, previous)
    if (comparison?.effects.length) {
      line('两周存货增减差', signed(comparison.change))
      for (const { name, cents } of comparison.effects)
        line('其中 · ' + name, signed(cents))
      line('按耗用算 · 比前七天', signed(comparison.adjusted), 'total')
      add('small', '净现金差加上存货增减差。正数表示比上周多留货或少动用旧货。领用和报废都算耗用。')
      add('small', '以下按实际收付款比较')
    }
    for (const { name, delta } of changes) {
      line(
        name +
          (name === '售茶' || name === '纸板回收'
            ? delta > 0
              ? '多收'
              : '少收'
            : delta > 0
              ? '少花'
              : '多花'),
        signed(delta),
        delta > 0 ? 'plus' : '',
      )
    }
  } else
    add(
      'small',
      history.slice(index, index + 14).some((r) => r.legacy)
        ? '旧档有未分项收支，暂不比较'
        : '仅汇总现有日结，连续满 14 天可对照前七天',
    )
  line('弃茶', Math.round(d.wasteTea) + ' ml', 'dash')
  showTeaLoss(d, line)
  line(
    '洒茶 / 弃奶',
    Math.round(d.spilled) + ' / ' + Math.round(d.wasteMilk) + ' ml',
  )
  showMilkFlow(d, line)
  showMilkLoss(d, add, line)
  for (const [label, value] of milkLines(d.milkLots))
    line('鲜奶' + label, value)
  if (!d.milkLots) add('small', '有旧账缺鲜奶明细，本段不合计开盒和撤货。')
  line('弃瓜 / 弃冰', d.wasteFruit + ' / ' + d.wasteIce + ' 份')
  showFruitLoss(d, add, line)
  showPearlLoss(d, add, line)
  if (d.returnWaste) line('其中退冰槽弃冰', d.returnWaste + ' 份')
  if (d.bankIce) line('扩容仓制冰', d.bankIce + ' 份 · 含夜补')
  if (d.wastePearls || d.wasteSugar)
    line('弃珍珠 / 弃糖', d.wastePearls + ' 勺 / ' + d.wasteSugar + ' 泵')
  line('退杯 / 超时取消', d.errors + ' 单 / ' + d.missed + ' 杯')
  if (previous) {
    const diff = Math.round(d.wasteTea - previous.wasteTea)
    line(
      '比前七天弃茶',
      diff === 0 ? '持平' : (diff > 0 ? '多 ' : '少 ') + Math.abs(diff) + ' ml',
    )
  }
  line(
    '设备支出 / 赌约奖金',
    money(-(d.flows.设备 ?? 0)) + ' / ' + money(d.flows.赌约奖金 ?? 0),
    'dash',
  )
  add(
    'footer',
    '← → 移一天　T 看第 ' +
      days[0].day +
      ' 天日结\n↓ 最新日结　' +
      (closed ? 'Enter 下班' : '松开 B 返回'),
  )
}

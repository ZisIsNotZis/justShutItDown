import { showMachineLog } from './machine-log.js'
import { money } from './cash.js'
import { clock } from './day.js'

export function showPurchases(d, add, line) {
  if (d.handHits || d.machineHits)
    line(
      '捣果 · 手捣 / 五杯锤',
      (d.handHits ?? 0) + ' / ' + (d.machineHits ?? 0) + ' 下',
    )
  if (d.pumpFills) line('联动泵补足茶量', d.pumpFills + ' 次')
  if (d.staffLiners)
    line(
      '阿满 · 装隔层冰袋 ' + d.staffLiners + ' 只',
      '后场取冰 ' + d.staffLiners * 2 + ' 份',
    )
  showMachineLog([d], add, line)
  if (!d.flows.设备) return
  add('p', '设备明细 · 下列金额已计入设备支出', 'dash')
  let unknown = -d.flows.设备
  for (const item of d.purchases ?? []) {
    const { name, cents, at, cups, cash, pending } = item
    unknown -= cents
    line(clock(at) + ' · ' + name, money(cents))
    const short = pending - cash
    add(
      'small',
      '已交 ' +
        cups +
        ' 杯 · 买完剩 ' +
        money(cash) +
        (short > 0 ? ' · 只退未交款差 ' + money(short) : ''),
    )
  }
  if (unknown > 0) line('旧账未分项', money(unknown))
}

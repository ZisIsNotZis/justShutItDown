const names = {
  clumped: '锅里结团',
  stopped: '中途清锅',
  pot: '清锅弃成品',
  expired: '锅里到期',
  tray: '洗盒弃成品',
  staleTray: '盒里到期',
  spoon: '勺里送洗',
  staleSpoon: '勺里到期',
  missed: '落珠没接住',
  cup: '随杯倒掉的珍珠',
  blender: '清缸弃珠',
  closing: '收班余珠',
}
export function losePearls(ledger, reason, n) {
  if (!n) return
  ledger.wastePearls = (ledger.wastePearls || 0) + n
  const loss = (ledger.pearlLoss ??= {})
  loss[reason] = (loss[reason] || 0) + n
}
export function discardPot(s) {
  const p = s.kitchen.pot
  const reason = ['expired', 'clumped'].includes(p.stage)
    ? p.stage
    : p.stage === 'ready'
      ? 'pot'
      : 'stopped'
  losePearls(s.ledger, reason, p.left)
}
export function showPearlLoss(d, add, line) {
  const days = d.days ?? [d]
  const sum = (key) =>
    days.reduce((n, day) => n + (day.pearlLoss?.[key] || 0), 0)
  const flows = days.filter((day) => day.pearlFlow)
  if (flows.some((day) => day.pearlFlow.loaded || day.pearlFlow.sent)) {
    const count = (key) =>
      flows.reduce((n, day) => n + (day.pearlFlow[key] || 0), 0)
    const partial =
      flows.length < days.length || flows.some((day) => day.pearlFlow.partial)
    line(
      (partial ? '有记录时段 · ' : '') + '珍珠下锅 / 交出',
      count('loaded') + ' 勺 / ' + count('sent') + ' 勺',
    )
  }
  let rest = d.wastePearls || 0
  if (!rest) return
  for (const [key, name] of Object.entries(names)) {
    const n = sum(key)
    if (!n) continue
    line(name, n + ' 勺')
    rest -= n
  }
  if (rest > 0) line('未分项弃珠', rest + ' 勺')
  if (sum('clumped'))
    add('small', '手煮下锅就按住搅三下。等焖完才回来，这锅只能整块端走。')
  if (sum('pot') || sum('tray') || sum('expired') || sum('staleTray'))
    add(
      'small',
      '尾单算勺数，双珠算两勺。只差一到三勺，空锅切半锅。移盒不延长保鲜期。',
    )
}

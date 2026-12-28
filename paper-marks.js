// Floor creases are fixed to the pavement. Shoe marks travel with the
// physical ticket. A sparse side table avoids sending the whole roll
// over the network whenever somebody takes a step.
export const trayPrice = 18
const key = (l) => l.id + '/' + l.n
export function stepped(s, l) {
  return !!(l?.scuffed || (l && s.shoeMarks?.[key(l)]))
}
export function tread(s, l) {
  if (!l || stepped(s, l)) return
  ;(s.shoeMarks ??= {})[key(l)] = 1
  s.ledger.steppedLabels = (s.ledger.steppedLabels || 0) + 1
}
export function liftMark(s, l) {
  if (!s.shoeMarks?.[key(l)]) return
  l.scuffed = true
  delete s.shoeMarks[key(l)]
}
export function markedCount(s) {
  if (!s.ledger.steppedLabels && !s.shoeMarks) return 0
  let count = 0
  for (const l of s.printer.roll) if (stepped(s, l)) count++
  return count
}
export function paperTrayHint(s, id) {
  const n = markedCount(s)
  if (id === '补鞋印签') return '卷上 ' + n + ' 张有鞋印 · 空手补印，干净签照用'
  return s.foldTray
    ? '折签盒 · 停印后空出双手，对准签机按 F 整叠推走'
    : '空手装折签盒 ¥' + trayPrice + ' · 长单不落地'
}

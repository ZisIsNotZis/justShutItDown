import { brewSize } from './tea-portions.js'
import { prepDemand } from './prep-screen.js'
import { teaLitres } from './tea-stock.js'
import { allHands } from './hands.js'

// A single, explicitly requested opening batch. Never empty a tank,
// enable purchases or use projected walk-in traffic.
export function openingLitres(s) {
  if (
    s.phase !== 'prep' ||
    !s.prepPage ||
    s.tea ||
    s.brew ||
    s.steepedAt != null ||
    s.loader?.packet ||
    s.reserve?.tea ||
    s.reserve?.brew ||
    s.reserve?.steepedAt != null ||
    s.reserve?.flow ||
    s.open ||
    s.jug?.running
  )
    return 0
  return Math.min(3, brewSize(s, prepDemand(s).tea))
}
function refillMode(s) {
  return s.phase === 'service' || !!s.prepper?.firstLitres
}
export function openingTeaHint(s) {
  const w = s.prepper
  if (!w) return '先请小禾'
  if (w.liftOpening && !w.active) return '小禾休息中，首桶记得自己提篮'
  if (refillMode(s)) {
    if (s.loader)
      return w.teaDuty ? '管茶已用预投仓' : '左键派管茶，小禾用预投仓'
    if (!w.teaDuty) return '左键派管茶后可派续泡'
    return (
      'Shift 左键' +
      (w.handBrew ? '停派' : '派') +
      '空桶续泡 · 已投 ' +
      (w.refillLitres ?? 0) +
      ' 升'
    )
  }
  if (!s.prepPage) return '装备料屏后可按预订派首桶'
  if (s.phase !== 'prep') return '开门前派首桶'
  const n = openingLitres(s)
  if (!n) return '首桶需空桶、关阀和已接预订'
  if (w.startTea) return '小禾备首桶 ' + n + ' 升 · Shift 左键撤回'
  return 'Shift 左键派首桶 ' + n + ' 升'
}
export function requestTea(s, h) {
  const w = s.prepper
  if (s.hands[h]) return '空手点分工牌'
  if (refillMode(s)) {
    if (!w?.teaDuty || s.loader) return openingTeaHint(s)
    w.handBrew = !w.handBrew
    return w.handBrew
      ? '小禾：等主桶用空，我按单续泡。'
      : '小禾：已经投下的我提篮，下一桶归你。'
  }
  if (w?.startTea) {
    delete w.startTea
    return '小禾：先不泡，干茶我退回去。'
  }
  if (!w || w.firstLitres || !openingLitres(s)) return openingTeaHint(s)
  if (!w.active) return '先让小禾复工'
  w.startTea = true
  return openingTeaHint(s)
}
export function openingBlock(s, w, n = openingLitres(s)) {
  if (!s.boiler.on) return '首桶等开烧水机！'
  if (s.boiler.litres < n)
    return s.boiler.hold ? '首桶等恢复补水！' : '首桶等热水 ' + n + ' 升'
  if (s.leaves.spent) return '首桶等取茶渣！'
  if (s.leaves.rinse) return '首桶等滤篮冲净'
  if (allHands(s).some((c) => c?.tool === '茶包'))
    return '你手里的茶包先放回架上！'
  const held = w.hands[0]
  if (teaLitres(s.leaves) + (held?.tool === '茶包' ? held.litres : 0) < n)
    return w.teaSupply
      ? s.leaves.eta > 0
        ? '首桶等茶盒 ' + Math.ceil(s.leaves.eta) + ' 秒'
        : '我去补首桶的茶包！'
      : '首桶等补茶包！'
}
export function openingJob(s, w) {
  if (!w.active || w.dirty.some(Boolean) || w.hands[1]) return
  const c = w.hands[0]
  if (w.liftOpening && !c) return [s.brew ? '等首桶' : '首桶提篮', '泡茶', 0]
  if (!w.startTea || (c && c.tool !== '茶包')) return
  const n = openingLitres(s)
  if (!n || openingBlock(s, w, n) || c?.litres > n)
    return c ? ['退干茶', '茶包', 0] : undefined
  if (!c) return ['取干茶', n === 3 ? '茶包' : '小茶包', 0]
  if (c.litres < n) return ['添小袋', '小茶包', 0]
  return ['泡首桶', '泡茶', 0]
}

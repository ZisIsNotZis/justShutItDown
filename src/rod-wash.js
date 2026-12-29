import { rodDuration } from './wash-station.js'
import { allHands } from './hands.js'
import { buyEquipment } from './day.js'

export const dockPrice = 24
export function dockAction(s, id, h) {
  const a = s.clean,
    item = s.hands[h]
  if (id === '装洗棒座' && s.rodWasher) return '洗棒座已安装'
  if (a.cycle) return '捣棒还在清洗'
  if (a.hands[h]) return '先去清洗站洗手'
  if (id === '装洗棒座') {
    if (item) return '空手安装洗棒座'
    if (s.money < dockPrice) return '洗棒座需要 ¥' + dockPrice
    buyEquipment(s, '原位洗棒座', 100 * dockPrice)
    s.rodWasher = true
    return '洗棒座接好了 · 按洗棒，右侧还能洗壶'
  }
  if (!s.rodWasher) return '先安装洗棒座'
  if (id === '开启自洗棒' || id === '关闭自洗棒') {
    if (item) return '空手调洗棒座'
    if (a.rod) return '洗净后再调自洗'
    s.autoRod = id === '开启自洗棒'
    return s.autoRod
      ? '自洗已开 · 临期前 15 秒，停锤 3 秒且在架就洗'
      : '自洗已关 · 按洗棒送洗'
  }
  if (item && item.tool !== '捣棒') return '空手或持棒按洗棒'
  if (!item && allHands(s).some((c) => c?.tool === '捣棒'))
    return '捣棒没在架上 · 用持棒的手按洗棒'
  if (!a.rod) return '捣棒已经干净了'
  s.hands[h] = null
  a.localRod = true
  a.cycle = rodDuration
  return '原位洗棒中 · 右侧还能洗壶'
}
export function localHand(s) {
  if (
    !s.rodWasher ||
    !s.clean.rod ||
    s.clean.cycle ||
    s.partner?.hands.some((c) => c?.tool === '捣棒')
  )
    return -1
  const rod = s.hands.findIndex((c) => c?.tool === '捣棒')
  if (rod >= 0) return s.clean.hands[rod] ? -1 : rod
  return s.hands.findIndex((c, h) => !c && !s.clean.hands[h])
}

import { post } from './day.js'

export const rackLimit = 32
export const bundleSize = 10
const price = 20
export function rackFull(s) {
  return s.supply.flats >= rackLimit
}
export const equipmentPaper = new Map([
  ['烧水机纸板', '烧水机'],
  ['珍珠锅纸板', '珍珠锅'],
])
export function cardboard(s, id, h) {
  const b = s.supply,
    c = s.hands[h]
  if (c?.tool === '纸板捆') {
    if (id === '收货') {
      const value = c.count * price
      post(s, '纸板回收', value)
      s.hands[h] = null
      return (
        '后门回收 ' +
        c.count +
        ' 张 · ¥' +
        (value / 100).toFixed(2) +
        ' · 记得洗手'
      )
    }
    if (id !== '旧纸板') return '这捆纸板送后门收货台，或塞回左墙架'
    if ((b.flats ?? 0) + c.count > rackLimit) return '架子放不下，送后门回收'
    b.flats = (b.flats ?? 0) + c.count
    s.hands[h] = null
    return '放回纸板架'
  }
  if (c) return '空一只手拿纸板'
  const machine = equipmentPaper.get(id)
  if (machine) {
    if (s.cartons?.[machine] !== 0) return '这里没有拆下的纸板'
    delete s.cartons[machine]
    s.hands[h] = { tool: '纸板捆', count: 1 }
    s.clean.hands[h] = true
    return '一张纸板 · 送后门回收或放左墙架，记得洗手'
  }
  if (!b.flats) return '纸板架空着'
  const count = Math.min(bundleSize, b.flats)
  b.flats -= count
  s.hands[h] = { tool: '纸板捆', count }
  s.clean.hands[h] = true
  return count + ' 张 · 点后门收货台回收，记得洗手'
}

export function paperHint(s, id) {
  if (equipmentPaper.has(id)) return '拆下的纸板 · 空手取，送后门或放左墙架'
  if (id === '旧纸板')
    return `左墙纸板 ${s.supply.flats ?? 0} / ${rackLimit} · 单手最多 ${bundleSize} 张，后门回收`
  if (id === '收货' && s.hands.some((c) => c?.tool === '纸板捆'))
    return `用拿纸板的手点回收 · 每张 ¥${(price / 100).toFixed(2)}`
}

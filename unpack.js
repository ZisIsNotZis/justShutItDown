// Only new deliveries have sleeves. A saved shop without this field is installed.
export function packed(s, id) {
  return (id === '烧水机' || id === '珍珠锅') && s.cartons?.[id]
}
export function unpackHint(s, id) {
  const stage = packed(s, id)
  if (!stage) return null
  return id + (stage === 2 ? ' · 空手撕封条' : ' · 腾出双手，抬起外箱压平')
}
export function unpack(s, id, h) {
  if (s.hands[h]) return '换空手拆箱'
  if (s.cartons[id] === 2) {
    s.cartons[id] = 1
    return '封条撕开了 · 双手腾空，再点一次抬箱'
  }
  if (s.hands[1 - h]) return '外箱得两只手抬，先放下另一手的东西'
  s.cartons[id] = 0
  return id + '已拆箱 · ' + (id === '烧水机' ? '点红牌烧水' : '点锅开煮')
}

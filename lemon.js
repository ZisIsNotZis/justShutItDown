// Shop recipe. Seven chilled slices per sealed portion. Count one short
// series of mallet blows as a stroke. A glancing strike releases peel oils.
export const citrusMl = 55
export function lemonHint(c) {
  if (!c?.lemon) return '暴锤牌上方取七片柠檬'
  if (!c.ice) return '先加一份冰，冰块帮忙捣出汁'
  if ((c.juice || 0) < 2) return '暴锤取汁 ' + (c.juice || 0) + '/2'
  if ((c.zest || 0) < 2) return '沿壁捶皮 ' + (c.zest || 0) + '/2'
  return ''
}
// hits counts every physical strike for animation and sound. Only the
// strikes that didn't work on the lemon reduce the four melon chunks.
export function melonHits(c) {
  return Math.max(0, (c.hits || 0) - (c.juice || 0) - (c.zest || 0))
}
// The centre reaches chilled lemon first, then the melon underneath.
// An edge stroke only works the peel.
export function citrusStrike(c, edge) {
  return c?.lemon && (edge || !c.fruit || (c.ice && (c.juice || 0) < 2))
}
export function strikesLeft(c, edge = false) {
  if (!c || c.lid) return 0
  const lemon =
    c.lemon && c.ice ? Math.max(0, 2 - (c[edge ? 'zest' : 'juice'] || 0)) : 0
  return lemon + (!edge && c.fruit ? Math.max(0, 4 - melonHits(c)) : 0)
}
export function strikeTone(c) {
  return c.impact?.citrus ? (c.juice || 0) + (c.zest || 0) : melonHits(c)
}
export function strikeMore(c, id) {
  return strikesLeft(c, id === '捶皮') > 0
}

// The raised strainer docks in its own wash sleeve, isolated from the
// drink outlet. Durations are compressed game time for this fictional unit.
export const basketSeconds = 2
export function basketStage(leaves) {
  if (!leaves) return ''
  if (leaves.spent) return '取渣'
  const left = leaves.rinse
  if (left > 1) return '冲洗'
  if (left > 0.35) return '消毒'
  if (left > 0) return '排水'
  return ''
}

export function basketHint(leaves, flow) {
  const stage = basketStage(leaves)
  if (stage === '取渣')
    return (flow ? '下放不停 · ' : '') + '空手取湿茶包，滤篮自动洗消'
  return stage ? '滤篮' + stage + '中 · 洗水单独排走' : '滤篮已净'
}

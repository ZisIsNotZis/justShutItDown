// Object identity survives recipe changes. Peers receive only opaque numbers.
export function gripTracker() {
  const ids = new WeakMap()
  let next = 0
  return (item) => {
    if (!item) return 0
    if (!ids.has(item)) ids.set(item, ++next)
    return ids.get(item)
  }
}

export function heldIdentity(s, h) {
  return s.gripIds ? s.gripIds[h] : s.hands[h]
}

export function changedGrip(data, hands, identify) {
  return (
    (data.sourceGrip != null && data.sourceGrip !== identify(hands[data.h])) ||
    (data.receiverGrip != null &&
      data.receiverGrip !== identify(hands[1 - data.h]))
  )
}

// Only bind actions which depend on both current grips. A pour may have
// accumulated before a snapshot, so keep the identities captured at contact.
const paired = new Set([
  '手中加瓜',
  '手中加冰',
  '手中落珠',
  '桶内装冰',
  '手中贴签',
  '手中捣果',
  '手中捶皮',
  '双杯回收',
  '双手洗净',
  '分茶手中',
  '细倒手中',
])
const single = new Set(['摇匀', '递接', '捣棒沿壁', '捣棒中心'])

export function bindGesture(s, data) {
  const pair =
    paired.has(data.id) ||
    (typeof data.id === 'string' && data.id.startsWith('手中揭签'))
  if (!pair && !single.has(data.id)) return
  data.gripSession = s.gripSession
  data.sourceGrip ??= s.gripIds?.[data.h]
  if (pair) data.receiverGrip ??= s.gripIds?.[1 - data.h]
  if (data.id === '递接') data.seenOffer = s.offer?.seq ?? null
}

// Pose updates can overtake a buffered action. Compare only ordered hand
// gestures, never the latest movement, and consume rejected attempts too.
export function gestureGate(session) {
  const last = [0, 0]
  return (data) => {
    if (data.gripSession == null) return true
    // One shared offer per pair. Independent shakes can arrive out of order.
    const both = data.receiverGrip != null || data.id === '递接'
    const h = data.h
    if (
      data.gripSession !== session ||
      !Number.isSafeInteger(data.poseSequence) ||
      (h !== 0 && h !== 1) ||
      data.poseSequence <= last[h] ||
      (both && data.poseSequence <= last[1 - h])
    )
      return false
    last[h] = data.poseSequence
    if (both) last[1 - h] = data.poseSequence
    return true
  }
}

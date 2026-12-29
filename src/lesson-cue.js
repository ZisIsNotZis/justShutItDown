import { stationLesson } from './lessons.js'
import { shiftWarning } from './shift-warning.js'
import { tapWarning } from './valve-risk.js'
import { stirWarning } from './pot-alert.js'

// Only use the instruction visible at the moment of leaving the counter.
// A running machine takes priority even with H off.
export function lessonCue(s, advice, aim) {
  const risk = shiftWarning(s)
  if (risk) {
    const station = tapWarning(s)
      ? '茶阀'
      : stirWarning(s)
        ? '珍珠锅'
        : risk.includes('提篮')
          ? '泡茶'
          : '分茶壶'
    return { station, text: risk }
  }
  const [id, text = ''] = advice ?? []
  if (/分走余茶|接多出来的茶|细倒.*手里/.test(text))
    return { station: '分走余茶', text }
  if (/已混料，茶超过/.test(text)) return { station: '混料超量', text }
  const holds = (tool) => s.hands.some((c) => c?.tool === tool)
  if (holds('定量奶壶') && holds('冰斗')) return { station: '奶冰双扫', text }
  let station = id ?? (text ? undefined : aim)
  if (id === '摇匀') station = '鲜奶'
  if (id === '大口阀') station = '分茶壶'
  if (station === 1) station = '茶阀'
  if (typeof station === 'number') {
    station = ['捣棒', '端珠盒', '定量奶壶', '冰斗'].find(holds) ?? '杯垫'
  }
  if (!stationLesson(station)) {
    if (/提篮|泡茶|茶包|浸泡/.test(text) && !/珍珠/.test(text)) station = '泡茶'
    else if (/珍珠|焖好|拌糖/.test(text)) station = '珍珠锅'
    else if (/茶阀|红阀|阀下/.test(text)) station = '茶阀'
    else if (/摇匀/.test(text)) station = '鲜奶'
    else if (/贴签|取杯|等纸签/.test(text)) station = '标签机'
  }
  return { station, text }
}

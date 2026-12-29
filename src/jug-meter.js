import { fixedCount } from './layout.js'
import { scanLabel } from './valve-sensor.js'
import { buyEquipment } from './day.js'
import { cupExpired } from './freshness.js'

export const nozzlePrice = 42
export const settings = [300, 220, 180, 150, 330, 380, 0]
export function dialHint(s) {
  const j = s.jug
  if (!j) return '先装大口阀和分茶壶'
  if (!j.dock) return '放回分茶壶再调档'
  if (j.running) return '先关大口阀'
  if (s.press?.linked) return '联动泵占用壶座'
  if (j.scales) return '读签秤接管 · 先点下方关闭读签秤再调档'
  if (j.setting == null)
    return '定量壶嘴 ¥' + nozzlePrice + ' · 倒够一份自停，不看杯中余量'
  return (
    (j.setting ? j.setting + ' ml 一份' : '自由倒') +
    ' · 左键下一档，右键上一档 · 调档会重置本份'
  )
}
export function setNozzle(s, h) {
  if (s.hands[h] || s.clean.hands[h]) return '洗净空手再调档'
  const j = s.jug
  if (!j?.dock || j.scales || j.running || s.press?.linked) return dialHint(s)
  if (j.setting == null) {
    if (s.money < nozzlePrice)
      return '定量壶嘴还差 ¥' + (nozzlePrice - s.money).toFixed(2)
    buyEquipment(s, '定量壶嘴', nozzlePrice * 100)
    j.setting = settings[0]
  } else {
    const i = settings.indexOf(j.setting)
    j.setting = settings[(i + (h ? -1 : 1) + settings.length) % settings.length]
  }
  resetNozzle(j, j.dock)
  return dialHint(s)
}
export function resetNozzle(j, item) {
  if (j.setting && !j.scales) item.doseLeft = j.setting
  else delete item.doseLeft
}
export function rearm(s, h) {
  const item = s.hands[h]
  if (s.clean.hands[h]) return '先洗手'
  if (cupExpired(s, item)) return '过期壶送洗'
  if (item.doseLeft > 0)
    return (
      '这一份还剩 ' +
      Math.ceil(item.doseLeft - 1e-8) +
      ' ml · 放回壶座可调档重置'
    )
  if (!item.tea) return '壶空了 · 放回壶座补茶'
  resetNozzle(s.jug, item)
  return '壶嘴复位 · 再倒 ' + item.doseLeft + ' ml'
}
export function nozzleHint(s, item, h) {
  const key = h ? 'E' : 'Q'
  const base = '壶余 ' + Math.round(item.tea) + ' ml · '
  if (s.jug.scales)
    return base + (item.tea ? key + ' 按住扫蓝灯，绿灯换杯' : '放回壶座补茶')
  if (item.doseLeft == null) return base + key + ' 倾倒'
  if (!item.tea)
    return (
      base + '放回壶座续茶 · 本份余 ' + Math.ceil(item.doseLeft - 1e-8) + ' ml'
    )
  if (!item.doseLeft)
    return base + '到量 · 对准下一杯' + (h ? '右键' : '左键') + '复位'
  return (
    base +
    key +
    ' 本份余 ' +
    Math.ceil(item.doseLeft - 1e-8) +
    '/' +
    s.jug.setting +
    ' ml' +
    (item.tea + 1e-8 < item.doseLeft ? ' · 壶里不够' : '')
  )
}

// The two five-cup rows read the label and weigh tea above a known base.
// Additional ingredients make the tare ambiguous. Keep manual mode available.
export const scalePrice = 68
export function scaleHint(s) {
  const j = s.jug
  if (j?.setting == null) return '先装定量壶嘴'
  if (!j.dock) return '先把壶放回壶座'
  if (j.running) return '先关大口阀'
  if (s.press?.linked) return '联动泵占用壶座'
  return j.scales
    ? '读签秤开启 · 点此切回手调档'
    : '两排读签秤 · 按住分茶键逐杯补齐，先加茶再加奶冰小料'
}
export function switchScales(s, h) {
  const j = s.jug
  if (s.hands[h] || s.clean.hands[h]) return '洗净空手再操作'
  if (j?.setting == null || !j.dock || j.running || s.press?.linked)
    return scaleHint(s)
  if (j.scales == null) {
    if (s.money < scalePrice)
      return '读签秤还差 ¥' + (scalePrice - s.money).toFixed(2)
    buyEquipment(s, '两排读签秤', scalePrice * 100)
  }
  j.scales = !j.scales
  if (!j.scales && s.press) {
    delete s.press.rowFault
    delete s.press.rowAuto
    delete s.press.rowFill
  }
  resetNozzle(j, j.dock)
  return j.scales
    ? '秤垫上线 · 蓝灯接茶，绿灯换杯，红灯查杯签和杯底'
    : '恢复手调档 · 本份已复位'
}
export function scaleError(s, i, at = s.time) {
  if (!Number.isInteger(i) || i < 3 || i >= fixedCount || i >= s.slots.length)
    return '读签秤只装在左右两排 · 放回壶座可关闭'
  const c = s.slots[i]
  if (c && (c.milk || c.ice || c.sugar || c.pearls))
    return '秤垫认不出混合杯底 · 先接茶，或关读签秤'
  return scanLabel(s, c, at)
}

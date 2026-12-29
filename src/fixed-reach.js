import boxes from './station-bounds.json' with { type: 'json' }
const aliases = {
  退半升: '茶包',
  半升档: '小茶包',
  整升档: '小茶包',
  派洗糖嘴: '洗糖嘴',
  派装糖嘴: '洗糖嘴',
  开早订奶: '奶架',
  店员订奶: '订奶',
  店员煮珠: '珍珠份量',
  店员干珠: '干珠架',
  店员收废杯: '倒掉',
  等客擦台: '店员清皮',
  店员保冷: '店员补冰',
  保冷冰: '四份冰',
  改装封膜: '压盖开关',
  另买卷膜: '压盖开关',
  双杯读糖: '读签头',
  接红尾茶: '接红茶',
  双杯红茶: '接红茶',
  按签装奶: '鲜奶',
  双杯奶糖: '鲜奶',
  单杯奶糖: '鲜奶',
  双杯量奶: '鲜奶',
  双口出冰: '制冰机',
  双杯回收: '倒掉',
  双手洗净: '洗手池',
  白糖瓶: '糖瓶架',
  双取白瓶: '糖瓶架',
  双瓶归架: '糖瓶架',
  双瓶换糖: '糖浆交接',
  单格制冰机: '制冰机',
  珍珠拌糖: '珍珠锅',
  只夹自切: '柠檬片',
  急拆柠檬: '柠檬片',
  偏心锤头: '五杯锤',
  装电切: '切柠檬',
  电切一颗: '切柠檬',
  电切满盘: '切柠檬',
  停电切: '切柠檬',
  续切柠檬: '切柠檬',
  空台接杯: '接杯区域',
  阀旁接杯: '接杯区域',
  店员接红茶: '接红茶',
  店员红壶: '泡红茶',
  开早首桶: '店员管茶',
  茶单范围: '店员管茶',
  店员冰袋: '店员装袋',
  临期先递: '店员装袋',
  店员珍珠: '店员奶糖',
  整排自启: '联动泵',
  店员分瓜: '店员补瓜',
  店员订瓜: '订瓜',
  店员收奶: '店员备瓜',
  代订留款: '请店员',
  店员补杯: '请备料员',
  珍珠提篮器: '珍珠搅拌器',
  快档接单: '待交限0',
  保口碑: '待交限0',
  预留机动: '待交限0',
  按时接单: '待交限0',
  订袋: '收袋',
  订杯: '收杯',
}
function target(id) {
  if (Object.hasOwn(aliases, id)) return aliases[id]
  if (/^团交限[0248]$/.test(id)) return '待交限' + id.at(-1)
  if (/^收备料款\d+$/.test(id)) return '收备料款'
  if (/^(改冰|改糖|加杯)\d+$/.test(id)) return '窗口'
  if (/^清废袋[0-4]$/.test(id)) return '倒掉'
  return id
}
export function beyondFixed({ x, z }, id, range) {
  if (typeof id !== 'string') return false
  const key = target(id)
  if (!Object.hasOwn(boxes, key)) return false
  const [a, b, c, d, e, f] = boxes[key]
  // Model coordinates are rounded to the nearest millimetre.
  return (
    Math.hypot(
      Math.max(a - x, 0, x - d),
      Math.max(b - 1.57, 0, 1.57 - e),
      Math.max(c - z, 0, z - f),
    ) >
    range + 0.002
  )
}

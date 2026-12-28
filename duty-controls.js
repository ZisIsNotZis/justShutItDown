import { assignments } from './roster.js'

// Observe only fields which change the meaning of this control. Hands,
// progress and path updates should never invalidate an unrelated instruction.
const shift = (w) => (!w ? '未上班' : w.active ? '在岗' : '休息中')
const mode = (w, key, label, extra, alternate) =>
  !w ? '未上班' : extra && w[extra] ? alternate : w[key] ? label : '未派工'
const front =
  (...args) =>
  (s) =>
    mode(s.staff, ...args)
const back =
  (...args) =>
  (s) =>
    mode(s.prepper, ...args)
function melonDuty(s) {
  return s.prepper?.melonOrders ? '小禾 · 代订瓜和收洗'
    : fruit('fruitPrep', '洗切', 'receive', '收瓜洗切')(s)
}
const fruit =
  (...args) =>
  (s) =>
    (s.prepper ? '小禾' : '阿满') + ' · ' + mode(s.prepper ?? s.staff, ...args)
const receive = back('milkDuty', '收奶', 'milkOrders', '订奶和收奶')
const milk = (s) => receive(s) + (s.prepper?.morningMilk ? ' · 开早已派' : '')
const clean = back('autoClean', '清运中')
export const dutyControls = {
  请店员: (s) => shift(s.staff),
  请备料员: (s) => shift(s.prepper),
  接杯区域: (s) =>
    s.staff
      ? assignments[s.staff.assignment ?? 0] +
        (s.blender?.stand ? (s.staff.collectStand ? '含杯架' : '不含杯架') : '')
      : '未上班',
  空台接杯: (s) => [shift(s.staff), !!s.staff?.benchDuty, s.moving, s.partner?.moving,
    ...Object.values(s.layout)].join('/'),
  阀旁接杯: front('nearTap', '接阀右垫'),
  店员装袋: front('bagging', '装袋', 'earlyBag', '预摆袋'),
  店员补冰: front('refill', '补冰', 'forecastIce', '提前备冰'),
  店员保冷: front('coolOnce', '正在备冰'),
  店员收废杯: front('clearCups', '回收废杯'),
  店员奶糖: front('dairy', '奶糖', 'openCartons', '开奶换糖'),
  店员珍珠: front('portionDuty', '补珍珠'),
  取餐复秤: (s) =>
    !s.bagScale
      ? '未安装'
      : !s.staff?.bagging
        ? '手动复秤'
        : mode(s.staff, 'fixIce', '阿满复秤'),
  店员分瓜: (s) => [shift(s.prepper), !!s.prepper?.fruitLeft, !!s.prepper?.fruitRight].join('/'),
  店员补瓜: fruit('fruitRunner', '送瓜'),
  店员订瓜: melonDuty,
  店员备瓜: melonDuty,
  店员补杯: back('cupDuty', '补杯', 'cupOrders', '代订杯'),
  店员收奶: milk,
  店员订奶: milk,
  店员管茶: back('teaDuty', '管茶'),
  茶包代订: back('teaSupply', '代订茶'),
  茶单范围: back('teaQueue', '全队算茶'),
  开早首桶: (s) =>
    s.phase === 'service' || s.prepper?.firstLitres
      ? '续泡 · ' + mode(s.prepper, 'handBrew', '按单续泡')
      : '开早 · ' + mode(s.prepper, 'startTea', '备首桶'),
  备桶提篮器: (s) =>
    !s.reserve?.autoLift
      ? '未安装'
      : '已安装 · ' + mode(s.prepper, 'teaReserve', '备桶投茶'),
  店员清皮: clean,
  等客擦台: back('idleWipe', '等客擦台'),
  纸板回收: back('recycle', '回收纸板'),
  店员煮珠: back('potDuty', '煮珠'),
  店员干珠: back('dryDuty', '代订干珠'),
  代订留款: (s) => (s.protectCases ? '先留款' : '不留款'),
}

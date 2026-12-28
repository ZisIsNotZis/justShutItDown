import { returnDirty, returnStage } from './ice-batches.js'
import { clearSplash, looseVolume, flightTime } from './loose-ice.js'
import { tipStage } from './sugar-tip.js'
import { blackStage } from './black-tea.js'
import { mainSocket, scoopDuration, rodDuration, rodDue } from './wash-station.js'
import { expiredBasket } from './citrus-stock.js'
import { trayUsed } from './citrus-prep.js'
import { oldest } from './melon-lots.js'
import { heldMeter } from './milk-meter.js'
import { jugTask } from './jug.js'
import { exposureLeft } from './milk-stock.js'
import { binTask } from './waste.js'
import { teaTask } from './tea-stock.js'
import { allHands } from './hands.js'
import { residueUntil } from './freshness.js'
// Contact state belongs to the affected hand, implement or work surface.
// All washing and drying durations here are compressed gameplay parameters.
export function hygiene() {
  return {
    hands: [false, false],
    board: 0,
    bench: 0,
    rod: false,
    cycle: 0,
    cloth: 0,
  }
}
export function tasks(s) {
  const a = s.clean,
    todo = []
  if (allHands(s).some((c) => c?.tool === '红茶包')) todo.push('红茶包归架')
  if (s.blackPot && blackStage(s) !== '空壶')
    todo.push(blackStage(s) === '洗壶中' ? '等红壶排水' : '清洗红壶')
  if (allHands(s).some((c) => c?.dose?.field === 'tea')) todo.push('等红茶出料')
  if (allHands(s).some((c) => c?.dose && c.dose.field !== 'tea'))
    todo.push('等奶糖出料')
  if (allHands(s).some((c) => c?.tool === '配方册')) todo.push('配方册挂回夹子')
  if (s.blender?.cup) todo.push('取下接杯架上的杯子')
  if (s.blender?.sanitizing) todo.push('等洗缸消毒排水结束')
  else if (s.blender?.mix || s.blender?.dirty) todo.push('冲洗搅拌机')
  else if (s.blender?.contact) todo.push('搅拌缸清洗消毒')
  if (s.staff?.dirty.some(Boolean)) todo.push('等阿满处理厨余、洗手')
  if (s.prepper?.hands[0]?.tool === '拖把') todo.push('等小禾拖完归桶、洗手')
  else if (s.prepper?.dirty[1]) todo.push('等小禾送纸板、洗手')
  else if (s.prepper?.dirty[0]) todo.push('等小禾洗手或处理厨余')
  else if (s.prepper?.hands.some((c) => c?.tool === '奶盒'))
    todo.push('等小禾放好鲜奶')
  else if (s.prepper?.hands[0]?.tool === '柠檬筐') todo.push('等小禾放好柠檬筐')
  else if (s.prepper?.hands[0]?.tool === '整包杯') todo.push('等小禾补好空杯')
  else if (s.prepper?.hands[0]?.tool === '干珠盒') todo.push('等小禾放好干珠盒')
  else if (s.prepper?.hands[0]?.tool === '茶盒') todo.push('等小禾放好茶盒')
  else if (s.prepper?.hands[0]?.tool === '湿茶包') todo.push('等小禾送茶渣')
  else if (s.prepper?.hands[0]?.tool === '红茶包') todo.push('等小禾放好红茶包')
  else if (s.prepper?.hands[0]?.tool === '茶包') todo.push('等小禾退回干茶包')
  else if (s.prepper?.hands[0]?.tool === '瓜勺') todo.push('等小禾送洗瓜勺')
  else if (s.prepper?.hands[0]?.tool === '抹布') todo.push('等小禾擦台还布')
  else if (s.prepper?.hands.some(Boolean)) todo.push('等小禾放好瓜和接瓜盒')
  const carryingTip = s.staff?.hands[0]?.tool === '糖嘴'
  if (carryingTip) todo.push(s.staff.hands[0].washed ? '等阿满放好净糖嘴' : '等阿满送洗糖嘴')
  else if (s.staff?.hands.some((c) => c?.tool === '整瓜'))
    todo.push('等阿满放下整瓜')
  else if (s.staff?.hands.some((c) => c?.catchTray))
    todo.push('等阿满归还接瓜盒')
  else if (s.staff?.hands.some((c) => c?.tool === '糖瓶'))
    todo.push('等阿满归还糖瓶')
  else if (s.staff?.hands.some((c) => c?.tool === '卷膜'))
    todo.push('等阿满把卷膜放回架上')
  else if (s.staff?.scrapTrip) todo.push('等阿满倒掉废杯、洗手')
  else if (s.staff?.rushBay) todo.push('等阿满交袋或腾取餐位退袋')
  else if (s.staff?.hands.some((c) => c?.tool === '袋摞'))
    todo.push('等阿满退回袋摞')
  else if (s.staff?.hands.some((c) => c?.tool === '冰桶'))
    todo.push('等阿满放下冰桶再洗')
  else if (
    s.staff?.hands.some(Boolean) &&
    (!s.book.queue.length ||
      s.staff.task === '右排腾一格！' ||
      s.staff.task === '退回废杯')
  )
    todo.push('右排腾位等店员退杯')
  if (s.shaker && Object.keys(s.shaker.jobs).length) todo.push('等摇茶机松夹')
  if (s.press?.stage === 'wash') todo.push('等锤头洗净排水')
  else if (s.press && s.press.stage !== 'idle') todo.push('等五杯锤回位')
  else if (s.press?.dirtyUntil) todo.push('洗锤头')
  if (allHands(s).some((c) => c?.tool === '干珠盒'))
    todo.push('干珠盒上架或退回')
  if (s.kitchen.pot.stage !== 'empty') todo.push('后档清锅')
  if (allHands(s).some((x) => x?.tool === '珍珠勺')) todo.push('珍珠勺送洗')
  if (allHands(s).some((c) => c?.tool === '端珠盒')) todo.push('端回珍珠盒')
  else if (s.kitchen.tray) todo.push('洗珍珠盒')
  if (s.boiler?.on) todo.push('关烧水机')
  if (heldMeter(s)) todo.push('奶壶归位')
  if (s.meter?.ready > s.time) todo.push('等奶壶洗净')
  const jug = jugTask(s)
  if (jug) todo.push(jug)
  if (s.open) todo.push('关茶阀')
  if (s.loader?.packet) todo.push('取回预投仓干茶包')
  if (s.washUntil > s.time) todo.push('等主桶洗消排净')
  if (s.brew) todo.push('等泡茶结束')
  if (s.steepedAt != null) todo.push('点茶桶提篮')
  if (s.reserve?.flow) todo.push('等备茶下放完')
  if (s.reserve?.brew) todo.push('等备桶泡好')
  if (s.reserve?.steepedAt != null) todo.push('备茶桶提篮')
  if (s.reserve?.leaves.spent) todo.push('备桶取渣')
  if (s.reserve?.leaves.rinse) todo.push('等备桶冲洗')
  const tea = teaTask(s)
  if (tea) todo.push(tea)
  if (allHands(s).some((c) => c?.tool === '纸板捆'))
    todo.push('纸板送后门或归架')
  if (allHands(s).some((c) => c?.tool === '瓜箱'))
    todo.push('瓜箱入筐或退回后门')
  if (allHands(s).some((c) => c?.tool === '整瓜'))
    todo.push('整瓜放回前筐或后架')
  if (
    s.supply.mini?.through < s.day ||
    Math.min(oldest(s, 'stock'), oldest(s, 'spare')) < s.day
  )
    todo.push('清掉过期整瓜')
  if (s.supply.eta === 0 && s.supply.dockThrough < s.day)
    todo.push('退过期瓜箱')
  if (trayUsed(s))
    todo.push(s.citrus.wash ? '等刀盘冲洗结束' : '柠檬架右上撤盘冲洗')
  if (expiredBasket(s)) todo.push('退掉过期柠檬筐')
  if (s.citrusStock?.place === 'sink') todo.push('取走洗瓜池里的柠檬筐')
  if (allHands(s).some((c) => c?.tool === '柠檬筐')) todo.push('放好柠檬筐')
  if (s.prep.sink)
    todo.push(s.prep.sink.remaining ? '等洗瓜结束' : '取走池里的整瓜')
  if (s.prep.board) todo.push('切完或弃掉板上的瓜')
  if (s.prep.rinds) todo.push('清果皮')
  if (allHands(s).some((x) => x?.tool === '冰桶')) todo.push('冰桶归位')
  if (allHands(s).some((c) => c?.tool === '糖瓶')) todo.push('糖瓶归架')
  if (allHands(s).some((c) => c?.tool === '整包杯')) todo.push('整包杯装架')
  if (allHands(s).some((c) => c?.tool === '五连杯')) todo.push('五连杯归架')
  if (a.tip === 'dirty') todo.push('拆洗糖嘴')
  if (a.tip === 'held' && !carryingTip) todo.push('糖嘴送洗或归位')
  if (a.tip === 'washing') todo.push('等糖嘴' + tipStage(s).slice(0, -1))
  if (a.tip === 'ready' && s.staff?.active && s.staff.tipJob === '回装')
    todo.push('等阿满装回糖嘴')
  const cartons = allHands(s).filter((c) => c?.tool === '奶盒')
  if (cartons.length)
    todo.push(
      cartons.some((c) => !exposureLeft(c)) ? '离柜超时，倒掉鲜奶' : '奶盒入柜',
    )
  if (allHands(s).some((c) => c?.tool === '冰斗')) todo.push('冰斗挂回')
  if (s.ice?.returnWash) todo.push('等退冰槽' + returnStage(s.ice))
  else if (s.ice && returnDirty(s.ice)) todo.push('后场洗退冰槽')
  if (s.ice?.wash) todo.push('等冰盒冲洗结束')
  else if (s.ice?.used || s.ice?.doserUsed) todo.push('加冰台撤冰清洗')
  else if (s.maker?.on) todo.push('关闭台上制冰机')
  const trash = binTask(s)
  if (trash) todo.push(trash)
  if (a.board) todo.push('擦砧板')
  if (a.bench) todo.push('擦捣瓜台')
  if (Object.keys(a.pearls ?? {}).length) todo.push('擦掉杯垫上的珍珠')
  if (Object.values(a.splashes ?? {}).some(r => r.ice?.length)) todo.push('擦掉散冰和融水')
  if (Object.values(a.splashes ?? {}).some(r => r.ml)) todo.push('擦掉捣瓜溅液')
  if (a.jugSpill) todo.push('擦壶座')
  if (s.spill) todo.push('擦阀下')
  if (a.floorTea) todo.push('拖阀前地面')
  if (allHands(s).some((c) => c?.tool === '拖把')) todo.push('拖把归桶')
  if (a.sensorSmear) todo.push('擦感应镜头')
  if (a.scoopWash) todo.push('等瓜勺冲洗结束')
  else if (a.scoop && s.prepper?.hands[0]?.tool !== '瓜勺') todo.push('瓜勺送洗')
  if (a.cycle) todo.push('等洗棒结束')
  else if (a.rod) todo.push('捣棒送洗')
  if (allHands(s).some((x) => x?.tool === '捣棒') && !a.rod)
    todo.push('捣棒归架')
  if (allHands(s).some((x) => x?.tool === '卷膜')) todo.push('卷膜归架')
  if (allHands(s).some((x) => x?.tool === '杯盖')) todo.push('剩盖退回封杯台')
  if (allHands(s).some((x) => x?.catchTray)) todo.push('接瓜盒归位')
  if (allHands(s).some((x) => x?.tool === '瓜盆' && !x.catchTray))
    todo.push('瓜盆归架')
  if (allHands(s).some((x) => x?.tool === '抹布')) todo.push('抹布归架')
  if (allHands(s).some((x) => x?.tool === '袋摞')) todo.push('退回整摞袋')
  if (allHands(s).some((x) => x?.tool === '打包袋')) todo.push('清空并退袋')
  if (Object.values(s.bays).some(Boolean)) todo.push('清空取餐台')
  if (a.hands.some(Boolean) || s.partner?.dirty.some(Boolean)) todo.push('洗手')
  return todo
}
export function advanceWash(s, dt) {
  if (s.citrus?.wash && (s.citrus.wash -= dt) <= 1e-8) delete s.citrus
  const a = s.clean
  if (a.scoopWash && (a.scoopWash -= dt) <= 1e-8) {
    delete a.scoopWash
    delete a.scoopUntil
    delete a.scoop
  }
  // A long step may cross both the arming time and the end of the wash.
  // Only charge time spent on the dock after the last effective strike.
  let washTime = dt
  if (
    s.rodWasher &&
    s.autoRod &&
    a.rod &&
    !a.cycle &&
    !allHands(s).some((c) => c?.tool === '捣棒')
  ) {
    const due = rodDue(a)
    if (s.time + 1e-8 >= due) {
      a.localRod = true
      a.cycle = rodDuration
      washTime = Math.min(dt, Math.max(0, s.time - due))
    }
  }
  if (a.cycle > 0) {
    a.cycle = a.cycle <= washTime + 1e-8 ? 0 : a.cycle - washTime
    if (!a.cycle) {
      delete a.localRod
      delete a.rodStrike
      a.rod = false
      a.rodUntil = null
    }
  }
}
export function soilRod(s, cup, bench = true) {
  const a = s.clean
  a.rodUntil = residueUntil(a.rod ? a.rodUntil : null, s.time, cup)
  a.rodStrike = s.time
  a.rod = true
  if (bench) a.bench = Math.min(6, a.bench + 1)
}
function recordRinse(s) {
  s.clean.rinse = { day: s.day, at: s.time }
  s.ledger.handRinses = (s.ledger.handRinses ?? 0) + 1
}
export function washBoth(s) {
  if (s.hands.some(Boolean)) return '两手都腾空再一起洗，空着的手可以单洗'
  if (!s.clean.hands.some(Boolean)) return '双手已经洗净'
  s.clean.hands.fill(false)
  recordRinse(s)
  return '双手洗净'
}
export function wash(s, h) {
  const a = s.clean,
    item = s.hands[h]
  if (!item) {
    if (!a.hands[h]) return '这只手已经洗过了'
    a.hands[h] = false
    recordRinse(s)
    return (h ? '右' : '左') + '手洗净'
  }
  if (item.tool === '瓜勺') {
    a.scoop = 'washing'
    a.scoopWash = scoopDuration
    s.hands[h] = null
    return '瓜勺放入侧槽冲洗，洗完自动归架'
  }
  if (item.tool === '抹布') {
    changeCloth(a)
    delete item.stroke
    if (a.cloth) item.used = true
    a.cloth = 0
    return '换好干净抹布'
  }
  if (item.tool !== '捣棒') return '空手洗手，拿捣棒送洗'
  const busy = mainSocket(s)
  if (busy === '奶壶') return '奶壶清洗中'
  if (busy === '分茶壶') return '分茶壶清洗中 · 洗完点壶身取走'
  if (busy === '净壶') return '先取走洗好的分茶壶'
  if (a.cycle) return '清洗机正忙'
  s.hands[h] = null
  a.cycle = rodDuration
  return '洗棒消毒中，完成后自动归架'
}
// Repeated strokes share one loan. Taking the other tool must not interrupt them.
export function cleaningIntent(s, id, h) {
  if (id == null || h == null) return
  const item = s.hands[h]
  const held = item?.tool
  const tool = held === '抹布' || held === '拖把' ? held : id
  if (tool !== '抹布' && tool !== '拖把') return
  const epoch = tool === '抹布' ? s.clean.clothEpoch : s.clean.mopEpoch
  const grip = held === tool ? 'held' : item ? 'busy' : 'empty'
  return [tool, grip, s.day, epoch ?? 0].join('/')
}

function changeCloth(a) {
  a.clothEpoch = (a.clothEpoch ?? 0) + 1
}

export function cloth(s, h) {
  const a = s.clean,
    item = s.hands[h]
  if (item?.tool === '抹布') {
    s.hands[h] = null
    changeCloth(a)
    if (a.cloth || item.used) a.hands[h] = true
    a.cloth = 0
    return a.hands[h] ? '抹布已回收，空手点清洗站洗手' : '抹布已归位'
  }
  if (item) return '空手拿抹布'
  if (s.prepper?.hands[0]?.tool === '抹布')
    return s.book.accepting && s.prepper.idleWipe
      ? '小禾正在擦台 · Shift 左键点清皮牌撤回等客擦台'
      : '小禾正在擦台，关掉清皮分工让她还布'
  if (allHands(s).some((x) => x?.tool === '抹布')) return '另一只手正拿着'
  changeCloth(a)
  s.hands[h] = { tool: '抹布' }
  return '按住扫过砧板、捣瓜台或阀下；点原位归还'
}
export function surface(id) {
  if (id === '杯签感应') return 'sensorSmear'
  if (typeof id === 'number' && id > 2) return 'pad'
  if (id === '壶座' || id === '大口阀') return 'jugSpill'
  if (id === '切瓜') return 'board'
  if (id === '暴锤') return 'bench'
  if (id === '茶阀' || id === '泡茶' || id === 0 || id === 1 || id === 2)
    return 'valve'
}
export function residue(s, id) {
  if (s.clean.splashes?.[id]) return looseVolume(s.clean.splashes[id])
  if (typeof id === 'number' && s.clean.pearls?.[id]) return s.clean.pearls[id]
  const key = surface(id)
  return key === 'valve' ? s.spill : s.clean[key] || 0
}
export function wipe(s, id, towel) {
  const a = s.clean,
    key = surface(id)
  if (!key) return '对准砧板、暴锤牌或阀下的圆垫'
  if (!residue(s, id)) return '这里干净了'
  if (key === 'sensorSmear' && s.open) return '先关茶阀再擦镜头'
  if (key === 'board' && s.prep.board) return '先把板上的瓜处理完'
  if (a.cloth >= 12) return '抹布湿透了，到右边清洗站换一块'
  if (a.splashes?.[id]) {
    const first = a.splashes[id].ice?.[0]
    if (first && s.time - first.at < flightTime(2)) return '冰还在飞，按住等落地'
    clearSplash(a, id)
  } else if (typeof id === 'number' && a.pearls?.[id]) {
    if (!--a.pearls[id]) delete a.pearls[id]
  } else if (key === 'valve') s.spill = Math.max(0, s.spill - 150)
  else if (key === 'jugSpill') a[key] = Math.max(0, a[key] - 150)
  else a[key] = Math.max(0, a[key] - 1)
  a.cloth++
  // Keep a quick click visible even when the button is already up.
  if (towel) {
    const old = towel.stroke
    const at = old?.id === id && s.time - old.last < 0.24 ? old.at : s.time
    towel.stroke = { id, at, last: s.time }
  }
  if (a.cloth >= 12) return '抹布湿透了，到右边清洗站换一块'
  return residue(s, id) ? '继续擦' : '干净了'
}

import { storageLimit } from './ice-limits.js'
import { returnDirty, returnCount } from './ice-batches.js'
import { unusedCup, rackSpace } from './cup-stock.js'
import { tipHint } from './sugar-tip.js'
import { blackStage, blackHint } from './black-tea.js'
import { riskHint } from './ingredient-value.js'
import { scrapGuide } from './scrap-run.js'
import { milkTonight, nextMilkHand } from './milk-lots.js'
import { localHand } from './rod-wash.js'
import { clearSocket, mainSocket } from './wash-station.js'
import { expiredBasket } from './citrus-stock.js'
import { trayUsed, trayCount, trayHint } from './citrus-prep.js'
import { guide } from './guide.js'
import { fruitDocked, freePad } from './layout.js'
import { allHands } from './hands.js'
import { closingFruit, spoilsOvernight } from './melon.js'
import { waterLeft } from './boiler.js'
import { mopGuide } from './runoff.js'
import { oldest, nextShelf } from './melon-lots.js'
import { jugTask } from './jug.js'
import { exposureLeft } from './milk-stock.js'
import { fill, binLimit } from './waste.js'
import { tasks } from './hygiene.js'
import { cutoff } from './day.js'

// At the final checkout step the pot, tray, tools and jug are already clean.
// Cups stay in the shop overnight. They are charged to waste only on disposal.
export function checkoutHint(s) {
  const risk = riskHint(s)
  const losses = []
  const tea = Math.round(s.tea + (s.reserve?.tea ?? 0))
  const fruit = closingFruit(s)
  if (tea) losses.push('茶 ' + tea + ' ml')
  if (fruit) losses.push('切瓜 ' + fruit + ' 份')
  if (s.kitchen.milk) losses.push('奶 ' + s.kitchen.milk + ' ml')
  if (s.ice.bin) losses.push('冰 ' + s.ice.bin + ' 份')
  const water = Math.round(waterLeft(s) * 1000)
  if (water) losses.push('热水 ' + water + ' ml')
  const stale = [...allHands(s), ...s.slots].filter(
    (c) => !c?.stale && spoilsOvernight(c),
  ).length
  return (
    '打烊结账' +
    (losses.length ? ' · 将弃' + losses.join('、') : '') +
    (stale ? ' · 另有 ' + stale + ' 杯隔夜作废' : '') +
    milkTonight(s) +
    (risk ? ' · ' + risk : '')
  )
}

// Suggestions only. The normal interaction rules and closing checks still apply.
export function closingGuide(
  s,
  tilted,
  earlyFruit = true,
  stage = false,
  shortStage = false,
  singlePress = false,
  seat,
  pair,
) {
  const a = s.clean,
    hands = s.hands,
    free = hands.indexOf(null)
  const held = (tool) => hands.findIndex((c) => c?.tool === tool)
  const peer = (tool) => s.partner?.hands.some((c) => c?.tool === tool)
  const action = (id, text, h = free) => [
    id,
    (h === 1 ? '右键' : '左键') + text,
  ]
  const note = (text) => [null, text]
  const returnChute = () => action(
    '洗退冰槽',
    returnCount(s.ice)
      ? '弃退冰 ' + returnCount(s.ice) + ' 份，洗退冰槽，新冰留仓'
      : '退冰用完了，点后场红牌洗槽',
  )
  if (s.moving) return note('对准空位按 F 放下工位')
  if (seat === 1 && s.partner?.hands.includes(null) && !s.partner.hands.some(c=>c?.dose) &&
      s.phase === 'service' && s.book.accepting && s.time < cutoff && !s.open && !s.jug?.running)
    return note('一号位点绿屏停新单，留意尾单')
  // A pending drink may still be under a running tap. Finish the pour
  // before walking to the screen, then work the accepted tickets to zero.
  if (s.book.queue.length && s.phase === 'service') {
    if (
      s.book.accepting &&
      s.time < cutoff &&
      free >= 0 &&
      !s.open &&
      !s.jug?.running &&
      !hands.some((c) => c?.dose)
    )
      return action('接单开关', '点绿屏暂停新单，已接的照做')
    return guide(
      s,
      undefined,
      tilted,
      true,
      earlyFruit,
      stage,
      earlyFruit,
      false,
      shortStage,
      false,
      singlePress,
      pair,
    )
  }
  if (s.jug?.running && free >= 0) return action('大口阀', '关大口阀', free)
  if (s.open && free >= 0) return action('茶阀', '关茶阀，别让茶淌地上')
  if (s.phase === 'closed') return note('按 Enter 下班')
  if (s.phase === 'service' && s.book.accepting && s.time < cutoff && free >= 0)
    return action('接单开关', '点绿屏暂停新单')
  // A basic pump has no sticker reader. Stop it before carrying cups
  // away, while later pads are still in its path.
  if (
    free >= 0 &&
    s.phase === 'service' &&
    s.press?.linked &&
    !s.press.stop &&
    ['travel', 'strike', 'lift', 'dose'].includes(s.press.stage) &&
    s.slots.slice(s.press.index, 8).some(c => c?.label?.void)
  ) return action('联动泵', '停联动，别往撤单杯里继续加茶')
  const split = seat != null && s.partner && !s.staff && !s.prepper &&
    s.phase === 'service' && !s.book.queue.length
  // An occupied hand always finishes its own trip. The second seat can
  // wash equipment while the first clears tea, scraps and work surfaces.
  if (split && seat === 1 && !hands.some(Boolean)) {
    const dirty = a.hands.indexOf(true)
    if (dirty >= 0) return action('清洗站', '空手洗净这只手', dirty)
    if (s.kitchen.pot.stage !== 'empty')
      return action('清锅', '后档清锅，余珍珠报废')
    if (!peer('冰桶') && returnDirty(s.ice)) return returnChute()
    if (!peer('冰斗') && !peer('冰桶') && (s.ice.used || s.ice.doserUsed))
      return action('撤冰清洗', '弃冰 ' + s.ice.bin + ' 份，启动冲洗')
    if (s.maker?.on) return action('台上制冰', '关闭台上制冰机')
    if (a.tip === 'dirty' && !peer('糖嘴'))
      return action('糖泵', '拆糖嘴，带去清洗站')
    if (a.scoop === 'dirty' && !peer('瓜勺') && !peer('瓜盆'))
      return action('加瓜', '取下瓜勺，送右侧清洗站')
    if (s.blackPot && !['空壶', '洗壶中'].includes(blackStage(s)))
      return action('洗红壶', blackHint(s, '洗红壶'))
    if (a.floorTea && !peer('拖把')) return action('拖把', '取清洗站下方蓝桶里的拖把')
    return note('设备交给清洗站，给搭档让路，等一号位结账')
  }
  const front = split && seat === 0
  const carton = nextMilkHand(hands)
  if (carton >= 0)
    return exposureLeft(hands[carton])
      ? action('收奶', '奶盒放回收奶柜', carton)
      : action('倒掉', '离柜超时，倒掉鲜奶', carton)
  const local = localHand(s)
  if (local >= 0 && !s.open && !s.jug?.running)
    return action('原位洗棒', '按洗棒，腾出清洗站洗壶', local)
  const basket = held('柠檬筐')
  if (basket >= 0) {
    if (hands[basket].through < s.day) return action('收柠檬', '后门退过期筐', basket)
    if (s.citrusReserve) return action('柠檬架', '后门有补筐，原筐放回前架', basket)
    return action('收柠檬', '退筐到后门', basket)
  }
  if (s.citrusStock?.place === 'sink') {
    const h = hands.findIndex((c, i) => !c && !a.hands[i])
    if (h >= 0) return action('洗瓜', '绿灯取柠檬筐', h)
  }
  if (held('配方册') >= 0)
    return action(
      s.handbook?.dock ?? '前台夹',
      '把配方册挂回，前后台都能挂',
      held('配方册'),
    )
  if (peer('配方册')) return note('搭档手里的配方册还没挂回')
  if (held('拖把') >= 0 && (!s.open || free < 0)) {
    const h = held('拖把')
    const [id, line] = mopGuide(s, h)
    return action(id, line, h)
  }
  if (held('瓜勺') >= 0) {
    if (
      free >= 0 &&
      !a.hands[free] &&
      a.rod &&
      !a.cycle &&
      !peer('捣棒') &&
      !mainSocket(s)
    )
      return action('捣棒', '顺手带上捣棒，棒勺一起送洗', free)
    return action('清洗站', '瓜勺送右侧清洗站，洗完自动归架', held('瓜勺'))
  }
  if (held('纸板捆') >= 0)
    return action('收货', '把纸板送后门回收', held('纸板捆'))
  if (held('瓜箱') >= 0) return action('收货', '把瓜箱退回后门', 0)
  if (s.book.queue.length)
    return note(
      '还有 ' + s.book.queue.length + ' 单 · 按 Tab 核单，先交付再清场',
    )
  if (s.loader?.packet && free >= 0) {
    const clean = hands.findIndex((c, h) => !c && !a.hands[h])
    if (clean >= 0) return action('取回预投', '取回干茶包，避免再泡一桶', clean)
    if (s.boiler.on) return action('烧水机', '先关机，别让预投仓再开一桶')
    return action('清洗站', '洗手后取回干茶包')
  }
  if (held('糖嘴') >= 0)
    return action(
      '洗糖嘴',
      hands[held('糖嘴')].washed ? '把净糖嘴放回架上' : '糖嘴放入清洗站下层',
      held('糖嘴'),
    )
  if (held('定量奶壶') >= 0 && !mainSocket(s)) {
    const h = held('定量奶壶')
    return hands[h].until == null
      ? action('定量奶壶', '放回净奶壶', h)
      : action('清洗站', '奶壶送洗，剩奶报废', h)
  }
  const jugHand = held('分茶壶')
  if (jugHand >= 0 && hands[jugHand].until == null && !hands[jugHand].tea)
    return action('壶座', '放回净壶', jugHand)
  if (free >= 0 && s.blender?.cup)
    return s.blender.flow
      ? note('等接料完毕')
      : action('接杯架', '取下架上的杯子')
  const staffJar = s.prepper?.target === '冲洗搅拌机' && !s.blender?.mix
  if (
    !staffJar &&
    free >= 0 &&
    s.blender?.contact &&
    !s.blender.dirty &&
    !s.blender.mix &&
    !s.blender.flow
  )
    return action('冲洗搅拌机', '点缸下方消毒牌，启动后可以离开')
  if (
    free >= 0 &&
    !staffJar &&
    !s.blender?.sanitizing &&
    (s.blender?.mix || s.blender?.dirty)
  )
    return s.blender.flow || s.blender.until
      ? note('等搅拌机停稳')
      : action('冲洗搅拌机', '珍珠盒旁弃料冲洗')
  const cleanHand = hands.findIndex((c, h) => !c && !a.hands[h])
  if (s.jug?.sink && free >= 0) return clearSocket(s)
  // The clean jug blocks the washer. Free a hand before trying to wash the rod.
  if ((s.jug?.sink || s.jug?.wash) && held('捣棒') >= 0 && free < 0) {
    if (held('厨余袋') >= 0)
      return action('厨余桶', '先送厨余，腾手取净壶', held('厨余袋'))
    return action('捣棒', '先挂棒，腾手取净壶', held('捣棒'))
  }
  if (held('厨余袋') >= 0) {
    if (free >= 0 && !a.hands[free] && a.rod && !a.cycle && !peer('捣棒'))
      return action('捣棒', '顺路拿捣棒去洗', free)
    if (held('捣棒') >= 0 && a.rod)
      return action('清洗站', '先送洗捣棒', held('捣棒'))
    return action('厨余桶', '送到后场厨余桶', held('厨余袋'))
  }
  if (fill(s.bin) === binLimit && held('湿茶包') >= 0)
    return action('厨余桶', '前台已满，茶渣直接送后场', held('湿茶包'))
  if (fill(s.bin) === binLimit && free >= 0)
    return action('扎袋', '满桶先扎袋换袋')
  const boxHand = hands.findIndex((c) => c?.catchTray)
  if (boxHand >= 0) return action('接瓜盒', '把接瓜盒放回砧板右侧', boxHand)
  if (held('瓜盆') >= 0 && hands[held('瓜盆')].count && !fruitDocked(s))
    return action('加瓜', '把余瓜倒回加瓜台', held('瓜盆'))
  for (const [name, id, text] of [
    [
      '分茶壶',
      '清洗站',
      hands[jugHand]?.tea
        ? '送洗分茶壶，弃茶 ' + Math.round(hands[jugHand].tea) + ' ml'
        : '空壶也要洗，送到清洗站',
    ],
    ['端珠盒', '端珠盒', '端回后场珍珠盒'],
    ['珍珠勺', '清洗站', '珍珠勺送洗，余料报废'],
    ['糖瓶', '糖瓶架', '糖瓶放回下架'],
    ['茶包', '茶包', '干茶包放回架上'],
    ['干珠盒', '收干珠', '干珠盒放回收货架'],
    ['茶盒', '收茶', '茶盒退回后场'],
    ['红茶包', '红茶包', '把干红茶包退回壶顶架'],
    ['湿茶包', '倒掉', '丢掉湿茶包'],
    ['标签', '标签机', '退回剩下的杯签'],
    ['冰斗', '冰斗', '挂回冰斗，余冰报废'],
    ['袋摞', '整摞袋', '退回剩下的袋子'],
    ['卷膜', '压盖开关', '把整卷放回架上'],
    ['杯盖', '封杯', '退回剩盖'],
    ['整包杯', '取杯', '整包杯拆包装架'],
    ['五连杯', '五连杯', '退还未用杯子'],
    ['瓜盆', '瓜盆', '还瓜盆'],
    [
      '捣棒',
      a.rod ? '清洗站' : '捣棒',
      a.rod ? '捣棒送洗，洗完自动归架' : '捣棒放回架上',
    ],
  ]) {
    const h = held(name)
    if (h >= 0 && name === '袋摞' && hands[h].paid)
      return action('收袋', '预付余袋退回后场收袋架', h)
    if (h >= 0) return action(id, text, h)
  }
  const bag = held('打包袋')
  if (bag >= 0)
    return hands[bag].cups.length
      ? action('倒掉', '逐杯回收袋中余茶', bag)
      : action('打包袋', '把空袋退回', bag)
  const ice = held('冰桶')
  if (ice >= 0 && s.ice.returnWash) return note('等退冰槽排水再退桶')
  if (ice >= 0)
    return s.ice.reserve < storageLimit(s)
      ? action('制冰机', '退回桶里的余冰', ice)
      : action('倒掉', '满仓了，弃掉桶里的余冰', ice)
  const expiredMelon = hands.findIndex(
    (c) => c?.tool === '整瓜' && c.through < s.day,
  )
  if (expiredMelon >= 0)
    return action('厨余桶', '送后场报废过期瓜', expiredMelon)
  const melon = held('整瓜')
  if (melon >= 0) {
    if (s.supply.stock < 2) return action('取瓜', '整瓜放回筐里', melon)
    if (!(s.supply.spare >= 2))
      return action('存瓜', '前筐已满，放到后门收货台下层', melon)
    return action(
      '厨余桶',
      hands[melon].mini
        ? '前后都满了，送后场报废小瓜（两份）'
        : '前后都满了，送后场报废整瓜（五份）',
      melon,
    )
  }
  if (peer('整瓜') || peer('瓜箱')) return note('等搭档放好整瓜或瓜箱')
  const cloth = held('抹布')
  const disposal = scrapGuide(s)
  if (disposal && hands.some(Boolean)) return disposal
  const cup = hands.findIndex((c) => c && !c.tool)
  if (cup >= 0) {
    if (!a.hands[cup] && unusedCup(hands[cup]) && rackSpace(s) > 0)
      return action('取杯', '空杯归架，明早再用', cup)
    const drink = spoilsOvernight(hands[cup])
    const side = drink ? -1 : freePad(s, i => i !== 1 && (i < 3 || i >= 13))
    const pad = side < 0 ? freePad(s) : side
    if (pad >= 0) return action(pad, drink ? '先放杯，隔夜饮品会作废' : '放好空杯，留给下一班', cup)
    return action('倒掉', '台面满了，回收手里的余杯', cup)
  }
  if (free < 0)
    return cloth >= 0
      ? action('抹布', '先归还抹布', cloth)
      : note('先腾出一只手')
  if (!front && s.kitchen.pot.stage !== 'empty')
    return action('清锅', '后档清锅，余珍珠报废')
  if (peer('端珠盒')) return note('等搭档端回珍珠盒')
  if (s.kitchen.tray)
    return s.kitchen.tray.landing
      ? note('等分装勺落下')
      : action('洗珍珠盒', '点红牌洗珍珠盒，余料报废')
  const expired = expiredBasket(s)
  if (expired || s.citrusStock?.place === 'sink') {
    if (cleanHand < 0) return action('清洗站', '先洗手再取柠檬筐')
    if (expired === '柠檬架' && s.citrus?.motor)
      return action('切柠檬', trayHint(s), cleanHand)
    if (expired) return action(expired, expired === '柠檬架' ? '拿走前架过期筐' : '后门退过期筐', cleanHand)
  }
  if (cleanHand >= 0 && s.supply.mini?.through < s.day)
    return action('取小瓜', '拿走后门黄篮的过期小瓜', cleanHand)
  if (
    cleanHand >= 0 &&
    Math.min(oldest(s, 'stock'), oldest(s, 'spare')) < s.day
  )
    return action(nextShelf(s), '拿走过期瓜', cleanHand)
  if (
    free >= 0 &&
    hands.every((c) => !c) &&
    s.supply.eta === 0 &&
    s.supply.dockThrough < s.day
  )
    return action('收货', '退回过期瓜箱')
  if (s.prep.sink?.remaining === 0 && cleanHand >= 0)
    return action('洗瓜', '拿出池里的整瓜', cleanHand)
  if (s.prep.sink && cleanHand < 0 && a.hands[free])
    return action('清洗站', '先洗手再取整瓜')
  if (s.prepper?.hands.some((c) => c?.tool === '奶盒'))
    return note('等小禾把奶放好，后场留条路')
  if (s.prepper?.hands[0]?.tool === '柠檬筐')
    return note('等小禾放好柠檬筐，洗瓜池前留条路')
  if (s.prepper?.hands[0]?.tool === '整包杯')
    return note('等小禾把空杯装架，给杯架让个位')
  if (s.prepper?.hands[0]?.tool === '茶盒')
    return note('等小禾把茶盒放好，给收茶台和茶架留条路')
  if (s.prepper?.hands[0]?.tool === '湿茶包')
    return note('等小禾送茶渣，后场绿桶前留条路')
  if (s.prepper?.redOrder && !s.blackPot?.ready)
    return ['泡红茶', '壶盖 Shift 右键撤派，收班不用再泡']
  if (s.prepper?.hands[0]?.tool === '红茶包')
    return note('等小禾退回红茶包，后场留条路')
  if (s.prepper?.hands[0]?.tool === '茶包')
    return note('等小禾退回干茶包，茶架前留条路')
  if (s.prepper?.hands[0]?.tool === '瓜箱')
    return note('等小禾放好瓜箱，留出后门到瓜筐的过道')
  const staffMop = s.prepper?.hands[0]?.tool === '拖把'
  if (s.prepper?.dirty[1]) return note('等小禾送纸板、洗手，后门留条路')
  else if (!staffMop && s.prepper?.dirty[0])
    return note('等小禾洗手，清洗站留条路')
  const staffCloth = s.prepper?.hands[0]?.tool === '抹布'
  if (!staffMop && !staffCloth && s.prepper?.hands[0]?.tool !== '瓜勺' && s.prepper?.hands.some(Boolean))
    return note('等小禾放好瓜和接瓜盒，台前留条路')
  if (s.staff?.hands[0]?.tool === '整瓜')
    return note('等阿满放好瓜，瓜筐和洗瓜池留个空位')
  if (s.staff?.hands.some((c) => c?.catchTray))
    return note('给阿满让路，等他归还接瓜盒')
  if (s.staff?.hands.some((c) => c?.tool === '糖瓶'))
    return note('等阿满把糖瓶放回下架')
  if (s.staff?.rushBay && Object.values(s.bays).includes(null))
    return note('给阿满留空位放回问题袋')
  if (s.staff?.hands.some((c) => c?.tool === '袋摞'))
    return note('等阿满退回袋摞，给出餐口让个空')
  if (s.staff?.hands.some((c) => c?.tool === '冰桶'))
    return note('等阿满放下冰桶再洗')
  if (!front && !peer('冰桶') && returnDirty(s.ice))
    return returnChute()
  if (peer('冰斗')) return note('搭档先挂回冰斗，再洗冰盒')
  if (!front && (s.ice.used || s.ice.doserUsed))
    return action('撤冰清洗', '弃冰 ' + s.ice.bin + ' 份，启动冲洗')
  if (!front && s.maker?.on) return action('台上制冰', '关闭台上制冰机')
  if (jugTask(s) && s.jug.dock && !a.hands[free])
    return action('壶座', '取壶送洗')
  if (s.boiler.on) return action('烧水机', '关闭烧水机')
  if (s.steepedAt != null && !a.hands[free]) return action('泡茶', '提起滤篮')
  if (s.reserve?.steepedAt != null && !a.hands[free])
    return action('备茶桶', '提起备桶滤篮')
  if (s.reserve?.leaves.spent) return action('备桶取渣', '取出备桶湿茶包')
  if (s.leaves.spent) return action('取茶渣', '取出湿茶包')
  if (s.press?.stage === 'idle' && s.press.dirtyUntil)
    return action('洗锤头', '启动洗锤头')
  if (s.prep.board) return action('弃板瓜', '报废砧板上的余瓜')
  if (s.citrus?.motor) return action('切柠檬', trayHint(s))
  if (trayUsed(s) && !s.citrus.wash) {
    if (fill(s.bin) + trayCount(s) > binLimit)
      return action('扎袋', '先腾桶，再撤柠檬盘')
    return action('撤盘冲洗', trayHint(s))
  }
  if (fill(s.bin) + 2 * s.prep.rinds > binLimit)
    return action('扎袋', '先腾空厨余桶')
  if (s.prep.rinds) return action('清果皮', '清掉砧板下的果皮')
  if (fill(s.bin)) return action('扎袋', '扎袋取走厨余')
  // Pick up the rod on the way back from the bins, using the clean hand.
  const clean = hands.findIndex((c, h) => !c && !a.hands[h])
  if (!front && a.tip === 'dirty' && clean >= 0 && !(s.staff?.active && s.staff.tipJob === '拆洗'))
    return action('糖泵', '拆糖嘴，带去清洗站', clean)
  if (!front && a.scoop === 'dirty' && clean >= 0 && s.prepper?.task !== '取瓜勺')
    return action('加瓜', '空手点加瓜台取下瓜勺，送右侧清洗站', clean)
  if (a.rod && !a.cycle && clean >= 0 && !peer('捣棒'))
    return action('捣棒', '拿捣棒去右侧清洗站', clean)
  const dirty = hands.findIndex((c, h) => !c && a.hands[h])
  if (dirty >= 0) return action('清洗站', '空手洗净这只手', dirty)
  if (!front && s.blackPot && free >= 0 && !['空壶', '洗壶中'].includes(blackStage(s)))
    return action('洗红壶', blackHint(s, '洗红壶'))
  const bay = Object.keys(s.bays).find((k) => s.bays[k])
  if (bay) return action(bay, '取回取餐台剩下的袋子')
  const splash = Object.keys(a.splashes ?? {})[0]
  const dirtyPad = Object.keys(a.pearls ?? {})[0]
  if (
    !staffCloth &&
    (splash != null ||
      a.board ||
      a.bench ||
      a.sensorSmear ||
      a.jugSpill ||
      s.spill ||
      dirtyPad != null)
  ) {
    if (cloth < 0)
      return peer('抹布')
        ? note('搭档正拿着抹布，请一起清理')
        : action('抹布', '拿清洗站下方的抹布')
    if (a.cloth >= 12) return action('清洗站', '换一块干净抹布', cloth)
    if (splash != null)
      return action(
        splash === '暴锤' ? splash : Number(splash),
        a.splashes[splash].ice?.length ? '按住清掉散冰和融水' : '按住擦掉捣瓜溅液',
        cloth,
      )
    if (dirtyPad != null)
      return action(Number(dirtyPad), '擦掉圆垫上的珍珠', cloth)
    if (a.jugSpill) return action('壶座', '按住擦掉壶座溢茶', cloth)
    if (s.spill) return action('茶阀', '按住擦掉阀下积水', cloth)
    if (a.sensorSmear) return action('杯签感应', '按住擦净感应镜头', cloth)
    if (a.bench) return action('暴锤', '按住暴锤牌擦捣瓜台', cloth)
    return action('切瓜', '按住擦干净砧板', cloth)
  }
  if (cloth >= 0) return action('抹布', '把抹布送回原处', cloth)
  if (s.prepper?.hands[0]?.tool === '瓜勺' || s.prepper?.task === '取瓜勺')
    return note('小禾去送洗瓜勺，留条路到右侧清洗站')
  if (staffMop) return note('小禾负责拖地，茶阀前和蓝桶旁留条路')
  if (a.floorTea)
    return front || peer('拖把')
      ? note('搭档正在拖地')
      : action('拖把', '取清洗站下方蓝桶里的拖把')
  if (staffCloth)
    return note(
      s.prepper.task === '借过一下！'
        ? '给小禾让条路，别堵住清洗站'
        : '小禾正在' + s.prepper.task + '，给她留条路',
    )
  if (s.staff?.active && s.staff.tipJob === '拆洗') return note('阿满去拆糖嘴，给后场糖泵让路')
  if (s.staff?.active && s.staff.tipJob === '回装' && s.clean.tip === 'ready') return note('阿满去取净糖嘴，给清洗站让路')
  if (s.staff?.hands[0]?.tool === '糖嘴') return note(tipHint(s) + '，留出清洗站前的路')
  if (a.tip === 'washing') return note(tipHint(s) + ' · 洗完可留架过夜')
  if (s.staff?.active && s.staff.clearCups && s.staff.task === '取废杯')
    return note('阿满正在收台面坏杯，等他洗好手再结账')
  const todo = tasks(s)
  if (todo.length) return note(todo[0] + ' · Tab 看全部')
  return disposal ?? action('打烊', checkoutHint(s))
}

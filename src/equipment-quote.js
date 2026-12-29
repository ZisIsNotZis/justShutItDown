import { nightCharge, bankPrice } from './ice-limits.js'
import { filmPrice } from './film.js'
import { counterPrice } from './machine-log.js'
import { ticketValue } from './ticket-value.js'
import { streetResult } from './neighborhood.js'
import { rent, operatingNet } from './day.js'
import { wingPrice } from './drinks.js'
import { twinIcePrice } from './twin-ice.js'
import { liftPrice, loaderPrice } from './brew.js'
import { meterPrice } from './milk-meter.js'
import { headPrice } from './sugar-head.js'
import { bagScalePrice } from './bag-scale.js'
import { twinCost } from './cup-stock.js'
import { blenderPrice, standPrice, rinsePrice } from './blender.js'
import { shakerPrice } from './shaker.js'
import { feedPrice as lidPrice } from './lid-feed.js'
import { dockPrice } from './rod-wash.js'
import { openerPrice } from './packing.js'
import { monitorPrice } from './motion.js'
import { bandPrice } from './bands.js'
import { prepPrice } from './prep-screen.js'
import { rackPrice } from './rack.js'
import { cutterPrice } from './melon.js'
import { stirrerPrice, pearlLiftPrice } from './drinks.js'
import { doserPrice, clipPrice } from './ice-doser.js'
import { makerPrice } from './counter-ice.js'
import { trayPrice } from './paper-marks.js'
import { rushPrice } from './labels.js'
import { price, feedPrice } from './reserve.js'
import { motorPrice } from './citrus-prep.js'
import { pressPrice, pumpPrice, rimPrice, triggerPrice, washTimerPrice } from './press.js'
import { jugPrice } from './jug.js'
import { nozzlePrice, scalePrice } from './jug-meter.js'
import { wage } from './staff.js'
import { settlementReserve } from './case-budget.js'
import { money, refundable } from './cash.js'
import { valvePrice, sensorPrice } from './valve-sensor.js'

// Existing switches and shift assignments do not incur another charge.
function cost(s, id) {
  switch (id) {
    case '杯签感应':
      return s.auto && s.sensor == null && sensorPrice
    case '自动提篮':
      return !s.autoLift && liftPrice
    case '备桶提篮器':
      return s.reserve && !s.reserve.autoLift && liftPrice
    case '装预投仓':
      return !s.loader && loaderPrice
    case '定量奶壶':
      return !s.meter && meterPrice
    case '读签头':
      return !s.syrup.reader && headPrice
    case '取餐复秤':
      return !s.bagScale && bagScalePrice
    case '双列杯架':
      return !s.twinCups && twinCost / 100
    case '搅拌机':
      return !s.blender && blenderPrice
    case '接杯架':
      return s.blender && !s.blender.stand && standPrice
    case '加装洗缸':
      return s.blender && !s.blender.sprayer && rinsePrice
    case '摇茶机':
      return !s.shaker && shakerPrice
    case '改装封膜':
      return s.shaker?.feed && !s.shaker.feed.film && filmPrice
    case '装压盖':
      return s.shaker && !s.shaker.feed && lidPrice
    case '装洗棒座':
      return !s.rodWasher && dockPrice
    case '撑袋架':
      return !s.opener && openerPrice
    case '动线屏':
      return !s.monitor && monitorPrice
    case '当班手环':
      return s.monitor && !s.bands && bandPrice
    case '装备料屏':
      return !s.prepPage && prepPrice
    case '货架感应':
      return s.prepPage && !s.rack && rackPrice
    case '切配机':
      return !s.prep.cutter && cutterPrice
    case '珍珠搅拌器':
      return !s.stirrer && stirrerPrice
    case '珍珠提篮器':
      return s.stirrer && !s.pearlLift && pearlLiftPrice
    case '冰斗':
      return !s.doser && doserPrice
    case '冰斗扩格':
      return (
        !s.doserClip &&
        s.hands.some((x) => x?.tool === '冰斗' && !x.count) &&
        clipPrice
      )
    case '装双口':
      return !s.twinIce && twinIcePrice
    case '扩容仓':
      return s.iceBank == null && bankPrice
    case '台上制冰':
      return !s.maker && makerPrice
    case '折签盒':
      return !s.foldTray && trayPrice
    case '急单先印':
      return !s.rushPrinter && rushPrice

    case '请备料员':
      return !s.prepper && wage
    case '请店员':
      return !s.staff && wage
    case '装电切':
      return !s.sliceMotor && !s.citrus?.wash && !s.citrus?.fruit && motorPrice
    case '定时洗锤':
      return s.press?.stage === 'idle' && s.press.timedWash == null && washTimerPrice
    case '单杯感应':
      return s.press?.stage === 'idle' && s.press.trigger == null && triggerPrice
    case '偏心锤头':
      return (
        s.press?.stage === 'idle' &&
        !s.press.rim &&
        s.press.dirtyUntil == null &&
        rimPrice
      )
    case '五杯锤':
      return !s.press && pressPrice
    case '大口阀':
      return !s.jug && jugPrice
    case '联动泵':
      return s.press?.stage === 'idle' && !s.press.pump && s.jug && pumpPrice
    case '计件器':
      return !s.counterInstalled && counterPrice
    case '双热垫':
      return !s.wings && wingPrice
    case '定量阀':
      return !s.auto && !s.open && valvePrice
    case '备茶桶':
      return !s.reserve && price
    case '空桶自补':
      return s.reserve && s.autoFeed == null && feedPrice
    case '定量壶嘴':
      return (
        s.jug?.dock &&
        s.jug.setting == null &&
        !s.jug.running &&
        !s.press?.linked &&
        nozzlePrice
      )
    case '读签秤':
      return (
        s.jug?.dock &&
        s.jug.setting != null &&
        s.jug.scales == null &&
        !s.jug.running &&
        !s.press?.linked &&
        scalePrice
      )
  }
}
// Upper bound for existing tickets only. Future cups, bags and heating can
// lower it. Advances are cash on hand, recognised as sales on delivery.
function payrollWarning(s, charge) {
  if (s.phase !== 'service' || s.book.accepting || !s.book.queue.length)
    return ''
  const net =
    operatingNet(s.ledger.flows) -
    charge * 100 -
    settlementReserve(s) +
    refundable(s.ledger.advance) +
    ticketValue(s.book.queue).sales
  return net < 0 ? ' · 只做手上单，全交也至少亏 ' + money(-net) : ''
}
export function equipmentQuote(s, id) {
  const charge = cost(s, id)
  if (!charge || s.phase === 'closed') return ''
  const after = Math.round(s.money * 100) - charge * 100
  if (after < 0) return '还差 ' + money(-after)
  const pending = refundable(s.ledger.advance)
  const night = id === '扩容仓' ? nightCharge(s, true) : nightCharge(s)
  const gap = settlementReserve(s) + night - nightCharge(s) - after
  const hiring = id === '请店员' || id === '请备料员'
  const lead = (hiring ? '发薪后余 ' : '买完余 ') + money(after)
  const v = streetResult(s, rent)
  let stake = ''
  if (v && !v.failed && (v.cups || v.prior)) {
    const left = v.left - charge * 100 - (night - nightCharge(s))
    stake =
      '\n回访' +
      (v.prior ? '第二天' : '首日') +
      ' · 按已交杯算，' +
      (left > 0
        ? '街坊余 ' + money(left)
        : '街坊还差 ' + money(1 - left) + ' 才转正')
  }
  if (gap <= 0) return lead + (hiring ? payrollWarning(s, charge) : '') + stake
  return (
    lead +
    ' · ' +
    (pending ? '若退未交款再' : '') +
    (night ? '付租和水电还差 ' : '付租和烧水费还差 ') +
    money(gap) +
    stake
  )
}

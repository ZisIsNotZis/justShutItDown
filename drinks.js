import { markOpening } from './opening-notes.js'
import { losePearls, discardPot } from './pearl-loss.js'
import { potAction, tracePearls } from './machine-log.js'
import { schoolParty } from './school-party.js'
import { emptyOpenMilk } from './milk-loss.js'
import { releaseIce } from './ice-fall.js'
import { melonHits, lemonHint, citrusMl } from './lemon.js'
import { syrupExpired, recordDraw } from './syrup.js'
import { tipMissing, tipHint } from './sugar-tip.js'
import { dateIce, scoopMl } from './cup-ice.js'
import { dryShortage, useDry, scoopsPerBag } from './pearl-stock.js'
import { drawWater, waterHint } from './boiler.js'
import { allHands } from './hands.js'
import { buyEquipment } from './day.js'

// Original recipes for this shop. Volumes and cooking times are game tuning.
export const rear = { 珍珠锅: 1.62, 鲜奶: 0.86, 糖泵: 0.21 }
export const menu = {
  melon: { name: '西瓜茉莉', price: 700, tea: 300, tolerance: 30, fruit: true },
  jasmine: { name: '茉莉纯茶', price: 400, tea: 380, tolerance: 25 },
  latte: { name: '茉莉鲜奶茶', price: 900, tea: 220, tolerance: 20, milk: 130 },
  snow: {
    name: '茉莉雪线',
    price: 1000,
    tea: 220,
    tolerance: 20,
    milk: 130,
    layered: true,
  },
  foam: { name: '冰摇茉莉', price: 600, tea: 330, tolerance: 20, foam: true },
  boba: {
    name: '珍珠鲜奶茶',
    price: 1000,
    tea: 220,
    tolerance: 20,
    milk: 130,
    pearls: 1,
  },
  pink: {
    name: '西瓜鲜奶茶',
    price: 1100,
    tea: 150,
    tolerance: 20,
    fruit: true,
    milk: 130,
  },
  pearlSnow: {
    name: '珍珠雪线',
    price: 1100,
    tea: 220,
    tolerance: 20,
    milk: 130,
    pearls: 1,
    layered: true,
  },
  slush: {
    name: '西瓜茉莉冰沙',
    price: 1200,
    tea: 150,
    tolerance: 20,
    fruit: true,
    blended: true,
    icePortions: 3,
  },
  velvet: {
    name: '绵瓜鲜奶茶',
    price: 1300,
    tea: 150,
    tolerance: 20,
    milk: 130,
    fruit: true,
    blended: true,
  },
  sunset: {
    name: '西瓜雪线',
    price: 1200,
    tea: 150,
    tolerance: 20,
    fruit: true,
    milk: 130,
    layered: true,
  },
  pearlVelvet: {
    name: '珍珠绵瓜鲜奶茶',
    price: 1400,
    tea: 130,
    tolerance: 15,
    milk: 130,
    fruit: true,
    blended: true,
    pearls: 1,
  },
  melonFoam: {
    name: '冰摇西瓜茉莉',
    price: 900,
    tea: 260,
    tolerance: 20,
    fruit: true,
    foam: true,
  },
  cloud: {
    name: '云顶鲜奶茶',
    price: 1100,
    tea: 220,
    tolerance: 20,
    milk: 130,
    foam: true,
  },
  lemon: {
    name: '暴锤茉莉柠檬茶',
    price: 800,
    tea: 300,
    tolerance: 20,
    lemon: true,
    foam: true,
  },
  pearlCloud: {
    name: '珍珠云顶鲜奶茶',
    price: 1200,
    tea: 175,
    tolerance: 20,
    milk: 130,
    foam: true,
    pearls: 1,
  },
  warm: { name: '暖茉莉', price: 500, tea: 380, tolerance: 25, hot: true },
  warmLemon: {
    name: '暖浸柠檬茉莉',
    price: 800,
    tea: 360,
    tolerance: 20,
    lemon: true,
    hot: true,
    heatSeconds: 8,
    infusion: 4,
  },
  warmLatte: {
    name: '暖茉莉鲜奶茶',
    price: 1000,
    tea: 240,
    tolerance: 20,
    milk: 130,
    hot: true,
    heatSeconds: 8,
  },
  warmBoba: {
    name: '暖珠鲜奶茶',
    price: 1100,
    tea: 195,
    tolerance: 15,
    milk: 130,
    pearls: 1,
    hot: true,
    heatSeconds: 9,
  },
  hotPearl: {
    name: '双珠暖茉莉',
    price: 700,
    tea: 320,
    tolerance: 20,
    pearls: 2,
    hot: true,
  },
  melonLemon: {
    name: '暴锤西瓜柠檬茶',
    price: 1000,
    tea: 200,
    tolerance: 20,
    lemon: true,
    fruit: true,
    foam: true,
  },
  pearlSlush: {
    name: '珍珠西瓜冰沙',
    price: 1300,
    tea: 135,
    tolerance: 15,
    fruit: true,
    blended: true,
    icePortions: 3,
    pearls: 1,
  },
  pearlPink: {
    name: '珍珠西瓜鲜奶茶',
    price: 1200,
    tea: 105,
    tolerance: 15,
    fruit: true,
    milk: 130,
    pearls: 1,
  },
  pearlSunset: {
    name: '珍珠西瓜雪线',
    price: 1300,
    tea: 105,
    tolerance: 15,
    fruit: true,
    milk: 130,
    pearls: 1,
    layered: true,
  },
  blackLemon: {
    name: '暴锤柠檬红茶',
    price: 900,
    tea: 300,
    tolerance: 15,
    lemon: true,
    black: true,
    foam: true,
  },
  hotBlackLemon: {
    name: '暖浸柠檬红茶',
    price: 900,
    tea: 350,
    tolerance: 15,
    lemon: true,
    black: true,
    hot: true,
    heatSeconds: 8,
    infusion: 4,
  },
  blackMilk: {
    name: '红茶鲜奶',
    price: 1000,
    tea: 250,
    tolerance: 15,
    milk: 130,
    black: true,
  },
  blackPearl: {
    name: '红茶珍珠鲜奶',
    price: 1100,
    tea: 200,
    tolerance: 15,
    milk: 130,
    black: true,
    pearls: 1,
  },
  warmBlackMilk: {
    name: '暖红茶鲜奶',
    price: 1100,
    tea: 250,
    tolerance: 15,
    milk: 130,
    black: true,
    hot: true,
    heatSeconds: 8,
  },
  warmBlackPearl: {
    name: '暖红茶珍珠鲜奶',
    price: 1200,
    tea: 200,
    tolerance: 15,
    milk: 130,
    pearls: 1,
    black: true,
    hot: true,
    heatSeconds: 9,
  },
  blackFoam: {
    name: '冰摇红茶', price: 700, tea: 300, tolerance: 15,
    black: true, foam: true,
  },
  blackCloud: {
    name: '红茶云顶鲜奶', price: 1200, tea: 200, tolerance: 15,
    black: true, foam: true, milk: 130,
  },
}
// One extra scoop displaces 45 ml. Leave room for full sugar and ice
// even at the upper edge of the manual tea tolerance.
export const doubleBoba = {
  ...menu.boba,
  name: '双份珍珠鲜奶茶',
  pearls: 2,
  tea: 180,
  price: 1100,
}
export const doubleSnow = {
  ...menu.pearlSnow,
  name: '双份珍珠雪线',
  pearls: 2,
  tea: 180,
  price: 1200,
}
export const doublePages = {
  warmBlackPearl: 'doubleWarmBlackPearl',
  warmBoba: 'doubleWarmBoba',
  boba: 'doubleBoba',
  pearlSnow: 'doubleSnow',
  pearlCloud: 'doubleCloud',
  pearlVelvet: 'doubleVelvet',
  pearlSlush: 'doubleSlush',
  blackPearl: 'doubleBlackPearl',
  pearlPink: 'doublePink',
  pearlSunset: 'doubleSunset',
}
function displaceTea(r) {
  return {
    ...r,
    name: '双份' + r.name,
    tea: r.tea - 45,
    pearls: 2,
    price: r.price + 100,
  }
}
export const customRecipes = {
  doubleBoba,
  doubleSnow,
  doubleWarmBoba: { ...displaceTea(menu.warmBoba), heatSeconds: 10 },
  doubleCloud: displaceTea(menu.pearlCloud),
  doubleVelvet: displaceTea(menu.pearlVelvet),
  doubleSlush: displaceTea(menu.pearlSlush),
  doubleWarmBlackPearl: { ...displaceTea(menu.warmBlackPearl), heatSeconds: 10 },
  doubleBlackPearl: displaceTea(menu.blackPearl),
  doublePink: displaceTea(menu.pearlPink),
  doubleSunset: displaceTea(menu.pearlSunset),
}
export function recipe(o) {
  if (o?.extraPearls && Object.hasOwn(doublePages, o.drink))
    return customRecipes[doublePages[o.drink]]
  return menu[o?.drink ?? 'melon']
}
// Zero refers to the syrup pump. Fruit, milk and the pearls retain their own sweetness.
export function adjustableSyrup(r) {
  return !!r.milk && !r.layered && !r.foam && !r.blended
}
export function sweetness(o) {
  if (adjustableSyrup(recipe(o)) && o.sugar === 0) return '不另加糖'
  return recipe(o).milk || recipe(o).foam || recipe(o).blended
    ? o.sugar === 1
      ? '半糖'
      : '全糖'
    : ''
}
export { slushWindow } from './cup-ice.js'
export function iceNeeded(line) {
  return line?.ice ? (recipe(line).icePortions ?? 1) : 0
}
export function iceText(line) {
  if (recipe(line)?.hot) return '热饮'
  return iceNeeded(line) === 3 ? '三份冰' : line.ice ? '正常冰' : '去冰'
}
export function slushLeft(c, now) {
  return Math.max(0, (c?.slushUntil ?? 0) - now)
}
export function description(o) {
  return recipe(o).name + ' ' + sweetness(o) + iceText(o)
}
export function teaTarget(c) {
  return recipe(c?.label).tea
}
export function volume(c) {
  return (
    c.tea +
    (c.fruit ? 100 : 0) +
    (c.lemon ? citrusMl : 0) +
    Number(c.ice || 0) * scoopMl +
    (c.milk || 0) +
    (c.sugar || 0) * 10 +
    (c.pearls || 0) * 45
  )
}
// Game abstraction: ice cushions a hand pour over a sweet milk base.
// Keep this on the liquid, not the ticket: a relabel cannot restore layers.
export function floatBase(c) {
  return (
    c.ice &&
    c.milk === menu.snow.milk &&
    c.sugar === 2 &&
    (!c.fruit || melonHits(c) >= 4) &&
    !c.burstPearls &&
    (!c.pearls || c.pearls <= 2)
  )
}
const strayTea = 10
export function stratified(c) {
  return (
    floatBase(c) &&
    c.tea > 0 &&
    !c.shakes &&
    c.tea - (c.topTea || 0) <= strayTea + 1e-7
  )
}
export function brokenLayers(c) {
  return !!(
    recipe(c?.label)?.layered &&
    !c.label.void &&
    (c.shakes || c.tea - (c.topTea || 0) > strayTea + 1e-7)
  )
}
export function snowHint(c) {
  const r = recipe(c?.label)
  if (!r?.layered || c.label.void) return
  if (c.tainted || c.stale) return '这杯得回收'
  if (c.burstPearls) return '珍珠锤裂了，回收重做'
  if (brokenLayers(c)) {
    const alternative = r.fruit
      ? r.pearls
        ? 'pearlPink'
        : 'pink'
      : r.pearls
        ? 'boba'
        : 'latte'
    const replacement = {
      drink: alternative,
      sugar: 2,
      ice: true,
      extraPearls: c.pearls === 2,
    }
    return errorFor({ ...c, shakes: 4 }, replacement)
      ? '雪线已混 · 重新做一杯'
      : '雪线已混 · 可换全糖正常冰' +
          recipe(replacement).name +
          '签' +
          (c.shakes >= 4 ? '' : '再摇匀')
  }
  if (c.lid) return errorFor(c, c.label) || '雪线 · 别摇，直接交付'
  if (r.fruit && r.pearls && (!c.fruit || melonHits(c) < 4))
    return c.pearls ? '杯底已有珍珠，别再捣瓜' : r.pearls === 2 ? '先捣透西瓜，再放两勺珍珠' : '先捣透西瓜，再放一勺珍珠'
  if (r.pearls === 2 && !(c.pearls >= 2))
    return c.topTea > strayTea
      ? '已经分层，补珠会混层'
      : c.pearls
        ? '双份珍珠雪线 · 再加一勺才倒茶'
        : '双份珍珠雪线 · 先加两勺珍珠，再沿冰倒茶'
  if (r.pearls && !c.pearls) return '珍珠雪线 · 先加一勺珍珠，再沿冰倒茶'
  if (r.fruit && !c.fruit) return '西瓜雪线 · 先加一份瓜'
  if (r.fruit && melonHits(c) < 4)
    return '西瓜雪线 · 还差 ' + (4 - melonHits(c)) + ' 锤'
  if (!floatBase(c)) return '雪线 · 先加鲜奶、两泵糖和冰'
  return (
    '雪线 · ' +
    Math.round(c.tea) +
    '/' +
    r.tea +
    ' ml · ' +
    (c.tea > r.tea + r.tolerance + 1e-6
      ? '茶多了'
      : c.tea >= r.tea - r.tolerance - 1e-6
        ? '可以封杯，别摇'
        : '用纯茶杯或壶按 Q / E 缓倒')
  )
}
// A short-lived head is a product quality target, independent of food expiry.
// Foam belongs to the liquid, so changing a sticker cannot renew it.
export const foamWindow = 30
// Milk and tea mix first, then build a transient head. The ticket selects
// the extended stroke program. A formed head survives removing the ticket.
function dairyHead(c) {
  return (
    c?.milk &&
    ((recipe(c.label)?.foam && recipe(c.label)?.milk) || c.shakes > 4)
  )
}
export function shakeGoal(c) {
  return dairyHead(c) && foamBase(c) ? 8 : 4
}
export function foamBase(c) {
  return !!(
    c?.tea &&
    (!c.lemon || !lemonHint(c)) &&
    c.ice &&
    c.sugar &&
    (!c.milk || (dairyHead(c) && !c.fruit && !c.blended)) &&
    (!c.fruit || (melonHits(c) >= 4 && !c.blended)) &&
    (!c.pearls ||
      ([1, 2].includes(c.pearls) && dairyHead(c) && volume(c) <= 440 + 1e-6))
  )
}
export function foamLeft(c, now) {
  return Math.max(0, (c?.foamUntil ?? 0) - now)
}
// The last complete head still exists while a fresh stroke aerates it.
// Partial froth settles over the same three seconds as the stroke counter.
export function foamDepth(c, now) {
  if (!foamBase(c)) return 0
  const left = foamLeft(c, now)
  const settled = left ? 0.008 + 0.032 * Math.min(1, left / foamWindow) : 0
  const strokes = (c.shakes || 0) - (shakeGoal(c) - 4)
  const partial =
    strokes > 0 && strokes < 4
      ? 0.007 *
        strokes *
        Math.max(0, 1 - Math.max(0, now - (c.frothedAt ?? now) - 1) / 2)
      : 0
  return Math.max(settled, partial)
}
export function shakeCount(c, now) {
  const mixed = shakeGoal(c) - 4
  if (
    foamBase(c) &&
    c.shakes > mixed &&
    (c.shakes >= mixed + 4 ? !foamLeft(c, now) : now - c.frothedAt >= 3)
  )
    return mixed
  return c?.shakes || 0
}
export function shakeable(c, now) {
  return (
    !recipe(c?.label)?.hot &&
    !warmth(c, now) &&
    c?.tea &&
    (c.milk || foamBase(c)) &&
    shakeCount(c, now) < shakeGoal(c)
  )
}
// A thin head can be refreshed by hand before it collapses. Keep the
// original deadline until the fourth stroke, even if the player stops.
export function canRefresh(c, now) {
  return (
    foamBase(c) && foamLeft(c, now) > 0 && foamLeft(c, now) <= foamWindow / 3
  )
}
export function foamHint(c, now, hand) {
  if (!recipe(c?.label)?.foam || c.label.void || c.tainted || c.stale) return
  if (c.until <= now) return '茶底到期，重摇也不能用'
  const control = hand == null ? '左 Q 右 E' : hand ? '按 E' : '按 Q'
  const prefix = hand == null ? recipe(c.label).name + ' · ' : ''
  const left = foamLeft(c, now)
  if (!c.lid && recipe(c.label).lemon)
    return (
      prefix +
      (lemonHint(c) ||
        (recipe(c.label).fruit && !c.fruit
          ? '加一份西瓜'
          : recipe(c.label).fruit && melonHits(c) < 4
            ? '捣瓜还差 ' + (4 - melonHits(c)) + ' 下'
            : '茶 ' + recipe(c.label).tea + ' ml、糖一泵，封杯摇四下'))
    )
  if (!c.lid && recipe(c.label).pearls)
    return (
      prefix +
      (recipe(c.label).pearls === 2 ? '珍珠两勺' : '珍珠一勺') +
      '、茶 ' +
      recipe(c.label).tea +
      ' ml、奶 130 ml、糖一泵和冰，封杯摇八下'
    )
  if (!c.lid && recipe(c.label).milk)
    return prefix + '茶 220 ml、奶 130 ml、糖一泵和冰，贴签封杯摇八下'
  if (!c.lid && recipe(c.label).fruit)
    return prefix + '一份瓜捣四下，茶 260 ml、糖一泵和冰，封杯再摇'
  if (!c.lid) return prefix + '茶 330 ml、糖一泵和冰，封杯再摇'
  const mismatch = ingredientError(c, c.label)
  if (mismatch)
    return (
      mismatch +
      (canTopUp(c, c.label) ? ' · 封杯台 Shift 揭盖补料' : ' · 重新做一杯')
    )
  if (canRefresh(c, now))
    return '薄泡还剩 ' + Math.ceil(left) + ' 秒 · 可提前重摇，' + control
  if (left) return prefix + '泡沫还剩 ' + Math.ceil(left) + ' 秒，趁厚交杯'
  if (shakeGoal(c) === 8) {
    const count = shakeCount(c, now)
    return (
      (count < 4 ? '先摇匀茶奶 ' + count : '奶已匀，继续打泡 ' + (count - 4)) +
      '/4 · ' +
      control
    )
  }
  return (
    (c.foamUntil ? '泡沫落了，重新摇' : '封好再摇') +
    ' · ' +
    shakeCount(c, now) +
    '/4 · ' +
    control
  )
}
// A correction can add material, never subtract it. Adding pearls after
// floating tea would break the layers; blending a second time isn't supported.
export function canTopUp(c, o) {
  const r = recipe(o)
  if (
    brokenLayers(c) ||
    (r.layered && c.topTea > strayTea && (c.pearls || 0) < (r.pearls || 0))
  )
    return false
  if (
    c.blended &&
    (!r.blended ||
      (c.milk || 0) !== (r.milk || 0) ||
      (c.sugar || 0) !== (o.sugar || 0) ||
      Number(c.ice || 0) !== iceNeeded(o) ||
      c.tea < r.tea - r.tolerance - 1e-6)
  )
    return false
  if (!c.blended && r.blended && c.pearls) return false
  const corrected = {
    ...c,
    tea: Math.max(c.tea, r.tea - r.tolerance),
    black: c.tea ? c.black : r.black,
    ...(r.lemon && { lemon: true, juice: 2, zest: 2 }),
    fruit: c.fruit || r.fruit,
    hits: r.lemon && r.fruit ? 8 : 4,
    blended: r.blended,
    milk: c.milk || r.milk,
    sugar: Math.max(c.sugar || 0, o.sugar || 0),
    ice: Math.max(Number(c.ice || 0), iceNeeded(o)),
    pearls: Math.max(c.pearls || 0, r.pearls || 0),
  }
  return volume(corrected) <= 500 + 1e-6 && !ingredientError(corrected, o)
}
export function ingredientError(c, o) {
  if (c.tea && (c.mixedTea || !!c.black !== !!recipe(o).black))
    return c.mixedTea
      ? '红茶和茉莉串味了！'
      : recipe(o).black
        ? '点的红茶，怎么一股茉莉味？'
        : '点的茉莉，给我红茶？'
  if (c.burstPearls) return '珍珠都锤裂了，吸上来全是渣！'
  const r = recipe(o)
  if (!!c.lemon !== !!r.lemon) return r.lemon ? '说好的柠檬呢？' : '没点柠檬啊'
  if (c.lemon && !r.infusion && lemonHint(c)) return lemonHint(c)
  if (!!c.fruit !== !!r.fruit) return r.fruit ? '瓜呢？' : '我没点西瓜呀'
  if (!!r.blended !== !!c.blended)
    return r.blended ? '说好打绵的，怎么还有瓜块？' : '这杯怎么打成糊了？'
  if (r.fruit && melonHits(c) < 4) return '瓜得自己嚼？'
  if (Math.abs(c.tea - r.tea) > r.tolerance + 0.000001) return '茶量不对'
  if ((c.milk || 0) !== (r.milk || 0))
    return r.milk ? '鲜奶量不对' : '这杯不加奶'
  if ((c.sugar || 0) !== (o.sugar || 0)) return '糖量不对'
  if ((c.pearls || 0) !== (r.pearls || 0))
    return r.pearls === 2 && c.pearls === 1
      ? '说好双份珍珠，怎么才一勺？'
      : r.pearls
        ? '珍珠分量不对'
        : '多了珍珠'
  if (Number(c.ice || 0) !== iceNeeded(o))
    return !o.ice
      ? '说了去冰呀'
      : r.icePortions
        ? '冰沙要三份冰'
        : Number(c.ice) > 1
          ? '冰太多了'
          : '少了冰'
  return ''
}
// Compressed quality clock, not a food safety or temperature reading.
// Store heat on the cup in seconds of passive cooling above room temperature.
const fullHeat = 50,
  serviceHeat = 20,
  defaultSeconds = 5
export function heatDuration(line) {
  return recipe(line).heatSeconds ?? defaultSeconds
}
function heatRate(c) {
  return fullHeat / heatDuration(c.label)
}
export function infusionLeft(c) {
  const goal = recipe(c?.label)?.infusion
  return goal ? Math.max(0, goal - (c.infused ?? 0)) : 0
}
export function hotEnough(c, now) {
  if (infusionLeft(c) > 1e-8) return false
  return warmth(c, now) > serviceHeat + 1e-8
}
export function atTemperature(c, now) {
  return warmth(c, now) === fullHeat
}
export function warmth(c, now) {
  const heat = ((c?.coolAt ?? 0) - now) / (c?.lid ? 2 : 1)
  return heat >= fullHeat - 1e-8 ? fullHeat : heat < 1e-8 ? 0 : heat
}
// Preserve stored heat when changing the cooling rate. Reopening and
// immediately closing a cup cannot buy it another service window.
export function setLid(c, lid, now, side) {
  if (lid && side) {
    c.pressedLidAt = now
    c.lidSide = side
  } else {
    delete c.pressedLidAt
    delete c.lidSide
  }
  if (c.coolAt != null) c.coolAt = now + warmth(c, now) * (lid ? 2 : 1)
  if (!lid) delete c.film
  if (lid) delete c.peeledFilm
  c.lid = lid
}
export function warmSeconds(c, now) {
  if (infusionLeft(c) > 1e-8) return 0
  return Math.max(0, (warmth(c, now) - serviceHeat) * (c?.lid ? 2 : 1))
}
export function heating(c, now) {
  return (
    recipe(c?.label)?.hot &&
    !c.label.void &&
    !c.tainted &&
    !c.stale &&
    !c.lid &&
    !(c.until <= now) &&
    !ingredientError(c, c.label)
  )
}
export const wingPrice = 38
export const wings = [0, 2]
export function warmPad(c, now, dt) {
  if (dt > 0 && heating(c, now)) {
    const prior = warmth(c, now - dt)
    const charge = prior + dt * heatRate(c)
    c.coolAt = now + Math.min(fullHeat, charge)
    // Only count open time on the pad above the serving threshold.
    // Splitting frames or reheating a partially steeped cup preserves extraction.
    const required = recipe(c.label).infusion
    if (required) {
      const warming = Math.max(0, (serviceHeat - prior) / heatRate(c))
      c.infused = Math.min(
        required,
        (c.infused ?? 0) + Math.max(0, dt - warming),
      )
    }
    // The milk programme swirls the uncovered cup during warm-up.
    // Blending is permanent, even when the cup cools down.
    if (c.milk) c.heatMix = Math.min(1, (c.heatMix ?? 0) + dt / 3)
    return prior < fullHeat
  }
}
export function warmHint(c, now, pad = false) {
  const charge = warmth(c, now)
  if (pad && heating(c, now) && infusionLeft(c) > 1e-8) {
    const remaining =
      Math.max(0, (serviceHeat - charge) / heatRate(c)) + infusionLeft(c)
    return (
      '黄灯 · ' +
      (charge < serviceHeat ? '升温后热浸' : '柠檬热浸中') +
      '，还差 ' +
      Math.ceil(remaining - 1e-8) +
      ' 秒 · 敞口等绿灯'
    )
  }
  if (pad && heating(c, now))
    return charge >= fullHeat
      ? '绿灯 · 恒温中，取杯压盖'
      : (c.milk && c.heatMix < 1
          ? '黄灯 · 旋杯混奶，杯垫升温中，约 '
          : '黄灯 · 杯垫升温中，约 ') +
          Math.ceil((fullHeat - charge) / heatRate(c)) +
          ' 秒'
  const r = recipe(c?.label)
  if (!r?.hot && !charge) return ''
  if (c?.tainted || c?.stale || c?.label?.void || c?.until <= now) return ''
  if (!r?.hot) return '杯里还有热茶，等凉了再加料'
  if (r.infusion && infusionLeft(c) > 1e-8) {
    if (!c.lemon) return '热浸 · 加七片柠檬，不加冰、不捶'
    if (c.ice) return '暖浸不能加冰'
    if (c.tea < r.tea - r.tolerance) return (r.black ? '热浸 · 红壶接到 ' : '热浸 · 接茶到 ') + r.tea + ' ml'
    return '柠檬没浸透 · ' + (c.lid ? '揭盖后' : '') + '放回热垫'
  }
  const need = (r.pearls || 0) - (c.pearls || 0)
  if (need > 0)
    return (
      '热饮 · 还差珍珠 ' + need + ' 勺，' + (c.lid ? '揭盖补料' : '料齐才升温')
    )
  const mismatch = ingredientError(c, c.label)
  if (mismatch && c.tea >= r.tea - r.tolerance) return '未升温 · ' + mismatch
  if (hotEnough(c, now))
    return '热饮 · 余温约 ' + Math.ceil(warmSeconds(c, now) - 1e-8) + ' 秒'
  if (c?.lid) return '温度不够 · 揭盖后放回阀下'
  if (r.milk && !charge) {
    if (c.milk !== r.milk) return '暖奶茶 · 按签加奶 ' + r.milk + ' ml'
    if ((c.sugar || 0) !== (c.label.sugar || 0)) return '暖奶茶 · 核对杯签糖量'
    if (r.black && mismatch) return '暖奶茶 · 持杯到红壶接足 ' + r.tea + ' ml，别开茉莉阀'
    return mismatch
      ? '暖奶茶 · 接茶到 ' + r.tea + ' ml 后关阀'
      : '暖奶茶 · 敞口放热垫旋杯升温'
  }
  return charge ? '温度不够 · 放回阀下' : '热饮 · 接足纯茶关阀，留在垫上等绿灯'
}
export const weakInfusion = '柠檬没浸透 · 揭盖敞口放回热垫'
export const coldTea = '说好的热茶呢？揭盖放回阀下回温'
export const flatFoam = '泡沫呢？帮我再摇一下。'
export function errorFor(c, o, now = 0) {
  const mismatch = ingredientError(c, o)
  if (mismatch) return mismatch
  const r = recipe(o)
  if (r.infusion && (c.infused ?? 0) < r.infusion - 1e-8) return weakInfusion
  if (r.hot && !hotEnough(c, now)) return coldTea
  if (!r.hot && warmth(c, now) > 0) return '这杯还是热的'
  if (r.icePortions && !slushLeft(c, now)) return '冰沙化成水了，得重做'
  if (r.foam && !foamLeft(c, now)) return flatFoam
  if (r.layered)
    return stratified(c)
      ? ''
      : c.shakes
        ? '说好的雪线，怎么摇成奶茶了？'
        : c.pearlsThroughTea
          ? '珍珠最后倒的吧？茶和奶都搅一块儿了。'
          : '雪线呢？我要上面是茶，下面是奶。'
  if (r.hot && r.milk) return c.heatMix >= 1 ? '' : '奶没混匀，放回热垫'
  if (r.milk && !(c.shakes >= 4)) return '奶没摇匀'
  return ''
}
export const restTime = 6
export const coatInterval = 0.24
export function strainSeconds(p) {
  return p.left === 3 ? 1.2 : 1.8
}
export const pearlDeadline = (batch) => batch.end + restTime + 240
export const ladleTime = 0.42
export const traySize = 3
export const dipTime = 0.18
export const trayHeld = (s) => allHands(s).some((c) => c?.tool === '端珠盒')
export function carryPearls(s, id, h) {
  const t = s.kitchen.tray,
    hand = s.hands[h],
    spoon = s.hands[1 - h]
  if (id === '端珠盒') {
    if (hand?.tool === '端珠盒') {
      if (spoon?.drop) return '等勺子落稳'
      s.hands[h] = null
      return '珍珠盒放回架上'
    }
    if (hand || s.clean.hands[h]) return '用干净的空手端盒'
    if (trayHeld(s)) return '盒子已端走'
    if (!t?.left || t.stage !== 'ready' || t.landing) return trayInfo(s)
    if (spoon || s.clean.hands[1 - h]) return '双手洗净腾空，一手盒一手勺'
    const busy = scoopReason(s)
    if (busy) return busy
    s.hands[1 - h] = { tool: '珍珠勺', end: t.end, count: 0 }
    s.hands[h] = { tool: '端珠盒' }
    return '拿好勺了，端盒手按住扫过台面杯'
  }
  if (typeof id !== 'number') return '点台面杯，或点后场端盒牌放回'
  if (spoon?.drop) return '等勺子落稳'
  if (s.clean.hands.some(Boolean)) return '先洗手'
  if (spoon && spoon.tool !== '珍珠勺') return '另一手腾出来拿勺'
  if (spoon && spoon.end !== t.end) return '换锅先洗勺'
  if (!spoon) return '勺已送洗，放回盒再端起'
  if (spoon?.count) return scoopAction(s, 1 - h, id)
  if (t.stage !== 'ready' || !t.left || s.time >= pearlDeadline(t))
    return '点后场端盒牌放回，再洗盒'
  const error = catchError(s, s.slots[id])
  if (error) return error
  takePortion(t)
  s.hands[1 - h] = {
    tool: '珍珠勺',
    end: t.end,
    count: 1,
    drop: { pad: id, at: s.time + dipTime + reachTime, dip: true },
  }
  return '从盒里舀一勺'
}
export function trayInfo(s) {
  if (trayHeld(s)) return '盒子已端走'
  const t = s.kitchen.tray
  if (t?.landing) return '正在舀珍珠'
  if (!t) return '珍珠沥水拌糖后，空手按住分装，最多三勺'
  if (t.stage !== 'ready') return '点下方红牌洗盒'
  return (
    '盒余 ' +
    t.left +
    ' 勺 · ' +
    Math.ceil(pearlDeadline(t) - s.time) +
    ' 秒到期 · 持杯舀取'
  )
}
function trayBlock(t, end) {
  if (t?.landing) return '正在舀珍珠'
  if (t && t.stage !== 'ready') return '点下方红牌洗盒'
  if (t && t.end !== end) return '两锅别混，先用完旧料再洗盒'
  if (t?.left >= traySize) return '三勺满盒，先出杯'
}
export function scoopReason(s, forStaff = false) {
  if (!forStaff && s.staff?.task === '舀珍珠' && s.staff.progress > 0)
    return '阿满正在用勺，等他舀完珍珠'
  if (s.kitchen.tray?.landing) return '珍珠还在落盒，等分装勺落稳'
  if (s.hands.some((x) => x?.tool === '珍珠勺'))
    return '分装勺正在用，手持勺用完送洗'
  if (s.partner?.hands.some((x) => x?.tool === '珍珠勺'))
    return '搭档正在用勺，等搭档洗勺'
}
export function scoopBusy(s, forStaff = false) {
  return !!scoopReason(s, forStaff)
}
function takePortion(batch) {
  if (!--batch.left) batch.stage = 'dirty'
}
export function scoopAction(s, h, id) {
  const item = s.hands[h],
    p = s.kitchen.pot
  if (!item) {
    const busy = scoopReason(s)
    if (busy) return busy
    s.hands[h] = { tool: '珍珠勺', count: 1, end: p.end }
    takePortion(p)
    return '舀了一勺 · 点台面杯或珍珠盒'
  }
  if (item.drop) return '等勺子落稳'
  if (id === '清洗站') {
    losePearls(s.ledger, s.time >= pearlDeadline(item) ? 'staleSpoon' : 'spoon', item.count)
    s.hands[h] = null
    return '余料报废，珍珠勺洗净归位'
  }
  if (s.clean.hands[h]) return '先送洗珍珠勺'
  if (s.time >= pearlDeadline(item)) return '勺里残料过期，送清洗站'
  if (!item.count) {
    if (id !== '珍珠锅' || p.stage !== 'ready')
      return '空勺点锅再舀，或送清洗站'
    if (item.end !== p.end) return '换锅先洗勺'
    takePortion(p)
    item.count = 1
    return '又舀了一勺'
  }
  if (id === '珍珠盒') {
    if (trayHeld(s)) return trayInfo(s)
    const reason = trayBlock(s.kitchen.tray, item.end)
    if (reason) return reason
    const t = (s.kitchen.tray ??= { stage: 'ready', left: 0, end: item.end })
    t.left++
  } else {
    if (id === '手中落珠') {
      const hand = 1 - h
      if (s.clean.hands[hand]) return '接杯手要洗净'
      const cup = s.hands[hand]
      if (!cup || cup.tool) return '另一手拿敞口杯'
      const error = catchError(s, cup)
      if (error) return error
      if (
        s.time + reachTime + fallTime >=
        Math.min(cup.until ?? Infinity, pearlDeadline(item))
      )
        return '来不及落勺，原料快到期了'
      item.drop = { hand, at: s.time + reachTime }
      return '端稳杯子 · 翻勺'
    }
    if (typeof id !== 'number') return '点台面杯或珍珠盒，弃料去清洗站'
    const error = catchError(s, s.slots[id])
    if (error) return error
    item.drop = { pad: id, at: s.time + reachTime }
    return '伸勺 · 看准杯口'
  }
  item.count = 0
  return '落了一勺 · 再舀或送洗'
}
export const reachTime = 0.22,
  fallTime = 0.19
export function catchError(s, cup) {
  if (!cup || cup.tool) return '先摆好杯子'
  if (cup.lid) return '已封杯'
  if (cup.stale || cup.tainted || s.time >= cup.until) return '这杯得回收'
  if (warmth(cup, s.time)) return '热饮不能加料'
  if (volume(cup) + 45 > 500) return '杯子装不下了'
}
// Only one serving spoon per shop. Recheck the actual opening at both
// edges of free flight, including when a different cup catches the pearls.
export function progressDrop(s, item, obstructed) {
  const { pad, hand, at, air } = item.drop
  const owner = s.hands.includes(item) ? s : s.partner
  const cup = hand == null ? s.slots[pad] : owner.hands[hand]
  const blocked =
    obstructed || catchError(s, cup) || s.time >= pearlDeadline(item)
  if (!air) {
    if (blocked) delete item.drop
    else {
      item.count = 0
      item.drop = { ...item.drop, at: at + fallTime, air: true }
    }
    return
  }
  delete item.drop
  // The shared spoon has one landing, even if a client skipped its flight.
  s.pearlCue = {
    seq: (s.pearlCue?.seq ?? 0) + 1,
    day: s.day,
    at,
    missed: !!blocked,
    ...(hand == null ? { pad } : { seat: owner === s ? 0 : 1, hand }),
  }
  if (!blocked) addPearls(s, cup, item, at)
  else {
    if (hand == null) {
      const dirt = (s.clean.pearls ??= {})
      dirt[pad] = (dirt[pad] ?? 0) + 1
    }
    losePearls(s.ledger, 'missed', 1)
  }
}
function addPearls(s, c, batch, at) {
  tracePearls(s, c, batch)
  c.pearlCatch = { day: s.day, at, end: batch.end }
  // A scoop falling through an existing float mixes its tea into the base.
  if (c.topTea > strayTea) c.pearlsThroughTea = true
  delete c.topTea
  c.pearls = (c.pearls || 0) + 1
  c.until = Math.min(c.until ?? Infinity, pearlDeadline(batch))
}
export function pearlWarning(s, id) {
  if (id === '清洗站') {
    const h = s.hands.findIndex(c => c?.tool === '珍珠勺' && c.count && !c.drop)
    if (h < 0) return ''
    const item = s.hands[h]
    const usable = !s.clean.hands[h] && s.time < pearlDeadline(item)
    const box = usable && !trayHeld(s) && !trayBlock(s.kitchen.tray, item.end)
    return (h ? '右' : '左') + '手洗勺会弃 1 勺' + (box ? ' · 可先点珍珠盒' : '') + '\n'
  }
  if (id !== '清锅' && id !== '洗珍珠盒' && id !== '珍珠锅') return ''
  const pot = id !== '洗珍珠盒'
  const b = pot ? s.kitchen.pot : s.kitchen.tray
  if (!b?.left || b.landing || (!pot && trayHeld(s))) return ''
  if (id === '珍珠锅' && !['expired', 'clumped'].includes(b.stage)) return ''
  const loss = (pot ? '清锅' : '洗盒') + '会弃 ' + b.left + ' 勺'
  if (b.stage === 'clumped') return loss + ' · 结团了\n'
  if (b.stage === 'expired') return loss + ' · 已到期\n'
  if (b.stage !== 'ready') return loss + ' · 还没做好\n'
  const move = pot && !transferBlock(s) ? Math.min(b.left, traySize - (s.kitchen.tray?.left || 0)) : 0
  return loss + ' · 还剩 ' + Math.ceil(pearlDeadline(b) - s.time) + ' 秒' +
    (move ? ' · 空手点盒可移 ' + move + ' 勺，期限照旧' : '') + '\n'
}
export function transferBlock(s) {
  if (trayHeld(s)) return trayInfo(s)
  const { pot: p, tray: t } = s.kitchen
  const busy = scoopReason(s)
  if (busy) return busy
  if (p.stage !== 'ready') return '先把珍珠煮好，沥水拌糖'
  return trayBlock(t, p.end)
}
export function trayAction(s, c, id, h) {
  if (trayHeld(s)) return trayInfo(s)
  const k = s.kitchen,
    p = k.pot,
    t = k.tray
  if (t?.landing) return trayInfo(s)
  if (id === '洗珍珠盒') {
    if (
      s.staff?.task === '舀珍珠' &&
      s.staff.progress > 0 &&
      s.staff.target === '珍珠盒'
    )
      return '等阿满收勺再洗盒'
    if (c) return '先腾手洗盒'
    if (!t) return '盒子干净着呢'
    losePearls(s.ledger, t.stage === 'expired' ? 'staleTray' : 'tray', t.left)
    delete k.tray
    return '余料报废，盒子洗好了'
  }
  if (c) return t?.stage === 'ready' ? pour(s, c, id) : trayInfo(s)
  const reason = transferBlock(s)
  if (reason) return reason
  k.tray = {
    stage: 'ready',
    left: t?.left ?? 0,
    end: p.end,
    landing: s.time + ladleTime,
  }
  takePortion(p)
  s.hands[h] = { tool: '分装勺', count: 1 }
  return '从锅里舀一勺到盒里'
}
export function kitchen() {
  return { pot: { stage: 'empty', stirs: 0, left: 0 }, milk: 0, milkUntil: 0 }
}
export const stirrerPrice = 46,
  pearlLiftPrice = 32
export const boilSeconds = 12
export function potControl(s, id, h) {
  if (s.hands[h]) return '空手操作锅下开关'
  if (s.kitchen.pot.stage !== 'empty') return '先清锅，锅里还有料'
  if (id === '珍珠份量') {
    s.halfPot = !s.halfPot
    return potInfo(s)
  }
  if (id === '珍珠提篮器') {
    if (!s.stirrer) return '先装珍珠搅拌器'
    if (s.pearlLift) return '已装自动提篮器'
    if (s.money < pearlLiftPrice)
      return '自动提篮还差 ¥' + (pearlLiftPrice - s.money).toFixed(2)
    buyEquipment(s, '珍珠提篮器', pearlLiftPrice * 100)
    s.pearlLift = true
    return '自动提篮装好 · 出锅听两声高音'
  }
  if (s.pearlLift) return '自动搅拌、提篮和拌糖 · 还得自己清锅'
  if (s.stirrer) return '搅拌器已装 · 开锅后自动搅拌，焖好提篮，自动拌糖'
  if (s.money < stirrerPrice)
    return '搅拌器还差 ¥' + (stirrerPrice - s.money).toFixed(2)
  buyEquipment(s, '珍珠搅拌器', 100 * stirrerPrice)
  s.stirrer = true
  return '搅拌器装好 · 开锅就能走，响铃提篮，自动拌糖'
}
function raiseBasket(p, at) {
  p.stage = 'straining'
  p.strainedAt = at + strainSeconds(p)
  p.folds = 0
}
export function advancePot(s) {
  const t = s.kitchen.tray
  if (t?.landing && s.time >= t.landing) {
    t.left++
    for (const hands of [s.hands, s.partner?.hands]) {
      const h = hands?.findIndex((c) => c?.tool === '分装勺')
      if (h >= 0) hands[h] = null
    }
    delete t.landing
  }
  if (t?.stage === 'ready' && s.time >= pearlDeadline(t)) t.stage = 'expired'
  const p = s.kitchen.pot
  if (s.stirrer && p.stage === 'boiling') {
    const elapsed = s.time - (p.end - boilSeconds)
    const before = p.stirs
    p.stirs = Math.max(p.stirs, Math.min(3, Math.floor(elapsed + 1e-8)))
    potAction(s, '珍珠搅拌器', p.stirs - before)
  }
  if (p.stage === 'boiling' && s.time >= p.end) p.stage = 'rest'
  if (p.stage === 'rest' && s.time >= p.end + restTime)
    p.stage = p.stirs >= 3 ? 'drain' : 'clumped'
  // Anchor the motor to the end of the rest, even across a long frame.
  if (p.stage === 'drain' && s.stirrer && s.pearlLift) {
    raiseBasket(p, p.end + restTime)
    potAction(s, '珍珠提篮器')
  }
  if (p.stage === 'straining' && s.time + 1e-9 >= p.strainedAt)
    p.stage = 'coating'
  if (p.stage === 'coating' && s.stirrer) {
    const before = p.folds
    p.folds = Math.min(
      2,
      Math.floor((s.time - p.strainedAt + 1e-9) / coatInterval),
    )
    potAction(s, '珍珠搅拌器', p.folds - before)
    if (p.folds === 2) {
      p.stage = 'ready'
      markOpening(s, 'pearlReady', p.strainedAt + 2 * coatInterval)
    }
  }
  if (
    ['drain', 'straining', 'coating', 'ready'].includes(p.stage) &&
    s.time >= pearlDeadline(p)
  )
    p.stage = 'expired'
}
export function potInfo(s) {
  const p = s.kitchen.pot
  const cook = s.prepper?.active && s.prepper.potDuty && s.prepper
  switch (p.stage) {
    case 'empty': {
      const n = s.halfPot ? 1 : 2
      const price = 1.5 * Math.min(s.dry.consigned, n)
      return (
        dryShortage(s, n) ??
        (s.halfPot ? '半锅 3 份' : '整锅 6 份') +
          (price ? ' · 开煮扣 ¥' + price.toFixed(2) : ' · 已付货款') +
          ' · ' +
          waterHint(s, n)
      )
    }
    case 'boiling':
      return (
        '沸煮 ' +
        Math.ceil(p.end - s.time) +
        (p.stirs >= 3
          ? '秒 · 已搅开 '
          : s.stirrer
            ? '秒 · 自动搅拌 '
            : cook?.task === '搅开珍珠'
              ? '秒 · 小禾搅拌 '
              : '秒 · 长按搅拌 ') +
        Math.min(3, p.stirs) +
        '/3'
      )
    case 'rest':
      return (
        '焖制 ' +
        Math.ceil(p.end + restTime - s.time) +
        '秒' +
        (s.pearlLift ? ' · 到时自动提篮' : '')
      )
    case 'drain':
      return cook?.task === '提篮沥水'
        ? '小禾来提篮 · 给锅前留个位'
        : '空手点锅提篮 · 挂起沥水'
    case 'straining':
      return '沥水中 · ' + Math.ceil(p.strainedAt - s.time) + ' 秒 · 可以离手'
    case 'coating':
      return (
        (s.stirrer
          ? '自动拌糖 '
          : cook?.task === '珍珠拌糖'
            ? '小禾拌糖 '
            : '空手按住锅拌糖 ') +
        p.folds +
        '/2 · 随袋糖料'
      )
    case 'ready':
      return '珍珠 ' + p.left + ' 份 · 持杯加料，空手取勺'
    case 'clumped':
      return '没搅开，结团了 · 空手清锅'
    case 'expired':
      return '珍珠到期 · 空手清锅'
    case 'dirty':
      return '空手点锅清洗'
  }
}
export function preparePot(s, hand = 0) {
  const p = s.kitchen.pot
  switch (p.stage) {
    case 'empty':
      const litres = s.halfPot ? 1 : 2
      const shortage = dryShortage(s, litres) ?? drawWater(s, litres)
      if (shortage) return shortage
      useDry(s, litres)
      const flow = s.ledger.pearlFlow ??= { partial: true }
      flow.loaded = (flow.loaded || 0) + scoopsPerBag * litres
      Object.assign(p, {
        stage: 'boiling',
        stirs: 0,
        end: s.time + boilSeconds,
        left: scoopsPerBag * litres,
      })
      markOpening(s, 'pearlStart')
      if (s.pearlLift) return '自动锅启动 · 沥干拌好响两声'
      return s.stirrer ? '搅拌器已启动 · 焖好响铃' : '开煮了，按住锅搅三下再走'
    case 'boiling':
      if (s.stirrer || p.stirs >= 3) return potInfo(s)
      if (p.last != null && s.time - p.last < 0.2) return '继续搅拌'
      p.last = s.time
      p.stroke = { hand, seat: 0 }
      p.stirs++
      potAction(s)
      return p.stirs >= 3 ? '搅开了，可以去做别的' : '搅拌 ' + p.stirs + '/3'
    case 'drain':
      raiseBasket(p, s.time)
      potAction(s)
      return potInfo(s)
    case 'coating':
      if (s.stirrer || s.time - (p.foldAt ?? -1) < coatInterval - 1e-9)
        return potInfo(s)
      potAction(s)
      p.foldAt = s.time
      p.stroke = { hand, seat: 0 }
      if (++p.folds === 2) {
        p.stage = 'ready'
        markOpening(s, 'pearlReady')
      }
      return potInfo(s)
    case 'dirty':
    case 'clumped':
    case 'expired':
      discardPot(s)
      s.kitchen.pot = kitchen().pot
      return '锅洗好了'
    default:
      return potInfo(s)
  }
}
export const handPeriod = 0.22
export function handReady(s, c) {
  return s.time - (c.shakenAt ?? -1) + 1e-9 >= handPeriod
}
export function shakeStroke(c, now) {
  if (stratified(c)) c.milkBelow = true
  if (c.topTea) c.topTea = 0
  c.shakes = shakeCount(c, now) + 1
  if (foamBase(c) && c.shakes > shakeGoal(c) - 4) {
    c.frothedAt = now
    if (c.shakes === shakeGoal(c)) c.foamUntil = now + foamWindow
  }
}
export function pour(s, c, id, iceAt = s.time) {
  const k = s.kitchen,
    p = k.pot
  if (warmth(c, s.time)) return '热饮请直接封杯，不摇不加料'
  if (id === '摇匀') {
    if (recipe(c.label)?.hot) return '热饮不用摇，敞口放回阀下'
    if (!c.lid) return '先封杯再摇'
    if (c.lemon && lemonHint(c)) return '揭盖补料 · ' + lemonHint(c)
    if (recipe(c.label)?.foam && c.fruit && melonHits(c) < 4)
      return '瓜没捣碎 · 去封杯台按 Shift 揭盖补锤'
    if (!foamBase(c) && (!c.milk || !c.tea)) return '杯里要有茶和奶，或加冰糖茶'
    if (!handReady(s, c)) return '还在摇'
    const goal = shakeGoal(c)
    if (shakeCount(c, s.time) >= goal) {
      if (!canRefresh(c, s.time)) return '摇匀了'
      c.shakes = goal - 4
    }
    c.shakenAt = s.time
    shakeStroke(c, s.time)
    if (foamBase(c) && c.shakes === goal) return '泡沫起来了，趁厚送！'
    if (goal === 8 && c.shakes >= 4)
      return '奶已匀，继续打泡 ' + (c.shakes - 4) + '/4'
    if (recipe(c.label)?.layered) return '雪线摇散了！'
    return c.shakes >= 4 ? '摇匀了' : '摇茶 ' + c.shakes + '/4'
  }
  if (c.lid) return '已封杯'
  const amount = { 鲜奶: 130, 糖泵: 10, 珍珠锅: 45, 珍珠盒: 45, 加冰: scoopMl }[
    id
  ]
  if (volume(c) + amount > 500) return '杯子装不下了'
  if (id === '鲜奶') {
    if (!k.milk || s.time >= k.milkUntil) return '空手点鲜奶开新盒'
    if (k.milk < 130) return '余奶不足一份'
    c.milk = (c.milk || 0) + 130
    k.milk -= 130
    c.until = Math.min(c.until ?? Infinity, k.milkUntil)
    return '鲜奶 ' + c.milk + ' ml'
  }
  if (id === '糖泵') {
    if (tipMissing(s)) return tipHint(s)
    if (!s.syrup.left) return '糖泵空了 · 下架取整瓶换上'
    if (syrupExpired(s)) return '糖浆已过期 · 拿整瓶换下'
    recordDraw(s)
    s.clean.tip = 'dirty'
    c.sugar = (c.sugar || 0) + 1
    return '糖浆 ' + c.sugar + ' 泵'
  }
  if (id === '珍珠锅' || id === '珍珠盒') {
    const busy = scoopReason(s)
    if (busy) return busy
    const batch = id === '珍珠盒' ? k.tray : p
    if (batch?.stage !== 'ready' || batch.landing)
      return id === '珍珠盒' ? trayInfo(s) : potInfo(s)
    addPearls(s, c, batch, s.time)
    takePortion(batch)
    return '珍珠 ' + c.pearls + ' 勺'
  }
  const count = Number(c.ice || 0)
  if (count && (c.blended || count >= iceNeeded(c.label))) return '杯里已有冰'
  dateIce(c, s.time)
  ;(c.iceAt ??= []).push(iceAt)
  releaseIce(s, c, count)
  c.ice = count ? count + 1 : true
  return iceNeeded(c.label) > 1 ? '冰沙 · 加冰 ' + (count + 1) + '/3' : '加冰'
}
export function closeKitchen(s) {
  const k = s.kitchen
  emptyOpenMilk(s, 'closing')
  s.ledger.wastePearls ??= 0
  losePearls(s.ledger, 'closing', k.pot.left + (k.tray?.left || 0) + Number(!!k.tray?.landing))
  s.kitchen = kitchen()
}

export function itemFor(o, n) {
  if (
    !Number.isInteger(n) ||
    n < 1 ||
    n > o.qty ||
    o.handoffs?.some((b) => b.numbers.includes(n)) ||
    o.legacyPaid?.includes(n)
  )
    return
  return o.items ? o.items[n - 1] : o
}
function remainingGroups(o, format) {
  const groups = new Map()
  o.items.forEach((line, i) => {
    if (line.done) return
    const name = format(line)
    if (!groups.has(name)) groups.set(name, [])
    groups.get(name).push(i + 1)
  })
  return groups
}
export function cupRanges(ns) {
  const spans = []
  for (let i = 0; i < ns.length; i++) {
    const start = ns[i]
    while (ns[i + 1] === ns[i] + 1) i++
    spans.push(start === ns[i] ? String(start) : start + '–' + ns[i])
  }
  return spans.join('、')
}
export function partyLines(o) {
  if (schoolParty(o)) {
    const lines = []
    for (let i = 0; i < o.items.length; i += 20) {
      const batch = o.items.slice(i, i + 20)
      const remaining = batch.flatMap((line, j) =>
        line.done ? [] : [i + j + 1],
      )
      if (!remaining.length) continue
      lines.push(
        '#' +
          o.id +
          ' · 第' +
          (i / 20 + 1) +
          (o.event === '校庆' ? '摊 · ' : '队 · ') +
          description(batch[0]) +
          ' · 待交 ' +
          remaining.length +
          ' 杯 · ' +
          cupRanges(remaining) +
          ' 号',
      )
    }
    return lines
  }
  return Array.from(
    remainingGroups(o, description),
    ([name, numbers]) =>
      '#' + o.id + ' · ' + numbers.join('、') + ' 号 ' + name,
  )
}
export function orderLine(o) {
  if (o.noIce)
    return (
      '西瓜茉莉 ×' +
      o.left +
      ' · ' +
      (o.items[o.noIce - 1].done ? '余正常冰' : o.noIce + '号去冰')
    )
  if (o.items && o.qty > 4)
    return '接龙还差 ' + o.left + '/' + o.qty + ' 杯'
  if (!o.items) return description(o) + ' ×' + o.left
  if (o.items.every((i) => recipe(i) === recipe(o.items[0]))) {
    const groups = remainingGroups(o, (line) => sweetness(line) + iceText(line))
    return (
      '拼单 ' +
      o.left +
      '/' +
      o.qty +
      ' · ' +
      recipe(o.items[0]).name +
      '\n' +
      Array.from(
        groups,
        ([flavour, ns]) => ns.join('、') + '号' + flavour,
      ).join('  ')
    )
  }
  const groups = remainingGroups(o, (line) => recipe(line).name)
  if ([...groups.values()].some((ns) => ns.length > 1))
    return (
      '拼单 ' +
      o.left +
      '/' +
      o.qty +
      ' · ' +
      Array.from(groups, ([name, ns]) => ns.join('、') + '号' + name).join('  ')
    )
  return (
    '拼单 ' +
    o.left +
    '/' +
    o.qty +
    ' · ' +
    o.items
      .filter((i) => !i.done)
      .map((i) => recipe(i).name)
      .join('、')
  )
}
export function officeSet() {
  return [
    { drink: 'jasmine', ice: false, sugar: 0 },
    { drink: 'melon', ice: true, sugar: 0 },
    { drink: 'latte', ice: true, sugar: 1 },
    { drink: 'boba', ice: false, sugar: 2 },
  ]
}

import { returnDirty } from './ice-batches.js'
import { oldest, nextShelf } from './melon-lots.js'
import { act, tick } from './shop.js'
import { washSeconds, chopInterval } from './melon.js'
export function clearOldMelons(s) {
  for (
    let i = 0;
    i < 4 && Math.min(oldest(s, 'stock'), oldest(s, 'spare')) < s.day;
    i++
  ) {
    if (s.hands[0]) throw Error('先腾手清过期瓜')
    if (s.clean.hands[0]) act(s, '清洗站', 0)
    act(s, nextShelf(s), 0)
    act(s, '厨余桶', 0)
    act(s, '清洗站', 0)
  }
}
export function prepareFive(s, player) {
  clearOldMelons(s)
  if (s.prep.rinds === 4) {
    act(s, '清果皮', 0)
    act(s, '扎袋', 0)
    act(s, '厨余桶', 0)
    if (s.prep.rinds) act(s, '清果皮', 0)
  }
  if (s.clean.hands[0]) act(s, '清洗站', 0)
  if (!s.supply.stock) {
    if (s.supply.eta === null) act(s, '订瓜', 0)
    if (s.supply.eta !== null) {
      tick(s, s.supply.eta, player)
      act(s, '收货', 0)
      act(s, '取瓜', 0)
    }
  }
  act(s, '取瓜', 0)
  act(s, '洗瓜', 0)
  // The left hand is free during the automated rinse. Send the used
  // ladle to the independent side socket before starting the next batch.
  if (s.clean.scoop === 'dirty' && !s.melon && !s.hands[0]) {
    act(s, '加瓜', 0)
    act(s, '清洗站', 0)
  }
  tick(s, washSeconds, player)
  act(s, '洗瓜', 0)
  act(s, '切瓜', 0)
  for (let i = 0; i < 7; i++) {
    tick(s, chopInterval, player)
    act(s, '切瓜', 0)
  }
}

export function heatWater(s, litres = 3, player) {
  if (!s.boiler.on) act(s, '烧水机', 0)
  const wait = (litres - s.boiler.litres) * 2 - s.boiler.progress
  if (wait > 0) tick(s, wait, player)
}
export function resetStations(s, worker) {
  const use = worker?.use ?? ((id) => act(s, id, 0))
  const wait = worker?.wait ?? ((seconds) => tick(s, seconds))
  if (
    s.blender?.contact &&
    !s.blender.dirty &&
    !s.blender.mix &&
    !s.blender.cup
  )
    use('冲洗搅拌机')
  if (s.boiler.on) use('烧水机')
  if (s.prep.board) use('弃板瓜')
  if (s.prep.rinds) use('清果皮')
  if (s.clean.hands[0]) use('清洗站')
  if (s.leaves.spent) {
    use('取茶渣')
    use('倒掉')
    use('清洗站')
  }
  if (s.bin.peels || s.bin.tea) {
    use('扎袋')
    use('厨余桶')
    use('清洗站')
  }
  if (s.clean.tip === 'dirty') {
    use('糖泵')
    use('洗糖嘴')
    wait(2)
    use('洗糖嘴')
    use('糖泵')
  }
  if (returnDirty(s.ice)) use('洗退冰槽')
  if (s.ice.used) use('撤冰清洗')
  if (s.clean.scoop === 'dirty') {
    if (s.fruitDates[0] <= s.time) use('加瓜')
    use('加瓜')
    use('清洗站')
  }
  if (s.clean.rod) {
    use('捣棒')
    use('清洗站')
  }
  use('抹布')
  for (const id of ['切瓜', '暴锤', '茶阀']) {
    for (let i = 0; i < 20; i++) {
      if (s.clean.cloth === 12) use('清洗站')
      if (use(id) === '这里干净了') break
      wait(0.14)
    }
  }
  use('抹布')
  if (s.clean.hands[0]) use('清洗站')
  wait(
    Math.max(
      s.blender?.sanitizing ? s.blender.until - s.time : 0,
      s.leaves.rinse,
      s.clean.cycle,
      s.clean.scoopWash || 0,
      s.ice.wash || 0,
      s.ice.returnWash || 0,
    ),
  )
  if (s.blender?.contact && !s.blender.mix && !s.blender.cup && s.blender.until)
    wait(Math.max(0, s.blender.until - s.time))
  if (
    s.blender?.contact &&
    !s.blender.dirty &&
    !s.blender.mix &&
    !s.blender.cup
  ) {
    use('冲洗搅拌机')
    if (s.blender.sanitizing) wait(s.blender.until - s.time)
  }
  clearOldMelons(s)
}

export function finishPearls(s, hand = 0) {
  act(s, '珍珠锅', hand)
  tick(s, 1.8)
  if (s.stirrer) tick(s, 0.48)
  else {
    act(s, '珍珠锅', hand)
    tick(s, 0.25)
    act(s, '珍珠锅', hand)
  }
}

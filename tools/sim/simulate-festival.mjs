import { milkSugarBlock } from '../../src/paired-dose.js'
import { shareDairy } from '../../src/staff.js'
import { redPocket } from '../../src/packing.js'
import { earlyHandoff, tailAdvice } from '../../src/rush-bag.js'
import { operator } from './simulate-operator.mjs'
import assert from 'node:assert/strict'
import { runSports, reload, startShift } from './simulate-sports.mjs'
import { act, tick } from '../../src/shop.js'
import { heatWater, finishPearls, resetStations } from '../../src/simulate-prep.js'
import { doseEnd } from '../../src/counter-dose.js'
import { shake } from './simulate-foam.mjs'
import { syrupPlan } from '../../src/syrup.js'
import { recipe, scoopBusy } from '../../src/drinks.js'
import { teaLitres } from '../../src/tea-stock.js'

export function festivalMorning(confirm = true) {
  const s = runSports()
  if (confirm) act(s, '接校庆', 0)
  for (const id of ['上架jasmine', '上架latte', '清锅']) act(s, id, 0)
  resetStations(s)
  const message = act(s, '打烊', 0)
  assert.equal(s.phase, 'closed', message)
  act(s, '次日', 0)
  return reload(s)
}

export function runFestival(
  s = festivalMorning(),
  useTail = true,
  reach = null,
  alternate = false,
  bags = 'manual',
  rescue = null,
) {
  const walk = reach !== null
  const worker = walk
    ? operator(s, 1.54, undefined, reach, !!rescue?.physical, rescue?.physical)
    : null
  const use = (id, h = 0) => (worker ? worker.use(id, h) : act(s, id, h))
  function waitPickup(){
    pause(.1)
    if (rescue?.giveWay && s.staff?.task==='借过一下！' && s.staff.yieldKey) {
      const {target,yieldKey,yieldDistance}=s.staff
      rescue.onYield?.(s,worker.pose())
      if (worker.makeWay(s.staff)) rescue.giveWay.push([s.time,target,yieldKey,yieldDistance])
    }
  }
  const pause = (t) => {
    if (t > 0) worker ? worker.wait(t) : tick(s, t)
  }
  function callExchange(n) {
    use('加急换糖')
    assert.ok(s.syrup.delivery)
    rescue?.onExchange?.(s, n)
  }
  function collectSugar() {
    while (s.syrup.delivery?.at <= s.time) {
      const pair = rescue?.pairSugar && s.syrup.delivery.left >= 2 && !s.hands.some(Boolean)
      use(pair ? '双取白瓶' : '白糖瓶')
      use(pair ? '双瓶换糖' : '糖浆交接')
      assert.ok(s.hands[0]?.count)
      if (pair) assert.ok(s.hands[1]?.count)
      use(pair ? '双瓶归架' : '糖瓶架')
    }
  }
  function heatBatch(litres, number) {
    if (s.boiler.hold && s.boiler.litres < litres && rescue?.water) {
      rescue.onShort?.(s, number, litres)
      use(rescue.water === 'extra' ? '续烧一升' : rescue.water === 'pot' ? '补到三升' : '补水开关')
    }
    if (!rescue?.physical) return heatWater(s, litres)
    if (!s.boiler.on) use('烧水机')
    worker.until(() => s.boiler.litres >= litres, 12)
  }
  if (s.clean.tip === 'ready') {
    use('洗糖嘴')
    use('糖泵')
  }
  const teaCrew =
    s.prepper?.active && s.prepper.teaDuty && s.prepper.teaSupply && s.loader
  const staffMilk = s.prepper?.milkDuty && s.prepper.active
  let milkCases = 1
  const cook = s.prepper?.potDuty && s.prepper.active
  const delegated = s.prepper?.dryDuty && s.prepper.active
  const buysMilk = staffMilk && s.prepper.milkOrders
  if (!buysMilk) use('订奶')
  if (teaCrew) {
    if (!s.boiler.on) use('烧水机')
  } else use('订茶')
  if (!delegated) use('订干珠')
  if (bags === 'paid') use('订袋')
  let cases = rescue?.cupPlan?.cases || 0
  let packs = rescue?.cupPlan?.packs || 0
  if (cases) {
    use('订杯')
    cases--
  }
  if (!walk) pause(25)
  if (rescue?.reserveFolds) {
    use('整摞袋', 1)
    assert.equal(s.hands[1]?.count, 10)
  }
  const baseline = s.served
  if (s.phase === 'prep') startShift(s)
  const order = s.book.queue[0]
  assert.equal(order.qty, 100)
  if (rescue?.reserveFolds === 'load') {
    assert.equal(s.bagDock?.left, 20)
    use('撑袋架', 1)
    assert.equal(s.opener.left, 10)
  }
  let pots = 0,
    brews = 0
  const potCount = Math.ceil(
    order.items.reduce((n, l) => n + (recipe(l).pearls || 0), 0) / 6,
  )
  const sequence = order.items.map((_, i) => i + 1)
  for (let n = 1; n <= 100; n++) {
    const number = sequence[n - 1]
    const line = order.items[number - 1],
      r = recipe(line)
    const bay = alternate && Math.floor((n - 1) / 4) % 2 ? '乙位' : '甲位'
    let direct = rescue?.hand && n % 4 === 0 && earlyHandoff(s, s.bays[bay])
    if (direct) {
      rescue.observe?.(s, bay)
      use(bay, 1)
      use('出餐', 1)
      assert.equal(s.served, baseline + n - 1)
    }
    if (rescue?.cupPlan && !s.cupStock && (s.cupDock?.packs || packs)) {
      if (s.cupDock?.packs) {
        pause(s.cupDock.eta)
        use('收杯')
        if (!s.cupDock.packs && cases) {
          use('订杯', 1)
          cases--
        }
      } else {
        use('整包杯')
        packs--
      }
      assert.equal(s.hands[0]?.tool, '整包杯')
      use('取杯')
    }
    function stageCup() {
      if (!s.slots[1]) {
        use('取杯')
        use('标签机')
        use(1)
      }
      assert.equal(s.slots[1].label?.n, number)
    }
    if (rescue?.stageBeforeRefill === number) stageCup()
    rescue?.beforeTea?.(s, number)
    const drain =
      rescue?.drain &&
      tailAdvice(
        s,
        s.slots[1]?.label ??
          s.printer.roll.find((l) => l.id === order.id && l.n === number) ?? line,
      )
    if (teaCrew) {
      if (s.tea > 0 && s.tea < r.tea) {
        stageCup()
        use('茶阀')
        pause(s.tea / 80 + 0.01)
        assert.ok(!s.open)
      }
      const need = r.tea - (s.slots[1]?.tea ?? 0)
      for (let i = 0; i < 600 && s.tea < need - 1e-7; i++) pause(0.1)
      assert.ok(
        s.tea >= need - 1e-7,
        '等茶超时，第' + number + '杯 · ' + s.prepper.task,
      )
    } else if (s.tea < r.tea || drain) {
      if (useTail && s.tea > 0 && !drain) {
        stageCup()
        use('茶阀')
        pause(s.tea / 80 + 0.01)
        assert.ok(!s.open)
      }
      for (let i = 0; s.tea > 0 && i < 20; i++) {
        pause(0.1)
        use('排茶')
      }
      if (s.leaves.spent) {
        use('取茶渣')
        use('倒掉')
        use('清洗站')
        pause(2)
        use('扎袋')
        use('厨余桶')
        use('清洗站')
      }
      const remaining =
        sequence
          .slice(n - 1)
          .map((i) => order.items[i - 1])
          .reduce((sum, line) => sum + recipe(line).tea, 0) -
        (s.slots[1]?.tea || 0)
      const litres = useTail
        ? Math.min(
            walk && line.extraPearls ? 2 : 3,
            Math.ceil(remaining / 1000),
          )
        : 3
      for (let j = 0; teaLitres(s.leaves) < litres && j < 2; j++) {
        pause(s.leaves.eta)
        use('收茶')
        use('茶包')
        if (s.hands[0]) use('收茶')
        if (s.leaves.eta === null && remaining > teaLitres(s.leaves) * 1000)
          use('订茶')
      }
      heatBatch(litres, number)
      if (litres === 3) use('茶包')
      else for (let k = 0; k < litres; k++) use('小茶包')
      use('泡茶')
      pause(8)
      use('泡茶')
      assert.equal(
        s.tea,
        litres * 1000,
        JSON.stringify([n, s.leaves, s.hands, s.bin]),
      )
      brews++
    }
    if (n === 1 && rescue?.reserveFolds === 'return') {
      worker.until(() => s.opener.paid === 10, 35)
      use('整摞袋', 1)
      assert.equal(s.hands[1], null)
    }
    let pending = false
    if (!cook && r.pearls && !s.kitchen.pot.left) {
      if (pots) use('清锅')
      if (delegated && s.dry.count < 2) {
        for (let i = 0; i < 400 && s.dry.count < 2; i++) pause(0.1)
        assert.ok(
          s.dry.count >= 2,
          '等干珠超时，第' + number + '杯 · ' + s.prepper.task,
        )
      } else if (!s.dry.count) {
        pause(s.dry.eta)
        use('收干珠')
        use('干珠架')
        if (pots < potCount - 2 || (rescue?.rework && n + 6 <= order.qty))
          use('订干珠')
      }
      heatBatch(2, number)
      use('珍珠锅')
      for (let i = 0; !s.stirrer && i < 3; i++) {
        pause(0.25)
        use('珍珠锅')
      }
      if (rescue?.parallel || rescue?.mixBeforeLift) {
        rescue.onStirred?.(s)
        pending = true
      } else finishPot()
    }
    function finishPot(hand = 0) {
      if (s.pearlLift) {
        if (rescue?.physical)
          worker.until(() => s.kitchen.pot.stage === 'ready', 22)
        else pause(21)
      } else if (rescue?.physical) {
        worker.until(() => s.kitchen.pot.stage === 'drain', 20)
        use('珍珠锅', hand)
        pause(1.8)
        if (s.stirrer) pause(0.48)
        else {
          use('珍珠锅', hand)
          pause(0.25)
          use('珍珠锅', hand)
        }
      } else {
        pause(18)
        finishPearls(s, hand)
      }
      pots++
      assert.equal(s.kitchen.pot.left, 6)
      assert.equal(s.kitchen.pot.stage, 'ready')
    }
    if (r.milk && !s.kitchen.milk) {
      pause(s.dairy.eta)
      if (staffMilk) {
        for (
          let i = 0;
          i < (buysMilk ? 800 : 400) && !s.dairy.shelf.length;
          i++
        )
          pause(0.1)
        assert.ok(
          s.dairy.shelf.length,
          '等奶超时，第' + number + '杯 · ' + s.prepper.task,
        )
        if (
          !buysMilk &&
          milkCases < 5 &&
          !s.dairy.dock.length &&
          !s.prepper.hands.some((c) => c?.tool === '奶盒')
        ) {
          use('订奶')
          if (s.dairy.eta > 0) milkCases++
        }
      } else {
        use('收奶')
        use('奶架')
        if (!s.dairy.dock.length && n < 95) use('订奶')
      }
      use('鲜奶')
    }
    if (
      rescue?.finishCrew &&
      s.staff.openCartons &&
      line.sugar &&
      !s.syrup.left
    ) {
      for (
        let i = 0;
        i < 200 && !s.syrup.left && s.staff.hands.some(Boolean);
        i++
      )
        pause(0.1)
    }
    if (line.sugar && !s.syrup.left) {
      if (!s.syrup.full) {
        if (!s.syrup.delivery) callExchange(n)
        pause(s.syrup.delivery.at - s.time)
        collectSugar()
      }
      use('糖瓶架')
      use('糖泵')
      use('糖瓶架')
    }
    if (order.event === '撤场班组' && !rescue?.lateSugar) {
      const need = order.items
        .slice(n - 1)
        .reduce((total, l) => total + l.sugar, 0)
      const plan = syrupPlan(s, need)
      if (plan.first && plan.empty >= plan.first && !plan.inbound) callExchange(n)
      collectSugar()
    }
    if (!rescue?.finishCrew && walk && line.ice && !s.ice.bin) {
      use('制冰机')
      use('加冰')
    }
    if (
      ['front', 'paid'].includes(bags) &&
      (n === 1 || n === 41 || (n === 81 && rescue?.thirdSleeve))
    ) {
      use(bags === 'paid' && n < 81 ? '收袋' : '整摞袋', 1)
      use('撑袋架', 1)
      assert.equal(s.opener.left, 10)
    }
    if (
      !rescue?.finishCrew &&
      n % 4 === 1 &&
      (bags === 'manual' || !s.opener?.left)
    ) {
      use('打包袋', 1)
      use(bay, 1)
    }
    stageCup()
    use('茶阀')
    pause((r.tea - s.slots[1].tea - (rescue?.leadMl ?? 0)) / 80)
    if (s.open) use('茶阀')
    if (pending) {
      rescue.onStaged?.(s)
      if (!rescue.mixBeforeLift || rescue.teach) finishPot()
    }
    use(1)
    const taught =
      rescue?.finishCrew &&
      rescue.teach &&
      s.staff.portionDuty &&
      s.pearlLessons?.[r.pearls]
    if (taught && rescue.help) {
      for (let i = 0; i < 5; i++) {
        const help = shareDairy(s, s.hands[0], order)
        if (!help) break
        const field = help === '鲜奶' ? 'milk' : help === '糖泵' ? 'sugar' : 'pearls'
        const before = s.hands[0][field] ?? 0
        rescue.onHelp?.(s, help)
        if (rescue.reader && help === '鲜奶' && !milkSugarBlock(s, 0)) use('单杯奶糖')
        else use(rescue.reader && help === '糖泵' ? '读签头' : help)
        const cup = s.hands[0]
        if (cup.dose) pause(doseEnd(cup.nextDose ?? cup.dose) - s.time)
        // Amang can take the ladle while we walk. Leave the dose to
        // him and hand off the real, still unfinished cup.
        if (field === 'pearls' && !(cup[field] > before) && scoopBusy(s)) break
        assert.ok(cup[field] > before, help + number)
      }
    }
    if (!taught) {
      if (rescue?.reader && r.milk && !milkSugarBlock(s, 0)) {
        use('单杯奶糖')
      } else {
        if (r.milk) use('鲜奶')
        if (rescue?.reader && line.sugar) use('读签头')
        else for (let j = 0; j < line.sugar; j++) use('糖泵')
      }
      const cup = s.hands[0]
      if (cup?.dose) pause(doseEnd(cup.nextDose ?? cup.dose) - s.time)
      assert.ok(!cup?.dose)
      if (pending && rescue.mixBeforeLift && !rescue.teach) finishPot(1)
      for (let j = 0; j < r.pearls; j++) {
        if (cook) {
          for (let i = 0; i < 500 && s.kitchen.pot.stage !== 'ready'; i++)
            pause(0.1)
          assert.equal(
            s.kitchen.pot.stage,
            'ready',
            '第' + number + '杯，' + s.prepper.task,
          )
          pots = s.prepper.pots
        }
        use('珍珠锅')
      }
      if (rescue?.finishCrew && rescue.teach && r.pearls) {
        use('店员奶糖')
        assert.ok(s.pearlLessons?.[r.pearls])
      }
    }
    if (rescue?.finishCrew) {
      const pad = rescue.pickupPad?.(s, n) ?? (s.staff.nearTap ? 2 : 8)
      if (rescue.pipeline) {
        for (let i = 0; i < 600 && s.slots[pad]; i++) waitPickup()
        assert.ok(!s.slots[pad], '接杯垫仍占用 ' + number + ' ' + s.staff.task)
      }
      use(pad)
      assert.ok(!s.hands[0])
      if (rescue.pipeline && n < 100) continue
      const pendingCup = () =>
        n === 100 ? s.served !== baseline + n : !!s.slots[pad]
      for (let i = 0; i < 600 && pendingCup(); i++) waitPickup()
      assert.ok(!pendingCup(), '等接杯超时 ' + number + ' ' + s.staff.task)
      continue
    }
    if (line.ice) use(walk ? '加冰' : '制冰机')
    use('封杯')
    if (r.milk && rescue?.physical) {
      for (let j = 0; j < 4; j++) {
        pause(0.23)
        act(s, '摇匀', 0)
      }
    } else if (r.milk) shake(s)
    rescue?.beforePack?.(s, number)
    // The runner already delivered the other cups during our refill.
    if (
      rescue?.staff &&
      n % 4 === 0 &&
      !s.bays[bay] &&
      s.served === baseline + n - 1
    )
      direct = true
    const result = use(direct ? '出餐' : bay)
    assert.ok(!s.hands[0], JSON.stringify([n, result, s.hands[0]]))
    if (!direct && n % 4 === 0 && (!alternate || n === 100)) {
      pause(Math.max(0, order.pickupAt - s.time) + 3.01)
      if (rescue?.stopAtReject && s.bays[bay]?.problem)
        return { s, rejected: s.bays[bay].problem }
      if (rescue?.rework && redPocket(s, bay)) {
        rescue.observe?.(s, bay)
        const lost = []
        while (redPocket(s, bay)) {
          let hands = 0
          while (hands < 2 && redPocket(s, bay)) {
            const { action, number } = redPocket(s, bay)
            use(action, hands)
            assert.equal(s.hands[hands].label.n, number)
            lost.push(number)
            hands++
          }
          for (let h = 0; h < hands; h++) use('倒掉', h)
          for (let h = 0; h < hands; h++) use('清洗站', h)
        }
        // Reprints join the physical roll behind all outstanding tickets.
        sequence.splice(
          0,
          sequence.length,
          ...sequence.filter((i) => !lost.includes(i)),
          ...lost,
        )
        n -= lost.length
        if (!delegated && !s.dry.count && s.dry.eta === null) use('订干珠')
        assert.ok(s.bays[bay].cups.length)
        continue
      }
      assert.equal(
        s.served,
        baseline + n,
        JSON.stringify([s.bays[bay], s.book.reviews[0]]),
      )
    }
    if (n === 83 && !walk) s = reload(s)
  }
  if (cook) pots = s.prepper.pots
  if (teaCrew)
    brews = Object.values(s.ledger.baskets).reduce(
      (n, b) => n + b.manual + b.automatic,
      0,
    )
  const end = s.time
  rescue?.afterBatch?.(s, worker)
  use('清锅')
  resetStations(s, rescue?.physical ? worker : undefined)
  const msg = use('打烊')
  assert.equal(s.phase, 'closed', msg)
  return { s, pots, brews, end, work: worker?.stats() }
}

import test from 'node:test'
import assert from 'node:assert/strict'
import { act, fresh, restore, tick } from '../../src/shop.js'
import { makerHint, iceKey } from '../../src/counter-ice.js'
import { room, command } from '../../src/coop.js'
import { moveStation, moduleLocation } from '../../src/layout.js'
import { closingGuide } from '../../src/closing-guide.js'
import { cup } from '../../src/prep.js'
function start() {
  const s = fresh()
  s.money = 110
  s.ledger.opening = 11000
  s.ice.bin = 0
  act(s, iceKey, 0)
  return s
}
test('独立制冰，按实际落冰计费，满盒不囤进度，读档接着做', () => {
  let s = start()
  tick(s, 3.9)
  assert.equal(s.money, 22)
  s = restore(JSON.parse(JSON.stringify(s)))
  tick(s, 0.1)
  assert.equal(s.ice.bin, 1)
  tick(s, 300)
  assert.equal(s.ice.reserve, 24)
  assert.equal(s.ice.bin, 12)
  assert.equal(s.money, 21.88)
  assert.equal(s.ledger.madeIce, 12)
  s.hands[0] = cup()
  act(s, '加冰', 0)
  tick(s, 3.99)
  assert.equal(s.ice.bin, 11)
  tick(s, 0.01)
  assert.equal(s.ice.bin, 12)
  assert.equal(s.ledger.flows.前台制冰水电, -13)
})
test('搬起、偏离八厘米和提满桶均暂停，复位才续做', () => {
  const s = start()
  tick(s, 3)
  moveStation(s, '加冰')
  tick(s, 5)
  for (let i = 0; i < 2; i++) moveStation(s, '右一', 1)
  moveStation(s, '右一')
  tick(s, 8)
  assert.match(makerHint(s), /对准/)
  assert.equal(s.ice.bin, 0)
  moveStation(s, '加冰')
  moveStation(s, '右一', -1)
  moveStation(s, '右一')
  act(s, '制冰机', 0)
  tick(s, 9)
  assert.equal(s.ice.bin, 0)
  act(s, '制冰机', 0)
  tick(s, 1)
  assert.equal(s.ice.bin, 1)
  assert.equal(s.ice.reserve, 24)
})
test('未出冰亦须停机，撤冰清洗切断电源，隔日保留设备且不自动开机', () => {
  const s = start()
  assert.match(act(s, '打烊', 0), /制冰机/)
  assert.equal(closingGuide(s)[0], iceKey)
  tick(s, 8)
  act(s, '撤冰清洗', 0)
  assert.equal(s.ledger.wasteIce, 2)
  assert.match(act(s, iceKey, 0), /洗好/)
  tick(s, 10)
  assert.equal(s.ice.bin, 0)
  act(s, '打烊', 0)
  assert.equal(s.phase, 'closed')
  act(s, '次日', 0)
  assert.equal(s.maker.on, false)
  const prior = s.money
  act(s, iceKey, 0)
  assert.equal(s.money, prior)
  assert.equal(s.maker.on, true)
})
test('同屏双击只装一台，旧点击不把它关掉，后门无法遥控', () => {
  const s = room()
  const data = { id: iceKey, h: 0, station: moduleLocation(s, iceKey) }
  assert.match(command(s, 1, data), /需要/)
  s.money = 120
  s.positions[0].x = 0
  command(s, 1, data)
  assert.match(command(s, 0, data), /状态已变/)
  assert.equal(s.money, 32)
  assert.ok(s.maker.on)
  s.positions[0].z = 2.9
  assert.match(
    command(s, 0, { ...data, station: moduleLocation(s, iceKey) }),
    /太远/,
  )
})

test('定量只数本机落冰，小桶在途仍能补空位，搬台、满仓不扣余量，跨读档到数停机', () => {
  let s = start()
  act(s, '制冰加十', 0)
  act(s, '制冰加十', 1)
  tick(s, 5)
  assert.equal(s.maker.left, 19)
  act(s, '四份冰', 0)
  tick(s, 50)
  assert.equal(s.maker.left, 12)
  assert.equal(s.ice.bin, 8)
  assert.match(makerHint(s), /留桶位 4 份/)
  act(s, '加冰', 0)
  tick(s, 100)
  assert.equal(s.ice.bin, 12)
  assert.equal(s.maker.left, 12)
  act(s, '冰斗', 0)
  act(s, '加冰', 0)
  act(s, '冰斗', 0)
  moveStation(s, '加冰')
  tick(s, 10)
  assert.equal(s.maker.left, 12)
  moveStation(s, '右一')
  act(s, '制冰减十', 0)
  tick(s, 3)
  s = restore(structuredClone(s))
  tick(s, 30)
  assert.deepEqual(
    [s.maker.left, s.maker.on, s.ice.bin, s.ledger.madeIce],
    [0, false, 10, 10],
  )
  assert.equal(s.ledger.flows.前台制冰水电, -10)
  act(s, iceKey, 0)
  tick(s, 4)
  assert.equal(s.maker.left, undefined)
  assert.equal(s.ice.bin, 11)
})
test('停机可预设，暂停保留余量，清零后不自行开机，冲洗复位', () => {
  const s = start()
  act(s, iceKey, 0)
  act(s, '制冰加十', 0)
  tick(s, 8)
  assert.equal(s.ice.bin, 0)
  act(s, iceKey, 0)
  tick(s, 6)
  act(s, iceKey, 0)
  tick(s, 12)
  assert.equal(s.maker.left, 9)
  act(s, iceKey, 0)
  tick(s, 2)
  assert.equal(s.maker.left, 8)
  act(s, '制冰减十', 1)
  assert.equal(s.maker.on, false)
  act(s, '制冰加一', 1)
  tick(s, 10)
  assert.equal(s.maker.left, 1)
  act(s, '撤冰清洗', 1)
  assert.equal(s.maker.left, undefined)
})
test('两席旋钮共享余量，手里有杯、远处或迟到的调量不生效', () => {
  const s = room(start())
  s.positions[0].x = 0
  const turn = { id: '制冰加十', h: 0, station: moduleLocation(s, iceKey) }
  command(s, 0, turn)
  command(s, 1, turn)
  assert.equal(s.maker.left, 20)
  s.partner.hands[0] = cup()
  assert.match(command(s, 1, turn), /腾一只手/)
  s.positions[0].x = -3
  assert.match(command(s, 0, turn), /太远/)
  act(s, iceKey, 0)
  assert.match(command(s, 1, turn), /状态已变/)
  assert.equal(s.maker.left, 20)
})

test('搭档提四份时按实冰留位，完全化水才释放，滤水和入盒不重记', () => {
  const s = room(start())
  s.ice.bin = 6
  s.partner.hands[0] = {
    tool: '冰桶',
    count: 4,
    iceAt: [s.time - 110, s.time, s.time, s.time],
  }
  tick(s, 8)
  assert.equal(s.ice.bin, 8)
  assert.match(makerHint(s), /留桶位 4 份/)
  tick(s, 7)
  assert.equal(s.ice.bin, 9)
  assert.match(makerHint(s), /留桶位 3 份/)
  s.hands[0] = s.partner.hands[0]
  s.partner.hands[0] = null
  act(s, '加冰', 0)
  assert.equal(s.ice.bin, 12)
  assert.equal(s.ledger.madeIce, 3)
  assert.equal(s.ledger.wasteIce, 1)
  assert.equal(s.hands[0], null)
})

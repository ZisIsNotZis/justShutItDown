import { test } from 'node:test'
import assert from 'node:assert/strict'
import { room, command } from '../../src/coop.js'
import { tick } from '../../src/shop.js'
import { prepareFive, resetStations } from '../../src/simulate-prep.js'
function pair(s) {
  return [0, 1].map(
    (seat) =>
      (id, h = 0, move = false) =>
        command(s, seat, { id, h, move }),
  )
}
test('双人接力从开早到次日，共享库存、评价、日结，杯签交给搭档', () => {
  const s = room()
  const [a, b] = pair(s)
  b('烧水机')
  tick(s, 6)
  b('茶包')
  b('泡茶')
  prepareFive(s)
  tick(s, 5)
  b('泡茶')
  b('接单开关')
  a('取杯')
  tick(s, 0.22)
  a('标签机')
  a('加瓜')
  for (let i = 0; i < 4; i++) a('暴锤')
  a(1)
  b('茶阀')
  tick(s, 3.75)
  a('茶阀')
  b(1, 1)
  assert.equal(s.partner.hands[1].label.id, 1)
  assert.deepEqual(s.hands, [null, null])
  b('加冰', 1)
  b('封杯', 1)
  b('出餐', 1)
  b('接单开关')
  resetStations(s)
  b('打烊')
  assert.equal(s.phase, 'closed')
  assert.equal(s.history[0].closing, 2006)
  assert.equal(s.book.visits, 1)
  a('次日')
  assert.equal(s.day, 2)
  assert.equal(s.money, 20.06)
})
test('共用工具互斥，污染独立，打烊前检查搭档', () => {
  const s = room()
  const [a, b] = pair(s)
  b('捣棒')
  a('捣棒')
  assert.equal(s.hands[0], null)
  assert.match(a('打烊'), /捣棒/)
  b('捣棒')
  s.positions[1].x = 0
  b('取杯')
  b('倒掉')
  assert.deepEqual(s.clean.hands, [false, false])
  assert.deepEqual(s.partner.dirty, [true, false])
  a('取杯')
  assert.ok(s.hands[0])
  assert.match(a('打烊', 1), /洗手/)
  b('清洗站')
  assert.equal(s.partner.dirty[0], false)
})
test('第二席搬台不锁无关工位，第一席不能抢设备，断开后恢复原位', () => {
  const s = room()
  const [a, b] = pair(s)
  b('加冰', 0, true)
  a('取杯')
  assert.ok(s.hands[0])
  assert.match(a('加冰'), /搬台/)
  assert.match(a('后台', 1, true), /搬台/)
  assert.equal(s.moving, '加冰')
  const t = room(JSON.parse(JSON.stringify(s)))
  assert.equal(t.moving, null)
  assert.equal(t.layout.加冰, '右一')
  b('后台', 0, true)
  assert.equal(s.layout.加冰, '后台')
})
test('第二席持有的标签同步作废，不能隔店取杯', () => {
  const s = room()
  const [a, b] = pair(s)
  b('接单开关')
  b('接单开关')
  tick(s, 1)
  s.positions[1].x = -1.7
  b('标签机')
  s.positions[1].x = 0.65
  tick(s, 181)
  assert.equal(s.partner.hands[0].strip[0].void, true)
  assert.match(b(3, 1), /太远/)
})
test('只有搬台的人能横移，重开房间撤回预览', () => {
  const s = room()
  const cmd = { id: '右一', move: true, h: 0, slide: 1 }
  pair(s)[1]('加冰', 0, true)
  command(s, 1, cmd)
  command(s, 0, cmd)
  assert.equal(s.slide.cm, 4)
  assert.equal(room(JSON.parse(JSON.stringify(s))).slide, undefined)
  pair(s)[1]('右一', 0, true)
  assert.equal(s.offsets.加冰, 4)
})
test('横移改变可达边界，搬走后旧请求不能隔店拿杯或远程改落点', () => {
  const s = room(),
    [a, b] = pair(s)
  s.positions[1].x = 0.07
  a('取杯', 0, true)
  assert.match(a('后台', 0, true), /落点太远/)
  assert.match(
    command(s, 0, { id: '后台', move: true, slide: 1, h: 0 }),
    /落点太远/,
  )
  assert.equal(s.slide, undefined)
  for (let i = 0; i < 3; i++)
    command(s, 0, { id: '左二', move: true, slide: -1, h: 0 })
  a('左二', 0, true)
  assert.match(b('取杯'), /工位太远/)
  assert.equal(s.partner.hands[0], null)
  s.positions[1].x = -0.25
  b('取杯')
  assert.ok(s.partner.hands[0])
  a('取杯', 0, true)
  s.positions[0].x = 2
  a('后台', 0, true)
  assert.match(b('取杯', 1), /工位太远/)
  assert.match(b('取杯', 1, true), /工位太远/)
  assert.equal(s.moving, null)
})
test('冰台后移，旧位置不能触发挂架、清洗及单格舀冰', () => {
  const s = room(),
    [a, b] = pair(s)
  b('加冰', 0, true)
  b('后台', 0, true)
  for (const id of [
    '冰斗',
    '冰斗排水',
    '冰斗扩格',
    '撤冰清洗',
    '单格加冰',
    '加冰',
  ])
    assert.match(a(id), /工位太远/)
  s.positions[0].x = 1.5
  a('冰斗')
  assert.equal(s.hands[0].tool, '冰斗')
})
test('签机空轨推移，共享新位置，旧位置的取签请求失效', () => {
  const s = room()
  const slide = { id: '标签机', h: 0, move: true, station: '砧板侧' }
  assert.match(command(s, 1, slide), /太远/)
  assert.match(command(s, 0, slide), /杯架侧/)
  assert.match(command(s, 0, { ...slide, move: false }), /挪过/)
  const t = room(JSON.parse(JSON.stringify(s)))
  assert.ok(t.printerNear)
  const [a, b] = pair(t)
  a('取杯')
  assert.match(a('标签机', 0, true), /双手/)
  b('接单开关')
  tick(t, 1)
  t.positions[1].x = -1.7
  assert.match(b('标签机', 0, true), /取完/)
  assert.match(b('标签机'), /撕下/)
  assert.match(b('标签机', 1, true), /双手/)
})

test('同一格只改前后，搭档的旧取杯指令失效，后续取杯恢复', () => {
  const s = room()
  const grab = { id: '取杯', h: 0, station: '左二' }
  const move = { id: '取杯', move: true, h: 0 }
  const slide = { id: '左二', move: true, h: 0, foreAft: true, slide: -1 }
  command(s, 0, move)
  assert.match(command(s, 1, slide), /正搬台/)
  command(s, 0, slide)
  command(s, 0, { id: '左二', move: true, h: 0 })
  assert.equal(s.depths.取杯, -4)
  assert.match(command(s, 1, grab), /挪过/)
  s.positions[1].x = -1.65
  command(s, 1, { ...grab, station: '左二/-4' })
  assert.ok(s.partner.hands[0])
})

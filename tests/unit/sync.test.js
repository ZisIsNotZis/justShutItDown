import test from 'node:test'
import assert from 'node:assert/strict'
import { encoder, entryWait, merge } from '../../src/sync.js'
import { room, asSeat, command } from '../../src/coop.js'
test('重连快照清除旧字段，静止不发包，角色状态单独变化仍传达', () => {
  const send = encoder(),
    s = room(),
    view = { ghost: true }
  merge(view, JSON.parse(send(s, 1, '离线')))
  assert.equal(view.ghost, undefined)
  assert.equal(send(s, 1, '离线'), null)
  assert.deepEqual(JSON.parse(send(s, 1, '上工')).patch, {})
  s.history.push({ day: 1 })
  merge(view, JSON.parse(send(s, 1, '上工')))
  assert.deepEqual(view.history, s.history)
  delete s.wins
  const reset = JSON.parse(send(s, 1, '上工'))
  assert.ok(reset.s)
  merge(view, reset)
  assert.ok(!Object.hasOwn(view, 'wins'))
})
test('慢席位跳过中间帧后，两个视角仍恢复各自手持物、搬台与清洁状态', () => {
  const s = room(),
    views = [{}, {}],
    send = [encoder(), encoder()]
  function update(i) {
    asSeat(s, i, () => {
      const text = send[i](s, i, '上工')
      if (text) merge(views[i], JSON.parse(text))
      assert.deepEqual(views[i], JSON.parse(JSON.stringify(s)))
    })
  }
  update(0)
  update(1)
  command(s, 0, { id: '取杯', h: 0 })
  update(0)
  command(s, 0, { id: '倒掉', h: 0 })
  command(s, 1, { id: '封杯', move: true, h: 1 })
  update(0)
  command(s, 1, { id: '后台', move: true, h: 1 })
  command(s, 1, { id: '捣棒', h: 1 })
  update(0)
  update(1)
  assert.equal(views[1].hands[1].tool, '捣棒')
  assert.equal(views[1].partner.dirty[0], true)
})

import { trackPlaces, placeKey } from '../../src/occupancy.js'
import { cup } from '../../src/prep.js'
test('同一杯连续加料不换号，拿走放回、换成相同空杯都拒绝旧动作', () => {
  const s = room(),
    places = trackPlaces()
  s.slots[3] = cup()
  const revision = places.snapshot(s)[3]
  const data = { id: '分茶3', revision }
  s.slots[3].tea = 24
  assert.equal(places.changed(s, data), '')
  const old = s.slots[3]
  s.slots[3] = null
  places.snapshot(s)
  s.slots[3] = old
  assert.match(places.changed(s, data), /杯位变了/)
  const next = places.snapshot(s)[3]
  s.slots[3] = { ...old }
  for (const id of [3, '分茶3', '细倒3', '补位3']) {
    assert.equal(placeKey(id), 3)
    assert.match(places.changed(s, { id, revision: next }), /杯位变了/)
  }
  assert.equal(places.changed(s, { id: '加冰' }), '')
  assert.equal(s.revisions, undefined)
})
test('同一只袋可连续装杯，换袋或取件后迟到的点击不再提走下一袋', () => {
  const s = room(),
    places = trackPlaces()
  const bag = () => ({ tool: '打包袋', cups: [] })
  s.bays.甲位 = bag()
  const data = { id: '甲位', revision: places.snapshot(s).甲位 }
  s.bays.甲位.cups.push(cup())
  assert.equal(places.changed(s, data), '')
  s.bays.甲位 = bag()
  assert.match(places.changed(s, data), /取餐位变了/)
  assert.match(places.changed(s, { id: '乙位' }), /取餐位变了/)
})

test('同帧双手排杯加瓜只跟自己刚放的杯，隔席、拿起放回与换手都拦下', () => {
  const s = room(),
    places = trackPlaces(),
    mine = {},
    theirs = {}
  s.positions[0].x = s.positions[1].x = -1.8
  s.hands = [
    { tool: '五连杯', count: 1 },
    { tool: '瓜盆', count: 2, dates: [101, 160] },
  ]
  const revision = places.snapshot(s)[3]
  const place = { id: 3, revision, h: 0, expectedTool: '五连杯' }
  const fill = { id: 3, revision, h: 1, expectedTool: '瓜盆' }
  const use = (data, who = mine) =>
    places.apply(s, data, who, () => command(s, 0, data))
  use(place)
  assert.match(use(fill, theirs), /杯位变了/)
  assert.equal(s.slots[3].fruit, false)
  assert.equal(use(fill), '鲜瓜一份')
  assert.equal(s.slots[3].until, 101)
  use(fill)
  assert.equal(s.hands[1].count, 1)
  const empty = places.snapshot(s)[4]
  assert.match(use({ ...place, id: 4, revision: empty }), /工具已换/)
  assert.equal(s.slots[4], null)
  s.hands[0] = { tool: '五连杯', count: 1 }
  use({ ...place, id: 4, revision: empty })
  const c = s.slots[4]
  s.slots[4] = null
  const next = places.snapshot(s)[4]
  s.slots[4] = c
  for (const rev of [empty, next])
    assert.match(use({ ...fill, id: 4, revision: rev }), /杯位变了/)
  assert.equal(c.fruit, false)
})
test('同帧贴签只跟本席新杯，换杯后不耗签，末张后不误拿杯', () => {
  const s = room(),
    places = trackPlaces(),
    mine = {}
  s.positions[0].x = -1.8
  s.hands = [
    { tool: '五连杯', count: 2 },
    { tool: '标签', strip: [{ id: 1, n: 1, qty: 1 }], count: 1 },
  ]
  const use = (data, who = mine) =>
    places.apply(s, data, who, () => command(s, 0, data))
  for (const id of [3, 4]) {
    const revision = places.snapshot(s)[id]
    use({ id, h: 0, revision, expectedTool: '五连杯' })
    const stick = { id, h: 1, revision, expectedTool: '标签' }
    assert.match(use(stick, {}), /杯位变了/)
    if (id === 3) {
      const cup = s.slots[id]
      s.slots[id] = null
      places.snapshot(s)
      s.slots[id] = cup
      assert.match(use(stick), /杯位变了/)
      assert.equal(s.hands[1].count, 1)
    } else {
      use(stick)
      assert.equal(s.slots[id].label.n, 1)
      assert.match(use(stick), /工具已换/)
      assert.equal(s.hands[1], null)
    }
  }
})
test('搭档持杯连捣到第四锤截止，仍可松手后主动补锤', () => {
  const s = room()
  const c = (s.partner.hands[1] = { fruit: true, tea: 0, hits: 3, until: 90 })
  const tap = { id: '暴锤', h: 1 }
  command(s, 1, { ...tap, repeatStrike: true })
  assert.equal(c.hits, 4)
  c.topTea = 70
  assert.equal(command(s, 1, { ...tap, repeatStrike: true }), '连捣已停')
  assert.equal(c.topTea, 70)
  command(s, 1, tap)
  assert.equal(c.hits, 5)
  assert.equal(c.topTea, undefined)
})

import { tick } from '../../src/shop.js'
function sharedTap() {
  const s = room(),
    places = trackPlaces()
  s.tea = 2000
  s.teaDate = 120
  s.slots[1] = cup()
  function view(id = '茶阀') {
    return { id, h: 0, revision: places.snapshot(s)[placeKey(id)] }
  }
  function press(packet, seat = 0) {
    return places.apply(s, packet, seat, () => command(s, seat, packet))
  }
  return { s, press, view }
}
test('两人看同一帧开关阀，第二下不反向动作，流量变化不妨碍关阀', () => {
  const { s, press, view } = sharedTap()
  const start = view()
  press(start)
  assert.match(press(start, 1), /已开/)
  const close = view(),
    fine = view('小流量')
  tick(s, 1)
  press(fine, 1)
  assert.match(press(fine), /已收小/)
  tick(s, 1)
  assert.equal(s.slots[1].tea, 104)
  assert.equal(press(close), '关阀')
  assert.match(press(close, 1), /已关/)
  assert.match(press(start), /已关/)
  tick(s, 1)
  assert.equal(s.tea, 1896)
})
test('搭档换杯使旧开阀失效，开着时抽杯仍可及时止洒', () => {
  const { s, press, view } = sharedTap()
  const start = view()
  press(view(1), 1)
  press(view(1), 1)
  assert.match(press(start), /已关/)
  press(view())
  const close = view()
  press(view(1), 1)
  assert.equal(s.slots[1], null)
  tick(s, 0.25)
  assert.equal(press(close), '关阀')
  tick(s, 0.25)
  assert.equal(s.spill, 20)
})
test('定量出完自动停，网络迟到的关阀不重启下一轮', () => {
  const { s, press, view } = sharedTap()
  s.auto = true
  press(view())
  const close = view()
  tick(s, 4)
  assert.equal(s.open, false)
  assert.match(press(close, 1), /已关/)
  assert.equal(s.open, false)
  assert.equal(s.slots[1].tea, 300)
})

function rushTap(id = '茶阀') {
  const t = sharedTap()
  t.s.hands[0] = t.s.slots[1]
  t.s.slots[1] = null
  const put = { ...t.view(1), placementSequence: 7 }
  const pour = { ...t.view(id), afterPlacement: 7 }
  return { ...t, put, pour }
}
test('自己的放杯和开阀可从同一帧发出，只承认一次，支持细流和五连杯', () => {
  for (const id of ['茶阀', '小流量'])
    for (const stack of [false, true]) {
      const { s, press, put, pour } = rushTap(id)
      if (stack) {
        s.hands[0] = { tool: '五连杯', count: 5 }
        pour.h = 1
      }
      press(put)
      assert.match(press(pour, 1), /没接上/)
      assert.match(press({ ...pour, afterPlacement: 6 }), /没接上/)
      press(pour)
      assert.ok(s.open)
      assert.match(press(pour), /没接上/)
      tick(s, 1)
      assert.equal(s.slots[1].tea, id === '茶阀' ? 80 : 24)
      assert.equal(s.spill, 0)
    }
})
test('放杯失败、搭档取放原杯或开关过一次，迟到的连续开阀都不出茶', () => {
  for (const mode of ['失败', '取放', '开关', '改定量']) {
    const { s, press, view, put, pour } = rushTap()
    if (mode === '失败') s.hands[0] = null
    press(put)
    if (mode === '取放') {
      press(view(1), 1)
      press(view(1), 1)
    }
    if (mode === '开关') {
      press(view(), 1)
      press(view(), 1)
    }
    if (mode === '改定量') s.auto = true
    assert.match(press(pour), /没接上/)
    tick(s, 1)
    assert.equal(s.tea, 2000)
    assert.equal(s.open, false)
  }
})
test('连放带开仍要腾手，握着余下四杯的手不能拧阀', () => {
  const { s, press, put, pour } = rushTap()
  s.hands[0] = { tool: '五连杯', count: 5 }
  press(put)
  assert.equal(s.hands[0].count, 4)
  assert.match(press(pour), /放回架上/)
  assert.equal(s.open, false)
})

test('搭档取放只跟随变化帧，读档和重连不重演', () => {
  const send = encoder(),
    s = room(),
    view = {}
  const move = { id: '袋内取放', number: 100, slot: 3 }
  merge(view, JSON.parse(send(s, 0, '上工')))
  s.history.push({ day: 1 })
  const frame = JSON.parse(send(s, 0, '上工', move))
  assert.deepEqual(frame.peerMove, move)
  merge(view, frame)
  assert.ok(!('peerMove' in view))
  assert.equal(send(s, 0, '上工', move), null)
  s.history.push({ day: 2 })
  for (const encode of [send, encoder()])
    assert.equal(JSON.parse(encode(s, 0, '上工')).peerMove, undefined)
})
test('买壶、开关和取放共用壶座状态，流量变化允许关阀，旧点击不能反向开阀', () => {
  const { s, press, view } = sharedTap()
  const buy = view('大口阀')
  press(buy)
  assert.match(press(buy, 1), /已关/)
  assert.equal(s.jug.running, false)
  const open = view('大口阀')
  press(open)
  assert.match(press(open, 1), /已开/)
  const stop = view('大口阀')
  tick(s, 2)
  assert.match(press(stop, 1), /关阀/)
  assert.match(press(stop), /已关/)
  const stale = view('大口阀')
  const lift = view('壶座')
  press(lift)
  assert.match(press(stale, 1), /空了/)
  press(view('壶座'))
  assert.match(press(stale, 1), /已关/)
  assert.match(press(lift, 1), /已关/)
  tick(s, 1)
  assert.equal(s.jug.dock.tea, 500)
  assert.equal(s.tea, 1500)
})

test('定量阀停流只撤销余量，席位跳帧后交接不重复传整本日结', () => {
  const s = room(), view = {}, send = encoder(true)
  s.history = [{ day: 1, note: '留在首帧' }]
  s.open = true
  s.valveRemaining = 300
  s.slots[1] = cup()
  s.ledger.pairedTime = 0
  s.ledger.flows.售茶 = 700
  const next = () => {
    const frame = JSON.parse(send(s, 1, '上工'))
    merge(view, frame)
    assert.deepEqual(view, JSON.parse(JSON.stringify(s)))
    return frame
  }
  assert.ok(next().s)
  const old = view.slots
  s.slots[1].tea = 150
  s.valveRemaining = 150
  s.ledger.pairedTime += 1
  const mid = next()
  assert.equal(mid.updates.slots[1].tea, 150)
  assert.equal(old[1].tea, 0)
  assert.deepEqual(mid.updates.ledger, {pairedTime:1})
  s.slots[1].tea = 300
  s.partner.hands[1] = s.slots[1]
  s.slots[1] = null
  s.open = false
  delete s.valveRemaining
  s.ledger.flows.售茶 += 700
  const end = next()
  assert.deepEqual(end.removed,['valveRemaining'])
  assert.equal(end.updates.slots[1],null)
  assert.ok(!JSON.stringify(end).includes('留在首帧'))
  delete s.ledger.pairedTime
  assert.ok(next().patch.ledger)
  assert.equal(send(s,1,'上工'),null)
})

test('新席与旧席共用房间，只有主动声明支持的席位收局部更新',()=>{
  const s=room(), sends=[encoder(),encoder(true)], views=[{},{}]
  s.revisions={茶阀:1,小流量:1}
  s.ice.bin=10
  function both(){
    return sends.map((send,i)=>{
      const data=JSON.parse(send(s,i,'休息'))
      merge(views[i],data)
      assert.deepEqual(views[i],JSON.parse(JSON.stringify(s)))
      return data
    })
  }
  both()
  s.ice.bin=9
  s.revisions.茶阀++
  const [legacy,compact]=both()
  assert.equal(legacy.patch.ice.bin,9)
  assert.deepEqual(compact.updates,{ice:{bin:9},revisions:{茶阀:2}})
  delete s.revisions.小流量
  s.revisions.杯签感应=1
  s.slots.pop()
  s.ledger=undefined
  const [full,change]=both()
  assert.ok(full.s && !change.s)
  assert.deepEqual(change.removed,['ledger'])
  assert.ok(change.patch.slots && change.patch.revisions)
})

test('回执只推进本连接已发的帧，定时帧合并不影响换手、删字段和重连', async () => {
  const {worldStream,receiver} = await import('../../src/sync.js')
  const fast=worldStream(true,true,true), slow=worldStream(true,true,true)
  const old=worldStream(true,true,false), receive=receiver(), view={}
  const s=room()
  for(let i=1;i<=5;i++) {
    s.time=i
    const frame=JSON.parse(slow.encode(s,0,'上工'))
    assert.equal(frame.frame,i)
    receive(view,frame)
    assert.equal(slow.encode(s,0,'上工'),null)
    assert.equal(JSON.parse(old.encode(s,0,'上工')).frame,undefined)
  }
  for (const bad of [6,Infinity,0.5,-3,'5',null]) slow.acknowledge(bad)
  assert.ok(!slow.ready() && fast.ready() && old.ready())
  s.time=7
  delete s.tea
  s.hands[0]={tool:'冰桶',count:4}
  const immediate=JSON.parse(slow.encode(s,0,'上工',{h:0},true))
  assert.equal(immediate.frame,undefined)
  assert.deepEqual(immediate.peerMove,{h:0})
  receive(view,immediate)
  assert.deepEqual(view,JSON.parse(JSON.stringify(s)))
  slow.acknowledge(2)
  slow.acknowledge(1)
  assert.ok(slow.ready())
  const fresh=worldStream(true,true,true)
  fresh.acknowledge(6)
  assert.equal(JSON.parse(fresh.encode(s,0,'休息')).frame,1)
})

test('普通握手仍限八秒，长账单给未压缩传输留足时间，停在一分钟内', () => {
  assert.equal(entryWait(), 8000)
  assert.equal(entryWait(27320), 8000)
  assert.equal(entryWait(162000), 35000)
  assert.equal(entryWait(1e6), 60000)
})

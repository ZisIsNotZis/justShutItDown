import test from 'node:test'
import assert from 'node:assert/strict'
import { command, room } from '../../src/coop.js'
import { cleaningIntent } from '../../src/hygiene.js'

test('两人抢布、换洗再借，旧动作不能取走新布或误开茶阀', () => {
  const s = room()
  const packet = id => ({ id, h: 0, cleaningPass: cleaningIntent(s, id, 0) ?? null })
  const use = id => command(s, 0, packet(id))
  s.positions[0].x = 2.94
  const rack = packet('抹布')
  const bare = packet('清洗站')
  use('抹布')
  const back = packet('抹布')
  assert.match(command(s, 0, bare), /状态变了/)
  use('清洗站')
  assert.match(command(s, 0, back), /状态变了/)
  const stroke = packet('茶阀')
  use('抹布')
  s.positions[1].x = 2.94
  s.positions[0].x = 0
  assert.match(command(s, 1, rack), /状态变了/)
  s.tea = 500
  s.teaDate = 100
  assert.match(command(s, 0, stroke), /状态变了/)
  assert.ok(!s.open)
  use('茶阀')
  assert.ok(s.open)
})

test('蓝桶连点只拿一次，搭档取布不打断拖地，归桶再取后旧动作失效', () => {
  const s = room()
  s.positions[0].x = 2.94
  s.positions[1].x = 2.12
  const packet = id => ({ id, h: 0, cleaningPass: cleaningIntent(s, id, 0) ?? null })
  const bucket = packet('拖把')
  command(s, 0, bucket)
  assert.match(command(s, 0, bucket), /状态变了/)
  const back = packet('拖把')
  command(s, 1, { id: '抹布', h: 1, cleaningPass: cleaningIntent(s, '抹布', 1) })
  assert.equal(s.partner.hands[1]?.tool, '抹布')
  assert.match(command(s, 0, back), /归桶/)
  command(s, 0, packet('拖把'))
  assert.match(command(s, 0, back), /状态变了/)
  assert.equal(s.hands[0]?.tool, '拖把')
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { room, asSeat, command } from '../../src/coop.js'
import { takeShift } from '../../src/relief.js'
import { shiftDesk } from '../../src/shift-desk.js'

for (const seat of [0, 1]) {
  test('席位 ' + (seat + 1) + ' 接班记录不随归还工具改变，换天清除', () => {
    let s = room()
    const show = (i) => asSeat(s, i, () => shiftDesk(s, i, '休息'))
    const use = (id) => command(s, seat, { id, h: 0 })
    command(s, 1 - seat, { id: '捣棒', h: 0 })
    s.positions[seat].x = 0
    asSeat(s, seat, () => assert.equal(takeShift(s, seat), undefined))
    use('捣棒')
    s = room(JSON.parse(JSON.stringify(s)))
    assert.match(show(seat), /现在 · 双手空着.*\n.*你接手时，左手拿着捣棒/)
    assert.match(show(1 - seat), /搭档接手时，左手拿着捣棒/)
    use('打烊')
    assert.match(show(seat), /已打烊/)
    use('次日')
    assert.equal(s.day, 2)
    assert.doesNotMatch(show(seat), /接手时/)
  })
}

test('搭档正在搬台，休息席只看自己的手', () => {
  const s = room()
  s.moving = '封杯'
  s.mover = 1
  assert.match(shiftDesk(s, 0, '上工'), /走表.*\n现在 · 双手空着/)
})

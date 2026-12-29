import test from 'node:test'
import assert from 'node:assert/strict'
import { lookup } from '../../src/counter-help.js'
import { lessons } from '../../src/lessons.js'
test('总部查问题，能从工位名或多项线索找到对应操作', () => {
  for (const row of lookup(''))
    if (row.id) assert.ok(lessons.some((l) => l.id === row.id))
  for (const lesson of lessons)
    assert.ok(
      lookup(lesson.stations[0]).some((r) => r.film && r.id === lesson.id),
    )
  assert.equal(lookup('  贴错签  标签机 ')[0].id, 'label')
  assert.equal(lookup('ctrl 限流')[0].id, 'label')
  assert.match(lookup('保冷 西瓜')[0].detail, /Shift/)
  assert.equal(lookup('果蝇')[0].id, 'chop')
  assert.deepEqual(lookup('乌龙潜水艇'), [])
})

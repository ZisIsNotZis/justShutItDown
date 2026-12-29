import test from 'node:test'
import assert from 'node:assert/strict'
import { foldRows } from '../../src/paper.js'
import { menu, recipe } from '../../src/drinks.js'
test('折签只印订单要求，热饮不标去冰，绵瓜标后加，废签和封盖收起', () => {
  assert.deepEqual(foldRows({ drink: 'hotPearl', ice: false }), [
    ['热饮', '双珠'],
  ])
  assert.deepEqual(
    foldRows({ drink: 'pearlVelvet', ice: true, extraPearls: true }),
    [['西瓜', '鲜奶'], ['后双珠']],
  )
  assert.deepEqual(foldRows({ drink: 'boba', ice: false }), [
    ['去冰', '鲜奶'],
    ['珠'],
  ])
  assert.deepEqual(foldRows({ drink: 'melon', void: true }), [])
  assert.deepEqual(foldRows({ drink: 'melon' }, true), [])
  for (const drink of Object.keys(menu))
    for (const ice of [true, false])
      for (const extraPearls of [true, false]) {
        const label = { drink, ice, extraPearls }
        const r = recipe(label)
        const rows = foldRows(label)
        assert.ok(rows.length <= 2 && rows.every((row) => row.length <= 2))
        const text = rows.flat().join('')
        assert.equal(text.includes('瓜'), !!r.fruit)
        assert.equal(text.includes('红茶'), !!r.black)
        assert.equal(text.includes('奶'), !!r.milk)
        assert.equal(text.includes('双珠'), r.pearls === 2)
        assert.equal(text.includes('珠'), !!r.pearls)
        assert.equal(text.includes('去冰'), !ice && !r.hot)
      }
})

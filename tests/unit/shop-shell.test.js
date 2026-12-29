import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { fixedBlocks } from '../../src/shop-shell.js'

test('fixed cabinet run retains separate colours and world bounds', () => {
  const scene = new T.Scene()
  const run = fixedBlocks(scene, (box) => {
    box(-3, 1, 0, 2, 2, 1, 0xfff0cf)
    box(2, 0.5, 0, 1, 1, 0.5, 0x096557)
  })
  assert.equal(scene.children.length, 1)
  assert.equal(run.count, 2)
  const color = new T.Color()
  run.getColorAt(0, color)
  assert.equal(color.getHex(), 0xfff0cf)
  run.getColorAt(1, color)
  assert.equal(color.getHex(), 0x096557)
  run.computeBoundingBox()
  assert.deepEqual(run.boundingBox.min.toArray(), [-4, 0, -0.5])
  assert.deepEqual(run.boundingBox.max.toArray(), [2.5, 2, 0.5])
  assert.ok(run.boundingSphere.containsPoint(new T.Vector3(-4, 2, 0.5)))
  assert.throws(
    () => fixedBlocks(scene, (box) => box(0, 0, 0, 1, 1, 1, 0, '茶阀')),
    /targets/,
  )
})

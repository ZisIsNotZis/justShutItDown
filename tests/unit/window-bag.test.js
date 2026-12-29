import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { passBag, transferTime, walkDelay } from '../../src/takeaway.js'

test('窗口交袋从左右手提梁出发，越过窗台后才落入收袋人的手', () => {
  for (const side of [-1, 1]) {
    for (const scale of [0.935, 1, 1.02]) {
      const grip = new T.Group()
      grip.position.set(3.41, 1.32, -1.14)
      grip.scale.setScalar(scale)
      grip.rotation.y = -0.33
      const bag = new T.Group()
      grip.add(bag)
      const origin = new T.Vector3(3.58 + side * 0.353, 1.28, 0.75)
      for (let i = 0; i <= 60; i++) {
        passBag(grip, bag, null, transferTime * i / 60, origin)
        const top = bag.getWorldPosition(new T.Vector3())
        const base = bag.localToWorld(new T.Vector3(0, -0.453, 0))
        if (!i) assert.ok(top.distanceTo(origin) < 1e-8)
        if (base.z <= 0.55 && base.z >= -0.98) assert.ok(base.y > 0.945)
        if (i === 60) assert.ok(top.distanceTo(grip.position) < 1e-8)
      }
    }
  }
  assert.ok(walkDelay({bag: 2, atWindow: true}) > transferTime)
})

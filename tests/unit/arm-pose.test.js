import test from 'node:test'
import assert from 'node:assert/strict'
import { Object3D, Vector3 } from 'three'
import { armPose } from '../../src/arm-pose.js'

test('左右手从垂下到前伸、举杯，肘部连续，正常够取范围保持两段臂长', () => {
  for (const side of [-1, 1]) {
    const upper = new Object3D(),
      lower = new Object3D()
    const pose = armPose(side, upper, lower)
    const shoulder = new Vector3(side * 0.236, 1.407, 0)
    for (const d of [0.2, 0.35, 0.54, 0.55, 0.85]) {
      let last
      for (let i = -90; i <= 65; i++) {
        const a = (i * Math.PI) / 180
        const wrist = new Vector3(0, d * Math.sin(a), -d * Math.cos(a)).add(
          shoulder,
        )
        const elbow = pose(wrist)
        assert.ok(elbow.x * side > 0.236)
        if (last) assert.ok(last.distanceTo(elbow) < 0.009)
        last = elbow.clone()
        if (d < 0.547) {
          assert.ok(Math.abs(upper.scale.y - 1) < 1e-8)
          assert.ok(Math.abs(lower.scale.z - 1) < 1e-8)
        }
        assert.ok(
          lower.localToWorld(new Vector3(0, 0, -0.145)).distanceTo(wrist) <
            1e-8,
        )
      }
    }
  }
})

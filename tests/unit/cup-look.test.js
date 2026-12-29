import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { fresh } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
import { cupLook, liftCup, seenCup } from '../../src/cup-look.js'
import { heldCupHints } from '../../src/held-cups.js'

test('举杯抬腕不重叠，签朝外，三种画幅都保留杯底、杯口和准星', () => {
  for (const aspect of [1, 1200 / 760, 2]) {
    const cam = new T.PerspectiveCamera(70, aspect, 0.01, 50)
    for (const h of [0, 1]) {
      const side = h ? 1 : -1
      for (let frame = 0; frame <= 10; frame++) {
        const g = new T.Group()
        g.position.set(0.23 * side, -0.31, -0.58)
        liftCup(g, h, frame / 10, aspect)
        assert.ok(g.position.x * side > 0.15)
        if (frame < 10) continue
        const tag = g.localToWorld(new T.Vector3(0, 0.066, 0.101))
        assert.ok(side * tag.x > side * g.position.x)
        for (const y of [0, 0.3]) {
          for (let i = 0; i < 32; i++) {
            const a = (i * Math.PI) / 16
            const screen = g
              .localToWorld(
                new T.Vector3(0.1 * Math.sin(a), y, 0.1 * Math.cos(a)),
              )
              .project(cam)
            assert.ok(side * screen.x > 0.04 && side * screen.x < 1)
            assert.ok(Math.abs(screen.y) < 0.73)
          }
        }
      }
    }
  }
})
test('放杯、交接、落珠、接料和分茶期间不抢手，松开归位', () => {
  const s = fresh()
  const c = cup()
  s.hands[1] = c
  assert.equal(cupLook(s, 0, 0.1, true, false), 0.4)
  assert.equal(cupLook(s, 1, 0.2, false, false), 0)
  assert.equal(cupLook(s, 1, 0.01, true, true), 0)
  for (const k of ['dose', 'drop', 'atBlender']) {
    c[k] = true
    assert.equal(cupLook(s, 1, 0.01, true, false), 0)
    delete c[k]
  }
  s.offer = { hand: 1 }
  assert.equal(cupLook(s, 1, 0.1, true, false), 0)
})
test('双手按实物读珠，不把锤柠檬算成捣瓜，留住临期提醒', () => {
  const s = fresh()
  const a = {
    ...cup(),
    label: { id: 1, n: 1, drink: 'boba', extraPearls: true },
    pearls: 1,
    until: 4,
  }
  const b = { ...cup(), fruit: true, hits: 4, juice: 2, zest: 2, lemon: true }
  s.hands = [a, b]
  const lines = heldCupHints(s, null, true).lines
  assert.match(lines[0], /整珠 1 勺.*签要 2 勺.*余期 4 秒/)
  assert.match(lines[1], /还有瓜块/)
  a.burstPearls = true
  assert.match(heldCupHints(s).lines[0], /锤裂/)
  assert.doesNotMatch(seenCup(s, a, 0), /整珠/)
  s.time = 5
  assert.match(heldCupHints(s, null, true).lines[0], /回收/)
})

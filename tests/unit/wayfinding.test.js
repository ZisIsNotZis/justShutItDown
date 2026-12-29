import { fitClock, fitColumn, fitPanel } from '../../src/panel-fit.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { approachKey, waypoint, glance, reachableFace, orient } from '../../src/wayfinding.js'
const cam = new T.PerspectiveCamera(70, 16 / 9, 0.01, 50)
cam.rotation.order = 'YXZ'
const board = new T.Mesh(new T.PlaneGeometry(0.36, 0.15))
const frame = () => waypoint(board, cam, 1280, 720)
test('侧后方转向跟着视角走，抬头不改变左右，转身后框住同一块牌', () => {
  board.position.set(-1, -0.5, 1)
  cam.rotation.set(-0.8, 0, 0)
  assert.equal(frame().turn, 'left')
  board.position.x = 1
  assert.equal(frame().turn, 'right')
  cam.rotation.set(-0.35, -Math.PI, 0)
  const p = frame()
  assert.ok(!p.turn && !p.arrow && p.x < 50)
  cam.rotation.set(0, 0, 0)
})
test('目标跟随挪动和缩放的工位，屏外箭头和实际伸手距离独立', () => {
  const station = new T.Group()
  station.add(board)
  board.position.set(0, 0, 0)
  station.position.z = -2
  const p = frame()
  assert.equal(p.far, false)
  assert.equal(p.x, 50)
  assert.equal(p.y, 50)
  station.scale.x = 2
  const wider = frame()
  assert.ok(wider.width > p.width * 1.7)
  station.position.z = -2.11
  assert.ok(frame().far)
  station.position.y = -3
  assert.equal(frame().arrow, '▼')
  station.position.y = 3
  assert.equal(frame().arrow, '▲')
  station.position.set(4, 0, -1)
  assert.equal(frame().arrow, '▶')
})
test('只避让实际压住目标的面板，移开目标后不再避让', () => {
  const card = { x: 26, y: 94, width: 220, height: 72 }
  const sign = { x: 80, y: 88, width: 90, height: 40 }
  assert.equal(fitColumn(card, [sign], 720), 133)
  assert.equal(fitColumn(card, [{ ...sign, x: 490 }], 720), 94)
  assert.equal(fitColumn(card, [], 720), 94)
  const info = { x: 26, y: 9, width: 480, height: 36 }
  const tips = { x: 415, y: 598, width: 450, height: 100 }
  assert.ok(fitColumn(info, [{ ...sign, x: 380, y: 20 }], 720) > 60)
  assert.ok(fitColumn(tips, [{ ...sign, x: 690, y: 630 }], 720) < 530)
})
test('窄屏两行状态和目标框同时占位，跟单卡保留间距，准星优先露出', () => {
  const card = { x: 13, y: 47, width: 220, height: 69 }
  const info = { x: 13, y: 4, width: 300, height: 50 }
  const sign = { x: 100, y: 108, width: 90, height: 40 }
  assert.equal(fitColumn(card, [info], 360), 59)
  assert.equal(fitColumn(card, [info, sign], 360), 153)
  const cross = { x: 155, y: 120, width: 20, height: 20, priority: 1000 }
  const y = fitColumn(card, [info, sign, cross], 215)
  assert.ok(y + card.height <= cross.y - 5 || y >= cross.y + cross.height + 5)
})
test('跟单转头走最短角，平滑停在原目标，不移动身体或跟踪下一张签', () => {
  const eye = new T.PerspectiveCamera()
  eye.rotation.set(-0.4, Math.PI - 0.1, 0, 'YXZ')
  const sign = new T.Mesh(new T.PlaneGeometry(0.3, 0.12))
  new T.Group().add(sign)
  sign.position.set(0.6, 0.2, 1.5)
  sign.userData.id = '打包袋'
  const target = sign.position.clone().normalize()
  const ray = new T.Raycaster()
  const run = glance(eye, sign, ray, () => sign.userData.id)
  assert.ok(ray.ray.direction.distanceTo(target) < 1e-8)
  assert.equal(run(0.04), false)
  assert.ok(eye.rotation.y > Math.PI - 0.1)
  sign.position.x = -1
  assert.equal(run(0.3), true)
  assert.ok(eye.getWorldDirection(new T.Vector3()).distanceTo(target) < 1e-8)
  assert.equal(eye.position.length(), 0)
})
test('远处、背后、被遮挡、隐藏的工位都不会转头', () => {
  const eye = new T.PerspectiveCamera()
  const sign = new T.Mesh(new T.PlaneGeometry(0.3, 0.12))
  new T.Group().add(sign)
  sign.userData.id = 0
  const focus = (hit = 0) => glance(eye, sign, new T.Raycaster(), () => hit)
  sign.position.z = -2.11
  assert.equal(focus(), undefined)
  sign.position.z = 1
  assert.equal(focus(), undefined)
  sign.position.z = -1
  assert.equal(focus('取杯'), undefined)
  assert.ok(focus())
  sign.parent.visible = false
  assert.equal(focus(), undefined)
})
test('接近工位按朝向选键，靠柜台侧移，斜向保留仍有效的按键', () => {
  const camera = new T.PerspectiveCamera()
  camera.position.set(0, 1.57, 1.54)
  assert.equal(approachKey(camera, { x: 3, z: 0 }), 'D')
  assert.equal(approachKey(camera, { x: -3, z: 0 }), 'A')
  assert.equal(approachKey(camera, { x: 0, z: 0 }), 'W')
  camera.rotation.y = Math.PI
  assert.equal(approachKey(camera, { x: -3, z: 3 }), 'D')
  assert.equal(approachKey(camera, { x: 3, z: 3 }), 'A')
  assert.equal(approachKey(camera, { x: 1.5, z: 3.1 }, 'A'), 'A')
  camera.position.z = 2.59
  assert.equal(approachKey(camera, { x: 0.5, z: 3.5 }, 'W'), 'A')
  camera.rotation.y = -Math.PI / 2
  assert.equal(approachKey(camera, { x: 4, z: 2.59 }), 'W')
})
test('牌中央被挡住时只转向能点中同一块牌的可见部分', () => {
  const eye = new T.PerspectiveCamera()
  const sign = new T.Mesh(new T.PlaneGeometry(0.36, 0.16))
  new T.Group().add(sign)
  sign.position.z = -1
  sign.userData.id = '烧水机'
  const probe = new T.Raycaster()
  const run = glance(eye, sign, probe, (r) =>
    r.ray.direction.x > 0.08 ? '烧水机' : '茶桶',
  )
  assert.ok(run)
  run(0.4)
  const direction = eye.getWorldDirection(new T.Vector3())
  assert.ok(direction.x > 0.08 && direction.x < 0.18)
})
test('首杯卖完时绿屏占住左上，只有左列放不下才把小抄移向右侧', () => {
  const full = [
    { x: 45, y: 38, width: 255, height: 123 },
    { x: 13, y: 195, width: 300, height: 47 },
    { x: 199, y: 300, width: 242, height: 50 },
    { x: 418, y: 11, width: 209, height: 56 },
  ]
  const card = { x: 13, y: 47, width: 230, height: 69 }
  assert.deepEqual(fitPanel(card, full, 640, 360, true), { x: 397, y: 72 })
  assert.deepEqual(fitPanel(card, full.slice(1), 640, 360, true), {
    x: 13,
    y: 47,
  })
})
test('隔着邻牌瞄机器，隐藏、超距和背后的按钮不能接管准星', () => {
  const eye = new T.PerspectiveCamera()
  const scene = new T.Group()
  function face(id, y, z) {
    const m = new T.Mesh(new T.PlaneGeometry(0.24, 0.12))
    m.userData.id = id
    m.position.set(0, y, z)
    scene.add(m)
    return m
  }
  const front = face('捶皮', 0, -1)
  const rear = face('烧水机', 0, -1.6)
  const off = face('烧水机', -0.3, -1.6)
  off.visible = false
  const far = face('烧水机', 0.4, -2.2)
  const free = face('烧水机', 0.35, -1.6)
  const targets = [front, rear, off, far, free]
  const hit = (r) =>
    r.intersectObjects(targets).find((x) => x.object.visible)?.object.userData
      .id
  scene.updateMatrixWorld()
  const choices = targets.slice(1)
  assert.equal(reachableFace(choices, eye, hit), free)
  free.visible = false
  assert.equal(reachableFace(choices, eye, hit), undefined)
  front.visible = false
  assert.equal(reachableFace(choices, eye, hit), rear)
})

test('接单屏中点超距时可对准近侧，盖仓挡住近侧后不能穿透或越距', () => {
  const eye = new T.PerspectiveCamera()
  eye.position.set(1.15, 1.57, 1.54)
  const sign = new T.Mesh(new T.PlaneGeometry(1.53, 0.75))
  sign.position.set(2.34, 1.68, -0.29)
  sign.userData.id = '接单开关'
  const lid = new T.Mesh(new T.BoxGeometry(1, 1, 0.2))
  lid.position.set(1.6, 1.57, 0.4)
  lid.userData.id = '右盖仓'
  new T.Group().add(sign, lid).updateMatrixWorld()
  const ray = new T.Raycaster()
  const hit = r => r.intersectObjects([sign, lid].filter(m => m.visible))[0]?.object.userData.id
  assert.ok(waypoint(sign, eye, 1280, 720).far)
  lid.visible = false
  assert.equal(reachableFace([sign], eye, hit), sign)
  assert.ok(glance(eye, sign, ray, hit))
  assert.ok(ray.intersectObject(sign)[0].distance <= 2.1)
  lid.visible = true
  assert.equal(reachableFace([sign], eye, hit), undefined)
  assert.equal(glance(eye, sign, ray, hit), undefined)
  lid.visible = false
  eye.rotation.y = Math.PI
  assert.equal(reachableFace([sign], eye, hit), undefined)
})

test('找方向按后场工位当时的位置走短弧，镜头不追着移动，伸手范围不变', () => {
  const eye = new T.PerspectiveCamera(70, 16 / 9, 0.01, 50)
  eye.rotation.set(0, 2 * Math.PI + 0.1, 0, 'YXZ')
  const station = new T.Group()
  station.position.set(-3, 0, 3)
  const panel = new T.Mesh(new T.PlaneGeometry(0.5, 0.2))
  station.add(panel)
  assert.equal(waypoint(panel, eye, 1280, 720).turn, 'left')
  const turn = orient(eye, panel)
  station.position.x = 2
  assert.equal(turn(0.1), false)
  assert.ok(eye.rotation.y > 2 * Math.PI + 0.1)
  assert.equal(turn(0.4), true)
  assert.ok(Math.abs(eye.rotation.y - (2 * Math.PI + 3 * Math.PI / 4)) < 1e-7)
  assert.equal(eye.position.length(), 0)
  station.position.x = -3
  const target = waypoint(panel, eye, 1280, 720)
  assert.equal(target.far, true)
  assert.ok(Math.abs(target.x - 50) < 1e-7)
  assert.equal(glance(eye, panel, new T.Raycaster(), () => panel.userData.id), undefined)
  station.visible = false
  assert.equal(orient(eye, panel), undefined)
})

test('挡住牌心时手动框与 T 用同一个露出的落点，转头后仍能命中', () => {
  const eye = new T.PerspectiveCamera(70, 16 / 9, 0.01, 50)
  eye.rotation.order = 'YXZ'
  const sign = new T.Mesh(new T.PlaneGeometry(0.44, 0.16))
  const station = new T.Group()
  station.add(sign)
  station.position.z = -1
  station.rotation.y = 0.3
  sign.userData.id = '接单开关'
  const hit = ray => ray.ray.direction.x > 0.1 ? '接单开关' : '邻牌'
  const patch = new T.Vector3()
  assert.equal(reachableFace([sign], eye, hit, patch), sign)
  const frame = () => waypoint(sign, eye, 1280, 720, patch)
  const before = frame()
  assert.ok(before.x > 50 && before.width === 28)
  const ray = new T.Raycaster()
  ray.setFromCamera({x: before.x / 50 - 1, y: 1 - before.y / 50}, eye)
  assert.equal(hit(ray), sign.userData.id)
  const turn = glance(eye, sign, ray, hit)
  turn(0.4)
  assert.ok(Math.abs(frame().x - 50) < 1e-6)
  assert.equal(reachableFace([sign],eye,()=> '邻牌',patch), undefined)
})

test('开早时店况栏借用左边距避开 T 键，仍留在小抄上方', () => {
  const box = { x: 26, y: 9, width: 411, height: 33 }
  const marker = [{x: 436, y: 32, width: 30, height: 30}, {x:373, y:62, width:157, height:60}]
  assert.deepEqual(fitClock(box, marker, 720), { x: 6, y: 9 })
  assert.deepEqual(fitClock(box, [], 720), { x: 26, y: 9 })
})

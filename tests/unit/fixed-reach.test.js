import test from 'node:test'
import assert from 'node:assert/strict'
import boxes from '../../src/station-bounds.json' with { type: 'json' }
import { beyondFixed } from '../../src/fixed-reach.js'
import { interactionRange as radius, initialLayout, spots } from '../../src/layout.js'

test('固定工位各自可达，沿最近的模型边缘留毫米舍入余量，走远后拒绝', () => {
  for (const [id, coords] of Object.entries(boxes)) {
    const [a, b, c, d, e, f] = coords
    assert.ok(
      coords.length === 6 &&
        coords.every(Number.isFinite) &&
        a <= d &&
        b <= e &&
        c <= f,
      id,
    )
    const z = (c + f) / 2
    const depth = Math.sqrt(radius ** 2 - Math.max(0, b - 1.57, 1.57 - e) ** 2)
    assert.ok(Number.isFinite(depth), id)
    assert.equal(
      beyondFixed({ x: a - depth - 0.001, z }, id, radius),
      false,
      id,
    )
    assert.equal(beyondFixed({ x: d + depth + 0.005, z }, id, radius), true, id)
    assert.equal(beyondFixed({ x: a - depth - 0.005, z }, id, radius), true, id)
  }
})
test('交接、订单号和组合键都回到原牌，向另一端操作时不能跨店', () => {
  for (const [id, base] of Object.entries({
    白糖瓶: '糖瓶架',
    双取白瓶: '糖瓶架',
    双瓶换糖: '糖浆交接',
    双瓶归架: '糖瓶架',
    单格制冰机: '制冰机',
    珍珠拌糖: '珍珠锅',
    续切柠檬: '切柠檬',
    阀旁接杯: '接杯区域',
    空台接杯: '接杯区域',
    店员煮珠: '珍珠份量',
    店员干珠: '干珠架',
    茶单范围: '店员管茶',
    开早首桶: '店员管茶',
    临期先递: '店员装袋',
    店员补杯: '请备料员',
    按时接单: '待交限0',
    珍珠提篮器: '珍珠搅拌器',
    快档接单: '待交限0',
    订袋: '收袋',
    订杯: '收杯',
    团交限8: '待交限8',
    收备料款102: '收备料款',
    改冰80: '窗口',
    加杯55: '窗口',
    清废袋4: '倒掉',
  })) {
    const [x, , , right] = boxes[base]
    for (const z of [0.74, 1.54, 2.38]) {
      for (let i = -4; i <= 4; i += 0.25)
        assert.equal(
          beyondFixed({ x: i, z }, id, radius),
          beyondFixed({ x: i, z }, base, radius),
          id,
        )
    }
    assert.equal(
      beyondFixed({ x: x + right > 0 ? -4 : 4, z: 1.54 }, id, radius),
      true,
      id,
    )
  }
})
test('地面积茶按地面高度量，净壶从右侧水槽取，搬台和手内操作不绑定初始位置', () => {
  assert.equal(beyondFixed({ x: 2.6, z: 1.15 }, '地面积茶', radius), true)
  assert.equal(beyondFixed({ x: 2.6, z: 1.15 }, '取净壶', radius), false)
  assert.equal(beyondFixed({ x: 0, z: 1.15 }, '取净壶', radius), true)
  for (const id of [
    ...Object.keys(initialLayout),
    ...Object.keys(spots),
    '标签机',
    '急单先印',
    '选签夹',
    '捣棒沿壁',
    '捣棒中心',
    '手中加冰',
    '冰斗',
    '撤冰清洗',
    1,
  ])
    assert.equal(beyondFixed({ x: 10, z: 10 }, id, radius), false, id)
})

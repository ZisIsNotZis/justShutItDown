import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, openingShop, act } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { guide } from '../../src/guide.js'
import { menu, customRecipes } from '../../src/drinks.js'
import { quickReference, pages, dock, pageOf, cardText } from '../../src/handbook.js'
test('开早拿册还能烧水、收茶和补茶架，搬瓜才腾手', () => {
  const s = openingShop(1)
  act(s, '前台夹', 0)
  for (const id of ['烧水机', '收茶', '茶包']) {
    const [target, text] = guide(s)
    assert.equal(target, id, text)
    assert.match(text, /右键/)
    act(s, id, 1)
  }
  assert.equal(guide(s)[0], '前台夹')
})
test('共用一本，拿走后夹空，存档保留页码，换档挂回', () => {
  let s = room()
  s.positions[1].x = -1
  const run = (seat, id) => command(s, seat, { id, h: 1 })
  run(1, '前台夹')
  run(0, '前台夹')
  assert.equal(s.hands[1], null)
  assert.equal(dock(s), null)
  run(1, '配方上一页')
  s = room(JSON.parse(JSON.stringify(s)))
  assert.equal(pageOf(s), pages.at(-1))
  assert.match(run(1, '后档夹'), /太远/)
  s.positions[1].x = 1.22
  run(1, '后档夹')
  assert.equal(dock(s), '后档夹')
  run(1, '翻后档夹')
  assert.equal(pageOf(s), '开早')
})
test('脏手禁取，凭已打印签或杯签查页，签还留在原处', () => {
  const s = fresh()
  s.clean.hands[0] = true
  act(s, '前台夹', 0)
  assert.equal(dock(s), '前台夹')
  s.clean.hands[0] = false
  act(s, '前台夹', 0)
  s.book.queue = [{ id: 2 }]
  const label = { id: 2, drink: 'boba', extraPearls: true, at: s.time + 1 }
  s.printer.roll = [label]
  act(s, '标签机', 0)
  assert.equal(pageOf(s), '开早')
  s.time++
  act(s, '标签机', 0)
  assert.equal(pageOf(s), 'doubleBoba')
  assert.equal(s.printer.roll[0], label)
  s.slots[2] = { label: { drink: 'pink' } }
  act(s, 2, 0)
  assert.equal(pageOf(s), 'pink')
  act(s, '后档夹', 0)
  s.hands[0] = { label: { drink: 'sunset' } }
  act(s, '后档夹', 0)
  assert.equal(pageOf(s), 'sunset')
  assert.equal(s.hands[0].label.drink, 'sunset')
})
test('所有配方剂量与判杯一致，纸面最多五行', () => {
  for (const [id, r] of Object.entries({ ...menu, ...customRecipes })) {
    assert.ok(pages.includes(id))
    const [name, dose, lines] = cardText(id)
    assert.equal(name, r.name)
    assert.equal(
      dose,
      (r.black ? '红茶 ' : '茉莉茶 ') + r.tea + ' ± ' + r.tolerance + ' ml',
    )
    assert.ok(lines.length <= 5, name)
  }
})
test('选签夹按杯抄糖冰，同配方能换签，翻页清掉抄录，不替骑手撕签', () => {
  const s = fresh()
  const a = { id: 7, n: 1, qty: 2, drink: 'latte', sugar: 1, ice: false, at: 0 }
  const b = { ...a, n: 2, sugar: 2, ice: true, at: 1 }
  s.printer.roll = [a, b]
  act(s, '前台夹', 0)
  act(s, '选签7/1', 0)
  assert.match(s.handbook.note, /1\/2.*半糖 1 泵.*去冰/)
  const before = s.handbook.note
  act(s, '选签7/2', 0)
  assert.equal(s.handbook.note, before)
  s.time++
  act(s, '选签单7/2', 0)
  assert.match(s.handbook.note, /2\/2.*全糖 2 泵.*1 份冰/)
  assert.deepEqual(s.printer.roll, [a, b])
  act(s, '后档夹', 0)
  s.hands[1] = { tool: '标签', strip: [{ ...a, void: true }] }
  assert.match(act(s, '后档夹', 1), /有效/)
  assert.match(s.handbook.note, /全糖/)
  act(s, '回后档夹', 0)
  assert.equal(s.handbook.note, undefined)
})
test('连签查头一张，冰沙三份冰，下一张双份珍珠改茶量，重新进店仍可见', () => {
  const s = room()
  const strip = [
    { id: 9, n: 1, qty: 2, drink: 'slush', sugar: 1, ice: true },
    {
      id: 9,
      n: 2,
      qty: 2,
      drink: 'boba',
      extraPearls: true,
      sugar: 2,
      ice: false,
    },
  ]
  s.partner.hands[0] = { tool: '标签', strip, count: 2 }
  s.positions[1].x = -1.42
  const consult = () => command(s, 1, { id: '前台夹', h: 0 })
  consult()
  assert.match(s.handbook.note, /3 份冰/)
  assert.equal(strip.length, 2)
  s.slots[1] = {}
  command(s, 1, { id: 1, h: 0 })
  assert.equal(s.slots[1].label.n, 1)
  consult()
  const loaded = room(JSON.parse(JSON.stringify(s)))
  assert.equal(pageOf(loaded), 'doubleBoba')
  assert.match(loaded.handbook.note, /2\/2.*全糖.*去冰/)
  assert.equal(loaded.partner.hands[0].strip.length, 1)
})

test('查方只看实体签，准星下废签不能借用手中好签', () => {
  const s = fresh()
  const base = { id: 2, n: 1, qty: 2, sugar: 0, drink: 'latte', ice: false }
  s.hands = [
    { label: base },
    { strip: [{ ...base, n: 2, drink: 'boba', extraPearls: true, sugar: 1 }] },
  ]
  const pair = quickReference(s, null)
  assert.deepEqual(
    pair.map((e) => e.key),
    ['latte', 'doubleBoba'],
  )
  assert.match(pair[0].detail, /不另加糖 0 泵/)
  assert.doesNotMatch(pair[0].detail, /半糖/)
  assert.match(pair[1].detail, /180 ± 20 ml.*珍珠2 勺/)
  s.slots[1] = { label: { ...base, void: true } }
  assert.match(quickReference(s, 1)[0].detail, /废签/)
  s.slots[1].label.void = false
  assert.deepEqual(
    quickReference(s, 1).map((e) => e.key),
    ['latte'],
  )
  s.book.queue.push({ id: base.id })
  s.printer.roll.push({ ...base, at: s.time + 1 })
  assert.equal(quickReference(s, '标签机')[0].key, undefined)
  s.time++
  assert.equal(quickReference(s, '标签机')[0].key, 'latte')
})

test('操作说明逐款列出基础饮品和定制的价格、茶量和手动容差', () => {
  const rows = readFileSync(
    new URL('../../docs/manual.md', import.meta.url),
    'utf8',
  ).split('\n')
  for (const r of Object.values({ ...menu, ...customRecipes })) {
    const prefix =
      '| ' +
      r.name +
      ' | ' +
      r.price / 100 +
      ' 元 | ' +
      r.tea +
      ' ± ' +
      r.tolerance +
      ' ml |'
    assert.equal(rows.filter((row) => row.startsWith(prefix)).length, 1, r.name)
  }
})

test('持册查设备不动开关，另一手照常烧水，挂回后保留操作页', () => {
  const s = openingShop(1)
  act(s, '前台夹', 0)
  for (const [id, page] of [
    ['收货', '收瓜'],
    ['泡茶', '泡茶'],
    ['珍珠锅', '煮珠'],
    ['茶阀', '出杯'],
    ['甲位', '装袋'],
    ['珍珠盒', '连做'],
    ['清洗站', '收尾'],
  ]) {
    const before = structuredClone(s)
    assert.match(act(s, id, 0), /Esc/)
    assert.equal(pageOf(s), page)
    assert.deepEqual({ ...s, handbook: null }, { ...before, handbook: null })
    assert.match(quickReference(s, id)[0].detail, /Esc/)
  }
  act(s, '烧水机', 1)
  assert.equal(s.boiler.on, true)
  act(s, '后档夹', 0)
  assert.equal(pageOf(s), '收尾')
  assert.equal(dock(s), '后档夹')
})

test('实操课对应可翻阅的纸页，每个工位只推荐一课', async () => {
  const { lessons, stationLesson } = await import('../../src/lessons.js')
  for (const lesson of lessons) {
    assert.ok(pages.includes(lesson.page), lesson.title)
    assert.ok(cardText(lesson.page)[0])
    for (const id of lesson.stations) {
      assert.ok(id)
      assert.equal(stationLesson(id), lesson, id)
    }
  }
})

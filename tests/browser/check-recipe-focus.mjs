import { menu, customRecipes } from '../../src/drinks.js'
import { openShop } from './browser-fixture.mjs'
import { fresh, act, tick } from '../../src/shop.js'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const { p, enter, errors } = await openShop(browser)
  const read = () =>
    p.evaluate(() => {
      onkeydown({ code: 'KeyR' })
      step(0.1)
      const card = document.querySelector('#recipes')
      return {
        note: card.querySelector('aside').innerText,
        marked: card.querySelector('.marked')?.dataset.recipe,
        scroll: card.scrollHeight - card.clientHeight,
      }
    })
  assert.match((await read()).note, /烧水机/)
  const s = fresh()
  s.book.locals = 6
  act(s, '下架melon', 0)
  act(s, '接单开关', 0)
  tick(s, 27)
  act(s, '接单开关', 0)
  act(s, '取杯', 1)
  act(s, '标签机', 1)
  await p.evaluate((s) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(s)
    localStorage.coach = 'off'
  }, s)
  await p.reload()
  await enter()
  const held = await read()
  console.log(held)
  assert.match(held.note, /右手.*双份珍珠.*半糖.*180 ± 20 ml/)
  assert.equal(held.marked, 'doubleBoba')
  assert.equal(held.scroll, 0)
  const shown = await p
    .locator('#recipes [data-recipe]')
    .evaluateAll((rows) => rows.map((row) => row.dataset.recipe))
  assert.deepEqual(
    shown.sort(),
    [...Object.keys(menu), ...Object.keys(customRecipes)].sort(),
  )
  assert.match(
    await p.locator('[data-recipe=doubleWarmBoba]').innerText(),
    /150 ± 15 ml.*珍珠 2 勺.*130 ml.*10 秒/,
  )
  assert.match(
    await p.locator('[data-recipe=warmLemon]').innerText(),
    /360 ± 20 ml.*七片柠檬.*不捶.*热浸四秒/,
  )
  for (const key of ['warmBlackMilk', 'warmBlackPearl', 'doubleWarmBlackPearl'])
    assert.match(
      await p.locator('[data-recipe=' + key + ']').innerText(),
      /红壶红茶.*无冰.*别开茉莉阀.*绿灯封杯，别摇/,
    )
  for (const key of ['lemon', 'melonLemon'])
    assert.match(
      await p.locator('[data-recipe=' + key + ']').innerText(),
      /七片柠檬.*沿壁/,
    )
  for (const key of ['doubleCloud', 'doubleVelvet', 'doubleBlackPearl', 'doublePink', 'doubleSunset'])
    assert.match(
      await p.locator('[data-recipe=' + key + ']').innerText(),
      /两勺/,
    )
  assert.ok(
    await p
      .locator('#recipes aside')
      .evaluate((el) => el.clientHeight >= el.firstChild.offsetHeight),
  )
  await p.screenshot({ path: 'recipe-focus.jpg' })
  for (const [width, height] of [[1280,720],[1440,900],[1920,1080]]) {
    await p.setViewportSize({width,height})
    const overflow = await p.locator('#recipes').evaluate(el => [
      el.scrollHeight-el.clientHeight,el.scrollWidth-el.clientWidth,
    ])
    assert.deepEqual(overflow,[0,0],width+' × '+height)
  }
  await p.setViewportSize({width:1200,height:760})
  await p.evaluate(() => {
    onkeyup({ code: 'KeyR' })
    step(0.1)
    point(0, 0.94)
    click(2)
    step(0.1)
  })
  assert.match((await read()).note, /准星下的杯子.*双份珍珠/)
  const batch = fresh()
  batch.tea = 1000
  batch.teaDate = 360
  act(batch, '接单开关', 0)
  act(batch, '接单开关', 0)
  tick(batch, 1)
  act(batch, '取杯', 0)
  act(batch, '标签机', 0)
  Object.assign(batch.hands[0], { fruit: true, hits: 4, until: 150 })
  act(batch, 1, 0)
  assert.equal(batch.slots[1].label.id, batch.book.queue[0].id)
  batch.hands[1] = structuredClone(s.hands[1])
  batch.hands[1].label.id = 2
  await p.evaluate((state) => {
    window.onpagehide = null
    localStorage.tea1 = JSON.stringify(state)
  }, batch)
  await p.reload()
  await enter()
  const sample = await p.evaluate(() => {
    point(0, 1.407, 0.314)
    click()
    onkeydown({ code: 'KeyR' })
    step(1)
    const card = document.querySelector('#recipes')
    return [
      read().open,
      card.querySelector('aside').innerText,
      card.querySelector('output').innerText,
    ]
  })
  assert.equal(sample[0], true)
  assert.match(sample[1], /阀下的杯子.*西瓜茉莉/)
  assert.match(sample[2], /阀下茶/)
  await p.evaluate(() => step(2.65))
  assert.match(await p.locator('#recipes output').innerText(), /立即点红阀/)
  assert.match(sample[1], /关阀 → 加冰 1 份 → 封杯/)
  assert.ok(
    await p
      .locator('#recipes')
      .evaluate((el) => el.getBoundingClientRect().bottom < innerHeight * 0.4),
  )
  await p.screenshot({ path: 'cup-check.jpg', quality: 94 })
  const stop = await p.evaluate(() => {
    onkeyup({ code: 'KeyR' })
    step(0.01)
    click()
    return read()
  })
  assert.equal(stop.open, false)
  assert.ok(Math.abs(stop.slots[1].tea - 300) <= 20)
  await p.setViewportSize({ width: 640, height: 360 })
  await p.waitForFunction(
    () => document.querySelector('canvas').clientWidth === 640,
    null,
    { polling: 50 },
  )
  await p.evaluate(() => {
    click()
    onkeydown({ code: 'KeyR' })
    step(0.05)
  })
  assert.ok(
    await p
      .locator('#recipes')
      .evaluate(
        (el) =>
          el.getBoundingClientRect().bottom < innerHeight * 0.4 &&
          el.scrollWidth <= el.clientWidth,
      ),
  )
  await p.screenshot({ path: 'cup-check-small.jpg', quality: 93 })
  const result = await p.evaluate(() => {
    onkeyup({ code: 'KeyR' })
    step(0.01)
    click()
    point(0, 0.94)
    click()
    point(1.1, 1.1)
    click()
    onkeydown({ code: 'KeyR' })
    step(0.05)
    const note = document.querySelector('#recipes aside').innerText
    onkeyup({ code: 'KeyR' })
    step(0.05)
    point(1.72, 1.1)
    click()
    point(2.34, 1.1)
    click()
    return { state: read(), note }
  })
  assert.match(result.note, /冰 1\/1 份/)
  assert.equal(result.state.served, 1, JSON.stringify(result.state.hands))
  assert.equal(result.state.ledger.errors, 0)
  assert.equal(result.state.hands[1].label.id, 2)
  const plain = fresh()
  plain.book.seed = 3
  plain.book.locals = 6
  act(plain, '下架melon', 0)
  act(plain, '接单开关', 0)
  tick(plain, 27)
  for (const id of ['接单开关', '取杯', '标签机']) act(plain, id, 0)
  await p.evaluate((state) => {
    onpagehide = null
    localStorage.tea1 = JSON.stringify(state)
  }, plain)
  await p.reload()
  await enter()
  const plainCard = await read()
  assert.equal(plainCard.marked, 'doubleBoba')
  assert.match(plainCard.note, /不另加糖 0 泵.*180 ± 20 ml.*珍珠2 勺/)
  assert.doesNotMatch(plainCard.note, /半糖|全糖/)
  console.log(plainCard)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

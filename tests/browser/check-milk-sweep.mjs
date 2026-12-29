import { spawnSync } from 'node:child_process'
import { pair } from '../../tools/mixed-sugar.mjs'
import { act } from '../../src/shop.js'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const melon = process.argv.includes('--melon')
  const exact = process.argv.includes('--exact')
  const s = pair()
  s.money = 100
  act(s, '接单开关', 0)
  for (let h = 0; h < 2; h++) {
    Object.assign(s.hands[h], { tea: 220, until: 160, pearls: h })
    act(s, 10 + h, h)
    act(s, '取杯', h)
    act(s, '选签2/' + (h + 1), h)
    Object.assign(s.hands[h], {
      tea: h ? 300 : 380,
      until: 160,
      fruit: !!h && !melon,
      hits: h && !melon ? 4 : 0,
    })
    act(s, 8 + h, h)
  }
  if (!exact)
    for (const id of ['鲜奶', '定量奶壶', '鲜奶', '鲜奶']) act(s, id, 0)
  if (melon) {
    s.melon = 3
    s.fruitDates = [121, 139, 155]
    act(s, '瓜盆', 1)
  } else if (!exact) for (const id of ['冰斗', '加冰']) act(s, id, 1)
  const { p, errors, enter } = await openShop(browser)
  await p.evaluate(
    ({ s, coached }) => {
      window.onpagehide = null
      localStorage.tea1 = JSON.stringify(s)
      localStorage.coach = coached ? 'continuous' : 'off'
    },
    { s, coached: !process.argv.includes('--film') },
  )
  await p.reload()
  await enter()
  if (exact) {
    const hint = () => p.locator('#coach').innerText()
    await p.evaluate(() => {
      point(0.86, 0.816, 3.08 - 2.741)
      onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
      step(0.06)
      click()
    })
    assert.match(await hint(), /右键空手开新盒/)
    await p.evaluate(() => {
      point(0.86, 1.18, 3.08 - 2.914)
      click(2)
    })
    assert.match(await hint(), /点取 2 份奶/)
    await p.evaluate(() => {
      onkeydown({code:'ShiftLeft'})
      onmousedown({button:0})
      onkeyup({code:'ShiftLeft'})
      step(1.25)
      onmouseup()
      onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
      step(0.06)
      point(1.1, 1.56, -0.14)
      click(2)
      point(1.1, 1.386, 0.272)
    })
    for (const n of [2, 1]) {
      if (n === 1) {
        await p.reload()
        await enter()
        await p.evaluate(() => point(1.1, 1.386, 0.272))
        assert.deepEqual(
          await p.evaluate(() => read().hands.map((c) => c?.count)),
          [2, 1],
        )
      }
      const line = await hint()
      console.log(line)
      assert.ok(
        line.includes('Shift + 右键舀一格') && line.includes('还要装 ' + n),
        line,
      )
      if (n === 2) await p.screenshot({ path: 'milk-exact.jpg', quality: 93 })
      await p.evaluate(() => {
        onkeydown({ code: 'ShiftLeft' })
        click(2)
        onkeyup({ code: 'ShiftLeft' })
        step(0.08)
      })
    }
    assert.equal(await p.evaluate(() => read().ice.bin), s.ice.bin - 2)
  }
  const film = !melon && process.argv.includes('--film')
  const frames = []
  async function frame() {
    if (film) frames.push(await p.screenshot({ type: 'jpeg', quality: 93 }))
  }
  if (melon) {
    await p.evaluate(() => {
      point(1.24, 1.01, 0.42)
      step(0.4)
    })
    await p.screenshot({ path: 'mixed-tabs.jpg', quality: 94 })
  }
  await p.evaluate(() => point(0.76, 1.06, 0.42))
  if (!film) {
    assert.match(
      await p.locator('#coach').innerText(),
      /1\/4 茉莉纯茶[\s\S]*第 1 杯开始.*按签扫奶.*可加 2 杯.*右键扫到第 4 杯/,
    )
    if (exact) await p.screenshot({ path: 'milk-coach.jpg', quality: 92 })
  }
  if (film)
    for (let i = 0; i < 14; i++) {
      await p.evaluate(() => step(0.03))
      await frame()
    }
  if (process.argv.includes('--outside'))
    await p.evaluate(() => point(0.56, 1.06, 0.42))
  await p.evaluate(() => {
    onkeydown({ code: 'ShiftLeft' })
    onmousedown({ button: 0 })
    onkeyup({ code: 'ShiftLeft' })
    onmousedown({ button: 2 })
    step(0.04)
  })
  for (let cup = 1; cup <= 3; cup++) {
    if (exact && cup > 1) {
      await p.evaluate(() => {
        onkeydown({ code: 'KeyT' })
        step(0.22)
        onkeyup({ code: 'KeyT' })
      })
      continue
    }
    const n = film ? 17 : 1
    for (let i = 1; i <= n; i++) {
      await p.evaluate(
        (x) => point(x, 1.06, 0.42),
        0.76 + 0.32 * (cup - 1 + i / n),
      )
      await frame()
    }
    if (cup === 2)
      await p.screenshot({
        path: melon ? 'milk-melon.jpg' : 'milk-pass.jpg',
        quality: 94,
      })
  }
  const result = await p.evaluate(() => {
    onmouseup()
    onkeydown({ code: 'Home' })
    step(0.22)
    onkeyup({ code: 'Home' })
    return read()
  })
  if (film) {
    for (let i = 0; i < 32; i++) {
      await p.evaluate(() => step(0.025))
      await frame()
    }
    const encode = spawnSync(
      'ffmpeg',
      [
        '-loglevel',
        'error',
        '-y',
        '-f',
        'image2pipe',
        '-framerate',
        '16',
        '-vcodec',
        'mjpeg',
        '-i',
        '-',
        '-vf',
        'scale=768:486',
        '-pix_fmt',
        'yuv420p',
        '-c:v',
        'libvpx-vp9',
        '-crf',
        '35',
        '-b:v',
        '0',
        '-threads',
        '4',
        '-row-mt',
        '1',
        'training/milk-ice.webm',
      ],
      { input: Buffer.concat(frames) },
    )
    assert.equal(encode.status, 0, encode.stderr?.toString())
  } else await p.evaluate(() => step(0.8))
  assert.deepEqual(
    result.slots.slice(8, 12).map((c) => [c.milk || 0, !!c.ice]),
    [
      [0, false],
      [0, !melon],
      [130, !melon],
      [130, false],
    ],
  )
  assert.deepEqual(
    result.hands.map((c) => c.count),
    [0, exact ? 0 : 2],
  )
  if (melon) {
    assert.deepEqual(
      result.slots.slice(8, 12).map((c) => !!c.fruit),
      [false, true, false, false],
    )
    assert.equal(result.slots[9].until, 121)
    assert.deepEqual(result.hands[1].dates, [139, 155])
  } else {
    await p.evaluate(() => document.exitPointerLock())
    await p.locator('#study').click()
    assert.equal(
      await p.locator('#lessonTitle').innerText(),
      '一手奶壶，一手冰斗',
    )
    await p.locator('[data-return]').click()
  }
  await p.reload()
  await enter()
  if (melon) {
    const restored = await p.evaluate(() => {
      point(-1.54, 1.44, 0.045)
      click(2)
      point(-0.92, 1.44, 0.045)
      click(2)
      point(1.08, 1.06, 0.42)
      onmousedown({ button: 2 })
      step(1.14)
      onmouseup()
      return read()
    })
    assert.deepEqual(restored.fruitDates, [139, 155])
    assert.equal(restored.slots[9].hits, 4)
  }
  if (!melon) {
    const returned = await p.evaluate(() => {
      point(1.1, 1.56, -0.14)
      click(2)
      return read()
    })
    assert.equal(returned.hands[1], null)
    assert.equal(returned.ledger.wasteIce || 0, exact ? 0 : 2)
  }
  const end = await p.evaluate(() => {
    point(2.94, 1.066, 0.27)
    click()
    point(1.4, 0.69, 0.607)
    click()
    point(0.86, 1.88, 3.08 - 3.11)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.05)
    click()
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    point(-2.5, 1.24)
    step(32)
    return read()
  })
  console.log(
    end.staff?.task,
    end.staff?.served,
    end.ledger.flows,
    end.book.queue.map((o) => o.left),
    end.kitchen.milk,
    end.ledger.wasteIce || 0,
  )
  assert.equal(end.staff.served, 4)
  assert.equal(end.ledger.flows.售茶, 3000)
  assert.equal(end.ledger.flows.工资, -2400)
  assert.equal(end.kitchen.milk, 520)
  assert.equal(end.syrup.left, 17)
  assert.equal(end.ledger.errors, 0)
  if (!melon) assert.equal(end.ledger.wasteIce || 0, exact ? 0 : 2)
  assert.equal(end.ledger.wasteMilk || 0, 0)
  assert.ok(!end.book.queue.some((o) => o.id === 2))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

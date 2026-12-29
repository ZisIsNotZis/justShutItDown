import { access, readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const trials = JSON.parse(
  await readFile(new URL('../../docs/data/roster-runs.json', import.meta.url)),
)
assert.equal(trials.length, 30)
assert.ok(
  trials.every((t) => t.restored && t.served === 100 && t.sales === 70000),
)
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
async function viewImages(locator) {
  for (const image of await locator.all()) {
    await image.scrollIntoViewIfNeeded()
    await image.evaluate((i) => i.decode())
  }
}
try {
  for (const width of [390, 1280]) {
    const p = await browser.newPage({ viewport: { width, height: 850 } })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    const images = new Set()
    p.on('request', (r) => {
      if (r.resourceType() === 'image') images.add(r.url())
    })
    await p.goto(new URL('../../dashboard.html', import.meta.url).href)
    await p
      .locator('header img')
      .first()
      .evaluate((i) => i.decode())
    assert.ok(images.size < 80, '首屏图片请求 ' + images.size)
    assert.ok(![...images].some((path) => path.endsWith('/sleeve-pass.jpg')))
    const metrics = () =>
      p.evaluate(() => [
        document.documentElement.scrollWidth,
        document.body.scrollHeight,
        document.querySelector('#current').parentNode.offsetHeight,
        document.querySelectorAll('#entries>details').length,
        [...document.querySelectorAll('#entries>details>summary')]
          .filter((s) => s.textContent.length > 70)
          .map((s) => s.textContent.slice(0, 30)),
      ])
    console.log(width, await metrics())
    assert.equal((await metrics())[0], width)
    await p.locator('.entry a[href="#first-shift"]').click()
    assert.match(await p.locator('#first-shift').innerText(), /T 转头.*封条/)
    if (width === 1280) {
      // Follow the same link a player gets. The game must work offline,
      // including trial reloads, without injecting a fixture into the game.
      await p.context().setOffline(true)
      const [shop] = await Promise.all([
        p.waitForEvent('popup'),
        p.locator('#play').click(),
      ])
      shop.setDefaultTimeout(9000)
      shop.on('pageerror', (e) => errors.push(e.message))
      await shop.locator('#study').click()
      await shop.locator('#school[open]').waitFor()
      assert.equal(await shop.locator('#school nav button').count(), 21)
      await shop.locator('[data-return]').click()
      for (const [id, expected] of [
        ['trial', true],
        ['returnShop', false],
      ]) {
        await Promise.all([
          shop.waitForEvent('load'),
          shop.locator('#' + id).click(),
        ])
        await shop.locator('#practicePanel:visible').waitFor()
        assert.equal(await shop.locator('#returnShop').isVisible(), expected)
        assert.equal(await shop.locator('#saves').isVisible(), !expected)
      }
      await shop.close()
      await p.context().setOffline(false)
    }
    const groups = p.locator('.case-group')
    assert.equal(await groups.count(), 6)
    assert.equal(await groups.locator('.card').count(), 62)
    for (const g of await groups.all()) {
      const toggle = g.locator(':scope>summary')
      await toggle.click()
      assert.equal((await metrics())[0], width)
      assert.equal(
        parseInt(await toggle.locator('small').innerText()),
        await g.locator('.card:visible').count(),
      )
      await toggle.click()
    }
    // Each story may have multiple lazy figures below the mobile viewport.
    for (const id of [
      'open-rush',
      'equipment-cash',
      'melon-stage',
      'interrupted-shift',
    ]) {
      const story = p.locator('#' + id)
      await story.locator('summary').first().click()
      const figures = await story.locator('img').all()
      assert.ok(figures.length > 0)
      for (const figure of figures) {
        assert.ok(
          await figure.evaluate((img) => !img.closest('details:not([open])')),
          id + ' 图片仍折叠 ' + (await figure.getAttribute('src')),
        )
        await figure.scrollIntoViewIfNeeded()
        await figure.evaluate((image) => image.decode())
      }
      assert.equal((await metrics())[0], width)
    }
    await p.locator('nav a[href="#journey"]').click()
    const journey = p.locator('#journey')
    assert.equal(await journey.locator('article').count(), 4)
    for (const href of await journey
      .locator('a')
      .evaluateAll((links) => links.map((a) => a.href)))
      await access(new URL(href))
    await journey.getByText('同样卖两百杯，为什么多走了一千多米？').click()
    assert.match(await journey.innerText(), /早 322～323 秒/)
    assert.equal((await metrics())[0], width)
    await journey.getByText('100 杯为什么用了 26 袋？').click()
    assert.match(await journey.innerText(), /1113.86/)
    assert.equal((await metrics())[0], width)
    await p.locator('#paired-citrus summary').click()
    const comparison = p.locator('#roster-compare')
    assert.match(await comparison.innerText(), /460\.18 秒/)
    const inputs = comparison.locator('input')
    for (const pace of [0.2, 0.3, 0.5]) {
      await comparison.locator('select').selectOption(String(pace))
      for (const bag of [false, true]) {
        await inputs.first().setChecked(bag)
        for (const ice of [false, true]) {
          await inputs.last().setChecked(ice)
          const pair = trials
            .filter(
              (t) =>
                t.prepper === 6 &&
                t.pace === pace &&
                t.bagging === bag &&
                t.forecast === ice,
            )
            .sort((a, b) => Number(a.left) - Number(b.left))
          assert.deepEqual(
            pair.map((t) => t.left),
            [false, true],
          )
          assert.deepEqual(
            await comparison
              .locator('tbody tr')
              .evaluateAll((rows) =>
                rows.map((r) => [
                  r.cells[1].textContent,
                  r.cells[2].textContent,
                ]),
              ),
            pair.map((t) => [t.seconds.toFixed(2) + ' 秒', t.actions + ' 次']),
          )
          assert.equal((await metrics())[0], width)
        }
      }
    }
    const shifts = p.locator('#street-shifts')
    for (const [index, count] of [49, 43, 41, 43].entries()) {
      await shifts.locator('select').selectOption({ index })
      const results = shifts.locator('section')
      assert.equal(await results.count(), 3)
      assert.ok(
        (await results.nth(1).textContent()).includes(
          '机器 · ' + count + ' 杯',
        ),
      )
      assert.equal((await metrics())[0], width)
    }
    await p.locator('#paired-citrus summary').click()
    await p.locator('#milk-pass summary').click()
    const coach = p.locator('#milk-pass img[src="docs/screenshots/milk-coach.jpg"]')
    await coach.scrollIntoViewIfNeeded()
    await coach.evaluate((im) => im.decode())
    const size = await p.locator('#milk-pass video').evaluate(async (v) => {
      await new Promise((resolve, reject) => {
        v.onloadedmetadata = resolve
        v.onerror = reject
        v.load()
      })
      return v.videoWidth
    })
    assert.equal(size, 768)
    assert.equal((await metrics())[0], width)
    for (const section of ['#milk-lots', '#rod-wash']) {
      await p.locator(section + ' summary').click()
      await p.locator(section + ' img').evaluateAll((images) =>
        Promise.all(
          images.map((i) => {
            i.loading = 'eager'
            return i.decode()
          }),
        ),
      )
      assert.equal((await metrics())[0], width)
    }
    for (const [value, amount] of [
      ['2', '¥96.82'],
      ['0', '−¥12.62'],
      ['1', '¥30.52'],
    ]) {
      await p.locator('#milk-quota').selectOption(value)
      assert.ok((await p.locator('#milk-result').innerText()).includes(amount))
      assert.equal((await metrics())[0], width)
    }
    await p.locator('#depth-study summary').click()
    const bars = p.locator('#depth-bars>div')
    assert.equal(await bars.count(), 5)
    assert.match(await bars.nth(3).innerText(), /后门加冰 2 份/)
    await p.locator('#depth-position').selectOption({ index: 0 })
    assert.doesNotMatch(await p.locator('#depth-bars').innerText(), /后门/)
    assert.equal((await metrics())[0], width)
    await p.locator('#tea-temperature > summary').click()
    const heat = p.locator('#tea-temperature')
    assert.match(await heat.innerText(), /双珠暖茉莉/)
    // A taller story can put the next lazy image outside the preload window.
    for (const src of ['infusion.jpg', 'warm-pocket.jpg']) {
      const photo = heat.locator('img[src="docs/screenshots/' + src + '"]')
      await photo.scrollIntoViewIfNeeded()
      await photo.evaluate((im) => im.decode())
    }
    await heat.locator('details > summary').click()
    assert.match(await heat.innerText(), /四格相距 1.28 米/)
    for (const href of await heat
      .locator('a')
      .evaluateAll((nodes) => nodes.map((n) => n.href)))
      await access(new URL(href))
    assert.equal((await metrics())[0], width)
    await p.locator('#carton-scenes summary').click()
    await viewImages(p.locator('#carton-scenes img'))
    assert.equal((await metrics())[0], width)
    await p.locator('#school-sample summary').click()
    await p.locator('#school-sample video').evaluate(async (v) => {
      await v.play()
      v.pause()
    })
    assert.equal((await metrics())[0], width)
    await p.locator('#night-pair summary').click()
    const pair = p.locator('#night-pair img')
    assert.deepEqual(
      await pair.evaluateAll((images) =>
        images.map((i) => i.getAttribute('src').split('/').pop()),
      ),
      ['mixed-manual.jpg', 'mixed-stand.jpg', 'mixed-lesson.jpg'],
    )
    await viewImages(pair)
    assert.equal((await metrics())[0], width)
    await p.locator('nav a[href="#archive"]').click()
    assert.ok((await metrics())[2] < 2500)
    assert.deepEqual(
      await p
        .locator('img[src^="docs/screenshots/street-"]')
        .evaluateAll((images) =>
          images.map((image) => image.getAttribute('src').split('/').pop()).sort(),
        ),
      ['approach', 'cup', 'heat', 'next', 'queue', 'rain', 'rider'].map(
        (name) => 'street-' + name + '.jpg',
      ),
    )
    // The street images are deliberately folded. Verify their
    // assets without requiring the reader to download the entire archive.
    await p.locator('img[src^="docs/screenshots/street-"]').evaluateAll((images) =>
      Promise.all(
        images.map(async (image) => {
          const sample = new Image()
          sample.src = image.src
          await sample.decode()
          if (!sample.naturalWidth) throw Error(image.src)
        }),
      ),
    )
    const visible = p.locator('#entries>details:visible')
    assert.equal(await visible.count(), 8)
    for (const [query, title] of [
      ['0.0.393', '当班退杯签'],
      ['街坊结余', '梁叔回访'],
      ['贴右墙', '端杯与交接'],
    ]) {
      await p.locator('#keywords').fill(query)
      assert.ok(
        (await visible.locator(':scope>summary').allTextContents()).some((t) =>
          t.includes(title),
        ),
        query,
      )
    }
    await p.locator('#keywords').fill('蓝带已付款')
    assert.equal(await visible.count(), 1)
    await visible.locator(':scope>summary').click()
    for (const shot of [
      'sleeve-pass',
      'pack-pass',
      'parcels-held',
      'roll-pass',
    ]) {
      const image = visible.locator('img[src="docs/screenshots/' + shot + '.jpg"]')
      await image.scrollIntoViewIfNeeded()
      await image.evaluate((i) => i.decode())
      assert.equal(await image.evaluate((i) => i.naturalWidth), 1000)
    }
    await p.locator('#keywords').fill('冰沙')
    console.log('冰沙', await visible.count())
    await p.locator('#unfold').evaluate((el) => {
      if (!el.hidden) el.click()
    })
    const item = p
      .locator('#entries>details')
      .filter({ has: p.locator('#slush-clock') })
    await item.locator(':scope>summary').click({ timeout: 3000 })
    await p.locator('#slush-clock').evaluate((el) => {
      el.value = 1
      el.dispatchEvent(new Event('input'))
    })
    assert.equal((await metrics())[0], width)
    assert.equal(await p.locator('#slush-clock').inputValue(), '1')
    await p.locator('#keywords').fill('无此关键词')
    assert.equal(await visible.count(), 0)
    await p.locator('[data-find=""]').click()
    assert.equal(await visible.count(), 8)
    await p.locator('#unfold').click()
    await p.evaluate(() =>
      document
        .querySelectorAll('#entries details')
        .forEach((d) => (d.open = true)),
    )
    const switches = p.locator('#week-comparison input')
    const chart = p.locator('#week-routes')
    // staff-relay.test.js independently checks this dataset against played shifts.
    const routes = JSON.parse(await p.locator('#week-data').textContent())
    for (const [choice, equipment] of [
      [null, '原配'],
      [0, '台上制冰'],
      [1, '台上制冰＋撑袋架'],
      [0, '撑袋架'],
    ]) {
      if (choice !== null) await switches.nth(choice).click()
      const rows = routes.filter((row) => row.equipment === equipment)
      assert.equal(rows.length, 3)
      const fastest = Math.min(...rows.map((row) => row.seconds))
      assert.deepEqual(
        await chart.locator(':scope > div > b').allTextContents(),
        rows.map(
          ({ route, seconds }) =>
            route +
            '　' +
            seconds +
            ' 秒' +
            (seconds === fastest ? ' · 最快' : ''),
        ),
      )
      assert.equal((await metrics())[0], width)
    }
    console.log('全开', await metrics())
    assert.equal((await metrics())[0], width)
    assert.deepEqual(errors, [])
    await p.close()
  }
} finally {
  await browser.close()
}

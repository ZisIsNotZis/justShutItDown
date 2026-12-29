import { nextShift } from '../../tools/shift-replay.mjs'
import { counter } from '../../tools/velvet-fixture.mjs'
import { guardCareer } from '../../tools/guard-career.mjs'
import { latteMorning } from '../../tools/sim/simulate-regular.mjs'
import { act, tick } from '../../src/shop.js'
import { followGuide } from './follow-guide.mjs'
import { openShop } from './browser-fixture.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
const repeat = process.argv.includes('--repeat')
async function run(previous) {
  const earned = repeat || process.argv.includes('--earned')
  const pearls = repeat || process.argv.includes('--pearls')
  const drink = pearls ? 'pearlCloud' : 'cloud'
  const s =
    previous ?? (earned ? guardCareer(drink, false, 3881072720) : counter())
  if (previous) {
    assert.equal(s.day, 8)
  } else if (earned) {
    assert.deepEqual(
      s.history.map((d) => d.cups),
      [42, 9, 3, 2, 2],
    )
    latteMorning(s)
    act(s, '订奶', 0)
    tick(s, 24)
    act(s, '收奶', 0)
    act(s, '奶架', 0)
  } else {
    act(s, '上架' + drink, 0)
    const first = { drink, ice: true, sugar: 1 }
    s.book.people = {
      小区保安: {
        ...first,
        back: s.day,
        visits: 4,
        streak: 4,
        reservedFrom: 77,
        party: [first, { drink: 'latte', ice: true, sugar: 1 }],
      },
    }
  }
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  const booked = repeat || process.argv.includes('--booked')
  const control = process.argv.includes('--instant')
  if (!earned && (booked || control)) s.money += 68
  const team = repeat || process.argv.includes('--team')
  if (team) {
    act(s, '请店员', 0)
    act(s, '店员装袋', 0)
  }
  const order = s.book.queue[0]
  if (earned) {
    assert.equal(order.event, '交班')
    assert.equal(order.qty, 8)
    console.log(order.note)
  }
  const { p, enter, errors } = await openShop(browser)
  await p.route('**/main.js*', async (route) => {
    const response = await route.fetch()
    const body = (await response.text()).replace(
      'r.render(scene, cam)',
      `
 scene.updateMatrixWorld();cam.updateMatrixWorld()
 if(window.replay){r.render(scene,cam)}
 else if(s.shaker?.booking && s.slots[11]?.shakes===4 && s.slots[12]?.shakes===4 && !s.shaker.jobs[12] && !window.blue){window.blue=JSON.stringify(s)}
 if(${team && pearls && (booked || control)} && !window.replay){
   const w=s.staff
   const t=window.passage??={closest:Infinity}
   const d=Math.hypot(w.x-cam.position.x,w.z-cam.position.z)
   t.closest=Math.min(t.closest,d)
   for(const b of Object.values(s.bays))for(const c of b?.cups??[]){
     if(c.label.n===1)t.until??=c.foamUntil
     if(b.cups.length===4)t.full??=s.time
   }
   if(s.served>=4)t.checked??=s.time
   if(t.until && !t.full && w.hands.some(c=>c?.label?.n===3)){
     if(cam.position.x>w.x && d<0.66)t.met??=s.time
     if(t.met && cam.position.x<w.x)t.passed??=s.time
   }
 }
 for(const c of s.hands){
   if(c?.shakenAt!=null)(window.strokes??=new Set()).add([c.label?.n,c.shakenAt].join(':'))
 }
 const cloud=s.hands.find(c=>c?.label?.drink==='${drink}')
 if(!window.shot && cloud?.foamUntil && s.time-cloud.shakenAt>0.16){r.render(scene,cam);window.shot=r.domElement.toDataURL("image/jpeg",0.95)}
 `,
    )
    await route.fulfill({ response, body })
  })
  await p.addInitScript((s) => {
    window.replay = sessionStorage.blue
    localStorage.tea1 = window.replay || JSON.stringify(s)
    localStorage.removeItem('coach')
  }, s)
  await p.reload()
  await enter()
  const states = await p.evaluate((drink) => {
    point(-0.465, drink === 'cloud' ? 2.678 : 1.083, 3.08 - 3.24)
    onmousemove({ movementX: Math.PI / 0.002, movementY: 0 })
    step(0.05)
    click()
    const off = read().book.off[drink]
    click()
    onmousemove({ movementX: -Math.PI / 0.002, movementY: 0 })
    step(0.05)
    return [off, read().book.off[drink]]
  }, drink)
  assert.deepEqual(states, [true, false])
  if (!previous && (booked || control))
    assert.ok(
      await p.evaluate((booked) => {
        point(0.69, 0.69, 0.615)
        click()
        step(0.1)
        if (booked) click(2)
        return read().shaker && !!read().shaker.booking === booked
      }, booked),
    )
  if (earned) await p.keyboard.press('h')
  const trail = await followGuide(p, false, true, 2200, order.id)
  const result = await p.evaluate(() => [
    read().served,
    read().ledger.errors,
    read().ledger.flows.售茶,
  ])
  console.log(result, trail.filter((l) => l.includes('摇')).slice(-10))
  console.log(
    await p.evaluate(() => [read().time, read().shaker, window.strokes?.size]),
  )
  assert.deepEqual(result, [8, 0, pearls ? 8400 : 8000])
  if (earned) {
    const review = await p.evaluate(() => read().book.reviews[0])
    console.log(review)
    if (previous) {
      assert.equal(await p.evaluate(() => read().cupStock), 0)
      assert.ok(
        review.reason.includes(
          '上回等了' + order.previousWait + '秒，这回' + review.wait + '秒',
        ) || review.reason.includes('两回都等了' + review.wait + '秒'),
      )
    }
    assert.match(review.reason, previous ? /第10天/ : /第8天/)
  }
  if (!previous && team && pearls && (booked || control)) {
    const path = await p.evaluate(() => window.passage)
    console.log(path)
    assert.ok(path.closest >= 0.49 - 1e-7)
    assert.ok(path.checked > path.full && path.checked < path.until)
    if (booked) assert.ok(path.passed - path.met < 1)
  }
  const finalState = await p.evaluate(() => read())
  const { writeFileSync } = await import('node:fs')
  if (team) assert.equal(await p.evaluate(() => read().staff.packed), 8)
  if (booked) {
    assert.equal(
      await p.evaluate(() => read().shaker.finished),
      previous ? 8 : team ? 4 : 2,
    )
    assert.ok(await p.evaluate(() => (sessionStorage.blue = window.blue || '')))
    await p.reload()
    await enter()
    const cups = await p.evaluate(() => {
      point(1.86, 1.02, 0.42)
      return read()
        .slots.slice(11, 13)
        .map((c) => c.shakes)
    })
    assert.deepEqual(cups, [4, 4])
    if (!team)
      await p.screenshot({
        path: pearls ? 'timed-pearl-cloud.jpg' : 'timed-shaker.jpg',
        quality: 95,
      })
  } else if (!team && !control)
    writeFileSync(
      earned && pearls
        ? 'changeover.jpg'
        : earned
          ? 'changeover-plain.jpg'
          : pearls
            ? 'pearl-cloud.jpg'
            : 'cloud.jpg',
      Buffer.from(
        (await p.evaluate(() => window.shot)).split(',')[1],
        'base64',
      ),
    )
  assert.deepEqual(errors, [])
  await p.close()
  return finalState
}
try {
  const end = await run()
  if (repeat) {
    const next = nextShift(end)
    assert.equal(next.book.people.小区保安.shiftWait, end.book.reviews[0].wait)
    const small = nextShift(end, true)
    const [largeDay, smallDay] = [next, small].map((s) => s.history[0])
    assert.equal(largeDay.lastBrew.cents, 200)
    assert.equal(largeDay.closingTea - smallDay.closingTea, 2000)
    assert.equal(smallDay.flows.售茶, largeDay.flows.售茶)
    assert.equal(smallDay.net - largeDay.net, 216)
    console.log(
      '第七天',
      largeDay.lastBrew,
      smallDay.closingTea,
      smallDay.net - largeDay.net,
    )
    const a = await run(next)
    const b = await run(small)
    console.log('第八天余茶', a.tea, b.tea)
    assert.ok(Math.abs(a.tea - b.tea - 1000) < 5)
  }
} finally {
  await browser.close()
}

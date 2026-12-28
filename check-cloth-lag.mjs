import assert from 'node:assert/strict'

export async function clothLag(a, b, wait) {
  const balance = await a.evaluate(() => snap.s.money)
  for (const p of [a, b]) await p.evaluate(() => {
    window.lag = () => {
      const socket = wire, send = socket.send.bind(socket)
      socket.send = raw => setTimeout(() => {
        if (socket.readyState === 1) send(raw)
      }, 180)
    }
  })
  await a.evaluate(() => {
    point(-.92, 1.44, .045)
    lag()
    click()
    click()
  })
  await wait(a, () => snap.s.hands[0]?.tool === '捣棒' && /余料/.test(lastReply))
  await wait(b, () => snap.s.partner.hands[0]?.tool === '捣棒')
  await a.evaluate(() => {
    click()
    click()
  })
  await wait(a, () => !snap.s.hands[0] && /余料/.test(lastReply))
  await wait(b, () => !snap.s.partner.hands[0])
  await b.evaluate(() => {
    point(2.94, .6, .67)
    lag()
    click(2)
    click(2)
  })
  await wait(b, () => snap.s.hands[1]?.tool === '抹布' && /状态变了/.test(lastReply))
  await wait(a, () => snap.s.partner.hands[1]?.tool === '抹布')
  await b.evaluate(() => {
    point(.235, 1.316, .142)
    click(2)
    click(2)
  })
  await wait(a, () => snap.s.clean.cloth === 2 && !snap.s.clean.sensorSmear)
  await b.evaluate(() => {
    window.oldWire = wire
    wire.close()
  })
  await wait(b, () => window.snapshotWire === wire && wire !== oldWire, 9000)
  await b.evaluate(() => document.onpointerlockchange())
  await wait(a, () => snap.peer === '上工')
  assert.deepEqual(await b.evaluate(() => [snap.s.hands[1]?.tool, snap.s.clean.cloth]), ['抹布', 2])
  await b.evaluate(() => {
    point(2.94, .6, .67)
    lag()
    click(2)
    click(2)
  })
  await wait(b, () => !snap.s.hands[1] && snap.s.clean.hands[1] && /状态变了/.test(lastReply))
  await b.evaluate(() => {
    point(2.94, 1.066, .256)
    click(2)
  })
  await wait(b, () => !snap.s.clean.hands[1])
  await wait(a, () => !snap.s.partner.hands[1] && !snap.s.clean.cloth)
  await wait(a, () => snap.s.ledger.handRinses === 1)
  assert.equal(await a.evaluate(() => snap.s.money), balance)
  await b.evaluate(() => {
    point(4.04, .75, .58)
    click(2)
  })
  for (const p of [a, b]) {
    await wait(p, () => snap.s.phase === "closed")
    assert.equal(await p.evaluate(() => snap.s.history.length), 1)
    assert.ok(await p.evaluate(() => snap.s.history[0].closing === Math.round(snap.s.money * 100)))
  }
}

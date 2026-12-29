// Runs inside the instrumented shop, on the browser's real animation clock.
export async function counterMotion({ pads, laps }) {
  const { cam, s, r } = window.inspectShop
  const rows = []
  const frame = () => new Promise((resolve) => requestAnimationFrame(resolve))
  for (let i = 0; i < 12; i++) await frame()
  let last = await frame()
  async function sample(action) {
    const now = await frame()
    rows.push([action, now - last, ...window.timing, r.getPixelRatio()])
    last = now
  }
  function look(yaw, pitch) {
    onmousemove({
      movementX: (cam.rotation.y - yaw) / 0.002,
      movementY: (cam.rotation.x - pitch) / 0.002,
    })
  }
  async function approach(i) {
    const [x, z] = pads[i]
    const direction = Math.sign(x - cam.position.x)
    const code = direction > 0 ? 'KeyD' : 'KeyA'
    look(0, -0.43)
    if (Math.abs(x - cam.position.x) > 0.09) onkeydown({ code })
    for (let k = 0; k < 240 && direction * (x - cam.position.x) > 0.09; k++)
      await sample('walk')
    onkeyup({ code })
    const dx = x - cam.position.x,
      dz = cam.position.z - z
    if (Math.abs(dx) > 0.16) throw Error('走位失准 ' + dx)
    look(
      -Math.atan2(dx, dz),
      -Math.atan2(
        cam.position.y - (s.slots[i] ? 1.06 : 0.94),
        Math.hypot(dx, dz),
      ),
    )
    await sample('aim')
  }
  for (let lap = 0; lap < laps; lap++) {
    const left = lap % 2 ? 12 : 3,
      right = 15 - left
    await approach(left)
    for (const i of [left, right]) {
      const button = i === 3 ? 0 : 2,
        h = button ? 1 : 0
      const original = s.slots[i]?.label
      if (!original) throw Error('无签 ' + i)
      for (const take of [true, false]) {
        onmousedown({ button })
        onmouseup({ button })
        for (let j = 0; j < 10; j++) await sample(take ? 'pick' : 'place')
        if ((take ? s.hands[h] : s.slots[i])?.label !== original)
          throw Error(
            '取放未命中 ' +
              [
                i,
                take,
                cam.position.x,
                document.querySelector('#tips').innerText,
              ],
          )
        if (take) {
          for (let j = 1; j <= 40; j++) {
            look(
              (i === 3 ? -1 : 1) * Math.PI * Math.sin((Math.PI * j) / 40),
              -0.43,
            )
            await sample('turn')
          }
          await approach(i)
        }
      }
      if (i === left) await approach(right)
    }
  }
  return {
    rows,
    scale: r.getPixelRatio(),
    packed: Object.values(s.bays).reduce(
      (a, b) => a + (b?.cups.length ?? 0),
      0,
    ),
    samples: r.getContext().getParameter(r.getContext().SAMPLES),
    time: s.time,
    cups: s.slots.filter(Boolean).length,
    labels: s.printer.roll.length,
  }
}

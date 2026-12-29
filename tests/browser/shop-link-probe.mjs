// Test-only FIFO delay on both directions of the actual /play WebSockets.
// Keep ordered delivery even when a later frame draws a shorter jitter.
export async function delayShopLink(page, seat) {
  const stats = { up: 0, down: 0, holds: 0 }
  let trigger
  let resumeAt = 0
  await page.routeWebSocket('**/play', (route) => {
    const server = route.connectToServer()
    function pipe(from, to, side, base) {
      let tail = 0
      const queue = []
      let timer
      function drain() {
        const now = performance.now()
        while (queue.length && queue[0].at <= now) {
          to.send(queue.shift().data)
          stats[side]++
        }
        timer = queue.length
          ? setTimeout(drain, Math.max(1, queue[0].at - now))
          : null
      }
      from.onMessage((data) => {
        const now = performance.now()
        if (side === 'up' && trigger && JSON.parse(data).id === trigger.id) {
          resumeAt = now + trigger.ms
          stats.holds++
          trigger = null
        }
        const jitter = [0, 15, 40, 5, 25][(stats[side] + queue.length) % 5]
        tail = Math.max(tail, now + base + jitter, resumeAt)
        queue.push({ data, at: tail })
        if (!timer) timer = setTimeout(drain, tail - now)
      })
      return () => {
        clearTimeout(timer)
        queue.length = 0
      }
    }
    const clearUp = pipe(route, server, 'up', seat ? 70 : 45)
    const clearDown = pipe(server, route, 'down', seat ? 55 : 80)
    function close(peer, code, reason) {
      clearUp()
      clearDown()
      peer.close(code === 1005 || code === 1006 ? {} : { code, reason })
    }
    route.onClose((code, reason) => close(server, code, reason))
    server.onClose((code, reason) => close(route, code, reason))
  })
  return {
    hold(id, ms = 1100) {
      if (trigger) throw Error('尚未发出指定动作')
      trigger = { id, ms }
    },
    stats,
  }
}

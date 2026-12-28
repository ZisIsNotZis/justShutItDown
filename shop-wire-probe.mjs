// Loopback only. Leave both ends of old TCP streams open but silent.
// Unlike dropping JS events this also stops native pongs and close frames.
import { createServer, connect } from 'node:net'
import { once } from 'node:events'

export async function wireProbe(address) {
  const url = new URL(address)
  const port = Number(url.port)
  const streams = new Map()
  const relay = createServer(client => {
    const host = connect(port, '127.0.0.1')
    streams.set(client, host)
    const close = () => {
      streams.delete(client)
      client.destroy()
      host.destroy()
    }
    for (const socket of [client, host]) {
      socket.on('error', close)
      socket.on('close', close)
    }
    client.pipe(host).pipe(client)
  })
  relay.listen(0, '127.0.0.1')
  await once(relay, 'listening')
  url.port = relay.address().port
  return {
    address: url.href,
    interrupt() {
      for (const [client, host] of streams) {
        client.unpipe(host)
        host.unpipe(client)
        client.pause()
        host.pause()
      }
    },
    close() {
      relay.close()
      for (const [client, host] of streams) {
        client.destroy()
        host.destroy()
      }
    },
  }
}

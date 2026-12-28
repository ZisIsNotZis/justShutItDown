import { networkInterfaces } from 'node:os'
import { isIPv4 } from 'node:net'
import { createInterface } from 'node:readline/promises'

export function lanAddresses(interfaces) {
  const choices = new Map()
  for (const [name, addresses] of Object.entries(interfaces)) {
    for (const { internal, address } of addresses ?? []) {
      if (internal || !isIPv4(address)) continue
      const [a, b] = address.split('.').map(Number)
      if (
        a === 10 ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168)
      )
        choices.set(address, name)
    }
  }
  return [...choices].map(([address, name]) => ({ address, name }))
}

export async function bindAddress() {
  if (process.env.TEA_HOST) return process.env.TEA_HOST
  if (!process.argv.includes('--lan')) return '127.0.0.1'
  const choices = lanAddresses(networkInterfaces())
  if (!choices.length)
    throw Error(
      '未找到局域网 IPv4 地址。请检查网络，或去掉 --lan 在本机上工。',
    )
  if (choices.length === 1) return choices[0].address
  console.log('选择搭档所在的可信局域网。只监听选中的地址。')
  choices.forEach(({ name, address }, i) => console.log(i + 1, name, address))
  if (!process.stdin.isTTY)
    throw Error('有多个网络，请用 TEA_HOST 指定上面一个地址。')
  const prompt = createInterface({
    input: process.stdin,
    output: process.stdout,
  })
  try {
    for (;;) {
      const n = (await prompt.question('输入网络序号，回车取消开店 > ')).trim()
      if (!n) return null
      if (/^[1-9]\d*$/.test(n) && choices[n - 1]) return choices[n - 1].address
    }
  } finally {
    prompt.close()
  }
}

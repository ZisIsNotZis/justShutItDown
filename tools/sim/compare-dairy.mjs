import { handover } from '../mixed-sugar.mjs'
import { act, tick } from '../../src/shop.js'
for (const mode of [
  '玩家配好',
  '阿满手压',
  '阿满读签',
  '双手手压',
  '双手读签',
]) {
  const s = handover(mode.endsWith('读签'))
  if (mode === '玩家配好') {
    for (const i of [8, 9]) {
      act(s, i, 0)
      act(s, '鲜奶', 0)
      act(s, '糖泵', 0)
      if (i === 9) act(s, '糖泵', 0)
      act(s, i, 0)
    }
  } else act(s, '店员奶糖', 0)
  if (mode.startsWith('双手')) for (let i = 0; i < 3; i++) act(s, '接杯区域', 0)
  const start = s.time
  while (s.staff.served < 2 && s.time < start + 40) tick(s, 0.1)
  if (s.staff.served !== 2) throw Error(mode + ' 未完成')
  console.log(
    mode,
    (s.time - start).toFixed(1) + ' 秒',
    s.staff.walked.toFixed(2) + ' 米',
    s.ledger.flows.售茶 / 100 + ' 元',
  )
}

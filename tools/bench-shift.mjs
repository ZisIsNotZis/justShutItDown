import { redTeam } from './red-handoff.mjs'
import { act } from '../src/shop.js'
import { moveStation, spareBench } from '../src/layout.js'

export function stagedBench(module, assign = true) {
  const s = redTeam()
  if (module) {
    moveStation(s, module)
    moveStation(s, '后台')
  }
  act(s, '动线屏', 0)
  for (const [h, i] of spareBench(s).entries()) {
    act(s, 8 + h, h)
    act(s, i, h)
  }
  act(s, '店员红壶', 0)
  act(s, '店员接红茶', 0)
  if (assign) act(s, '空台接杯', 1)
  return s
}

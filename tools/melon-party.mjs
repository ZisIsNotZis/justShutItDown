import { counter } from './velvet-fixture.mjs'
import { act } from '../src/shop.js'
// Start at opening with one returning guest and a confirmed group booking.
export function melonParty() {
  const s = counter()
  act(s, '上架melonFoam', 0)
  const first = { drink: 'melonFoam', ice: true, sugar: 1 }
  s.book.people = {
    小区保安: {
      ...first,
      back: s.day,
      visits: 4,
      streak: 4,
      reservedFrom: 77,
      party: [
        first,
        { drink: 'jasmine', ice: false, sugar: 0 },
        { drink: 'latte', ice: true, sugar: 1 },
      ],
    },
  }
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  return s
}

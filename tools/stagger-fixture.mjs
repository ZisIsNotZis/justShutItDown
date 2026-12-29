import { fresh } from '../src/shop.js'
export function chats() {
  const s = fresh()
  s.day = 10
  for (const [i, guest] of ['小区保安', '楼上会计', '跑团老秦'].entries()) {
    const party = ['jasmine', 'latte', 'boba'].map((drink) => ({
      drink,
      ice: true,
      sugar: 1,
    }))
    s.book.people ??= {}
    s.book.people[guest] = {
      ...party[0],
      party,
      back: s.day,
      reservedFrom: 110 + i,
      visits: 4,
      streak: 4,
      last: 9,
    }
  }
  return s
}

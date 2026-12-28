import { recipe, adjustableSyrup, doublePages } from './drinks.js'
import { availableSuggestion } from './suggestions.js'
import { traffic } from './traffic.js'

function hotBase(s, n, jasmine, black) {
  const off = s.book.off
  if (off?.[black] !== false) return jasmine
  if (off[jasmine] !== false) return black
  return (s.book.seed == null ? n % 32 >= 16 : draw(s.book.seed, n, 34) < 0.5)
    ? black : jasmine
}

// Vary the temperature preference, retaining the same visitor and budget.
function warmChance(sky, rain, heat, normal) {
  if (sky === '冷') return 0.86
  if (sky === '凉') return 0.54
  return sky === '雨' ? rain : sky === '热' ? heat : normal
}
const iceChance = { 热: 0.9, 雨: 0.45, 凉: 0.4, 冷: 0.18 }

// Address draws by visit and purpose. Replaying a save, skipping an item or
// declining a substitute must not consume entropy from the next order.
function draw(seed, n, channel) {
  let x =
    seed ^ Math.imul(n + 1, 0x9e3779b1) ^ Math.imul(channel + 1, 0x85ebca77)
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}
const preferences = [
  'melon',
  'foam',
  'jasmine',
  'latte',
  'boba',
  'snow',
  'boba',
  'latte',
  'melon',
  'pink',
  'sunset',
  'pearlSnow',
]

// The first few arrivals teach the counter. Unseeded saves retain their old route.
function scripted(n) {
  return {
    person: n % 4,
    passing: n % 4,
    budget: Math.floor(n / 8) % 3,
    photo: Math.floor(n / 16) % 2 === 0,
    rider: n % 12 === 10,
    design: n % 12 === 8,
    drink: [
      'melon',
      'melon',
      'jasmine',
      'latte',
      'boba',
      n % 16 === 13 ? 'sunset' : n % 32 === 21 ? 'pearlSnow' : 'snow',
      'boba',
      n % 16 === 15 ? 'pink' : 'latte',
    ][n % 8],
    velvet: n % 8 === 0,
    slush: n >= 4 && n % 8 === 0,
    foam: n % 8 === 1,
    ice: n % 3 !== 1,
    half: n % 3 === 0,
    double: n % 8 === 6,
  }
}
function varied(s, n) {
  const seed = s.book.seed
  const pick = (stream, size) => Math.floor(draw(seed, n, stream) * size)
  const { name, sky } = traffic(s.day, s.time)
  const drink = preferences[pick(0, preferences.length)]
  // One delivery and one design-office opportunity per block. Their order
  // is independent of walk-in choices, and neither displaces the tutorial.
  const block = Math.floor((n - 4) / 12),
    slot = (n - 4) % 12
  const rider = 4 + Math.floor(draw(seed, block, 10) * 8)
  const design =
    4 + ((rider - 4 + 1 + Math.floor(draw(seed, block, 11) * 7)) % 8)
  const student = name === '放学' && draw(seed, n, 12) < 0.4
  return {
    person: student ? 1 : pick(1, 4),
    passing: pick(2, 4),
    budget: pick(3, 3),
    photo: draw(seed, n, 4) < 0.5,
    rider: slot === rider,
    design: slot === design,
    drink,
    velvet: drink === 'melon' && draw(seed, n, 5) < 0.65,
    slush: draw(seed, n, 13) < (sky === '热' ? 0.2 : sky === '冷' ? 0.02 : 0.085),
    foam: false,
    ice: draw(seed, n, 6) < (iceChance[sky] ?? 0.67),
    half: draw(seed, n, 7) < 0.43,
    double: draw(seed, n, 8) < 0.35,
  }
}
export function asksLessSyrup(s, n) {
  return s.book.seed != null && n >= 4 && draw(s.book.seed, n, 26) < 0.25
}
export function asksNoIce(s, n) {
  return s.book.seed != null && draw(s.book.seed, n, 14) < 0.18
}
export function visitorAt(s, n) {
  const v = s.book.seed == null || n < 4 ? scripted(n) : varied(s, n)
  const offered = (key) => !s.book.off?.[key] || availableSuggestion(s, key)
  // Old shift snapshots may predate the red station entirely.
  const redOffered = key => s.book.off?.[key] === false || availableSuggestion(s, key)
  if (s.blender && v.velvet && offered('velvet')) v.drink = 'velvet'
  if (v.foam && (n > 1 || s.book.off?.melon) && (offered('foam') || redOffered('blackFoam')))
    v.drink = 'foam'
  if (
    s.blender &&
    offered('slush') &&
    (v.slush || (v.velvet && !offered('velvet')))
  )
    v.drink = 'slush'
  if (
    n >= 4 &&
    (v.foam || v.drink === 'foam') &&
    s.book.off?.melonFoam === false &&
    (s.book.seed == null || draw(s.book.seed, n, 15) < 0.5)
  )
    v.drink = 'melonFoam'
  if (
    s.blender &&
    v.velvet &&
    s.book.off?.pearlVelvet === false &&
    (!offered('velvet') ||
      (s.book.seed == null ? n % 16 === 0 : draw(s.book.seed, n, 16) < 0.4))
  )
    v.drink = 'pearlVelvet'
  if (
    n >= 4 &&
    v.drink === 'latte' &&
    (s.book.off?.cloud === false || redOffered('blackCloud')) &&
    (s.book.seed == null || draw(s.book.seed, n, 17) < 0.5)
  )
    v.drink = 'cloud'
  if (v.drink === 'latte' && !v.rider && (s.book.off?.warmLatte === false || s.book.off?.warmBlackMilk === false)) {
    const sky = traffic(s.day, s.time).sky
    if (
      s.book.seed == null
        ? n % 16 === 3
        : draw(s.book.seed, n, 23) <
          warmChance(sky, 0.7, 0.12, 0.35)
    ) {
      v.drink = hotBase(s, n, 'warmLatte', 'warmBlackMilk')
      v.ice = false
    }
  }
  const hotCitrus = s.book.off?.warmLemon === false || s.book.off?.hotBlackLemon === false
  // Pick the service temperature before offering the cold citrus branches.
  // Keep a cold route available when every variant is listed.
  if (
    n >= 2 &&
    !v.rider &&
    v.drink === 'jasmine' &&
    (s.book.off?.warm === false ||
      s.book.off?.hotPearl === false ||
      hotCitrus)
  ) {
    const sky = traffic(s.day, s.time).sky
    const wantsHot =
      s.book.seed == null
        ? n % 32 === 2
        : draw(s.book.seed, n, 21) <
          warmChance(sky, 0.65, 0.12, 0.32)
    if (wantsHot) {
      const lemon =
        hotCitrus &&
        ((s.book.off?.warm !== false && s.book.off?.hotPearl !== false) ||
          (s.book.seed == null
            ? n % 128 === 66
            : draw(s.book.seed, n, 27) < 0.35))
      v.drink = lemon
        ? 'warmLemon'
        : s.book.off?.hotPearl === false &&
            (s.book.off?.warm !== false ||
              (s.book.seed == null
                ? n % 64 === 34
                : draw(s.book.seed, n, 22) < 0.4))
          ? 'hotPearl'
          : 'warm'
      v.ice = false
    }
  }
  if (
    n >= 2 &&
    v.drink === 'jasmine' &&
    !v.rider &&
    (s.book.off?.lemon === false || s.book.off?.blackLemon === false) &&
    (s.book.seed == null || draw(s.book.seed, n, 18) < 0.65)
  )
    v.drink = 'lemon'
  if (v.drink === 'lemon' || v.drink === 'warmLemon') {
    const red = v.drink === 'lemon' ? 'blackLemon' : 'hotBlackLemon'
    if (s.book.off?.[red] === false &&
        (s.book.off[v.drink] !== false ||
          (s.book.seed == null ? n % 32 === 2 : draw(s.book.seed, n, 33) < 0.5)))
      v.drink = red
  }
  if (v.drink === 'boba' && !v.rider && (s.book.off?.warmBoba === false || s.book.off?.warmBlackPearl === false)) {
    const sky = traffic(s.day, s.time).sky
    if (
      s.book.seed == null
        ? n % 16 === 4 || n % 16 === 6
        : draw(s.book.seed, n, 24) <
          warmChance(sky, 0.7, 0.1, 0.35)
    ) {
      v.drink = hotBase(s, n, 'warmBoba', 'warmBlackPearl')
      v.ice = false
    }
  }
  if (
    n >= 4 &&
    v.drink === 'boba' &&
    (s.book.seed != null || !v.double) &&
    s.book.off?.pearlCloud === false &&
    (s.book.seed == null || draw(s.book.seed, n, 19) < 0.5)
  )
    v.drink = 'pearlCloud'
  if (
    n >= 2 &&
    !v.rider &&
    ['lemon', 'jasmine'].includes(v.drink) &&
    s.book.off?.melonLemon === false &&
    (s.book.seed == null ? n % 16 === 2 : draw(s.book.seed, n, 20) < 0.5)
  )
    v.drink = 'melonLemon'
  if (
    s.blender &&
    offered('pearlSlush') &&
    (v.slush || (v.velvet && !offered('velvet'))) &&
    (!offered('slush') ||
      v.double ||
      (s.book.seed == null ? n % 16 === 8 : draw(s.book.seed, n, 21) < 0.45))
  )
    v.drink = 'pearlSlush'
  if (n >= 4 && (v.drink === 'pink' || v.drink === 'sunset')) {
    const richer = v.drink === 'pink' ? 'pearlPink' : 'pearlSunset'
    if (
      s.book.off?.[richer] === false &&
      (s.book.seed == null || draw(s.book.seed, n, 26) < 0.5)
    )
      v.drink = richer
  }
  if (n >= 3 && !v.design && (v.drink === 'latte' || v.drink === 'boba')) {
    const key = v.drink === 'latte' ? 'blackMilk' : 'blackPearl'
    if (
      s.book.off?.[key] === false &&
      (s.book.seed == null ||
        s.book.off[v.drink] ||
        draw(s.book.seed, n, 32) < 0.5)
    )
      v.drink = key
  }
  if (v.drink === 'foam' || v.drink === 'cloud') {
    const red = v.drink === 'foam' ? 'blackFoam' : 'blackCloud'
    if (redOffered(red) && (!offered(v.drink) ||
        (s.book.seed == null ? n % 16 < 8 : draw(s.book.seed, n, 34) < 0.5)))
      v.drink = red
  }
  const r = recipe(v)
  if (r.layered || r.foam || r.blended) v.ice = true
  v.sugar = r.layered
    ? 2
    : r.foam || r.blended
      ? 1
      : r.milk
        ? v.half
          ? 1
          : 2
        : 0
  if (
    s.book.seed != null &&
    n >= 4 &&
    !v.rider &&
    !v.design &&
    adjustableSyrup(r) &&
    draw(s.book.seed, n, 25) < 0.15
  )
    v.sugar = 0
  v.extraPearls = Object.hasOwn(doublePages, v.drink) && v.double
  return v
}

import { dutyControls } from './duty-controls.js'
import { plannedWater } from './prep-screen.js'
import { milkSlots } from './milk-lots.js'
import { switches } from './counter-controls.js'
import { packControls, sealStations } from './bag-seal.js'
import { pairStart } from './paired.js'
import { pourPad } from './decant.js'
import { refillPad } from './prep.js'
import { bays, pocketActions, occupant } from './bag-pocket.js'

// A place can be vacated and refilled with an indistinguishable cup between
// snapshots. Track changes of occupant, never changes to the recipe inside.
export function placeKey(id, h = 0) {
  if (id === '喊清运' || id === '扎袋' || id === '清果皮') return id
  if (id === '喊常清') return '店员清皮'
  if (h === 1 && id === '店员清皮') return '纸板回收'
  if (h === 1 && id === '店员管茶') return '茶包代订'
  if (milkSlots.includes(id) || id === '鲜奶') return '奶架序'
  if (id === '按单烧水' || id === '续烧一升' || id === '补到三升')
    return '补水开关'
  if (Object.hasOwn(switches, id)) return id
  if (id === '大口阀' || id === '壶座') return '壶座'
  if (id === '茶阀' || id === '小流量' || id === '排茶') return id
  const index = pourPad(id) ?? refillPad(id) ?? id
  if (Number.isInteger(index)) return index
  if (Object.hasOwn(sealStations, id)) return id
  if (Object.hasOwn(packControls, id)) return packControls[id].bay
  if (pocketActions.has(id)) return id
  if (typeof id === 'string' && Object.hasOwn(bays, id)) return id
}

export function trackPlaces() {
  const previous = new Map()
  const revisions = {}
  const stacks = new Map()
  let placement = null
  // A fresh seal changes the effect of a pull even if the cup hasn't moved.
  const states = new Map()
  function observe(key, item, state) {
    if (
      !previous.has(key) ||
      previous.get(key) !== item ||
      states.get(key) !== state
    ) {
      states.set(key, state)
      stacks.delete(key)
      previous.set(key, item)
      revisions[key] = (revisions[key] ?? 0) + 1
    }
  }
  let milk = []
  function observeMilk(s) {
    const shelf = s.dairy?.shelf ?? []
    if (shelf.length !== milk.length || shelf.some((c, i) => c !== milk[i]))
      milk = shelf.slice()
    observe(
      '奶架序',
      milk,
      shelf.findIndex((c) => c.clip),
    )
  }
  function observeControl(s, id) {
    observe(id, s.day, switches[id](s))
  }
  // A replacement liner can contain exactly the same amount. Preserve
  // identity across additions, including a teammate emptying the peel tub.
  function observeWaste(s) {
    const peel = s.prep?.rinds ? (s.prep.rindAt ?? '有皮') : null
    observe('扎袋', s.bin)
    observe('清果皮', s.prep, peel)
    observe(
      '喊清运',
      s.bin,
      [
        peel,
        !!s.staff?.active,
        !!s.prepper?.active,
        !!s.staff?.collection,
        !!s.prepper?.collection,
        !!(s.bin?.peels || s.bin?.tea || s.bin?.lemons),
      ].join('/'),
    )
  }
  function observeTap(s) {
    // Starting a pour depends on the cup under the tap. Closing remains
    // valid if someone pulls it away or throttles the flow.
    const cup = s.open ? null : s.slots[1]
    if (placement && (placement.cup !== cup || s.sensor)) placement = null
    const mode = s.open ? '开' : s.sensor ? '感应' : s.auto ? '定量' : '关'
    // Buying, filling and lifting share the same jug. A delayed click
    // must not open a newly bought valve or restart a stopped pour.
    const j = s.jug
    observe(
      '壶座',
      j?.dock,
      !j ? '未装' : j.running ? '开' : s.auto ? '定量' : '关',
    )
    observe('排茶', s.teaDate, s.feedSequence)
    observe('茶阀', cup, mode)
    observe('小流量', cup, s.open && s.trickle ? '细' : mode)
  }
  function observeSeal(s, id) {
    const bag = s.bays[sealStations[id].bay]
    observe(id, bag, bag?.sealed ? 'sealed' : bag?.sequence)
  }
  return {
    snapshot(s) {
      observeWaste(s)
      observeMilk(s)
      for (const id of Object.keys(switches)) observeControl(s, id)
      observeTap(s)
      for (const id of Object.keys(sealStations)) observeSeal(s, id)
      s.slots.forEach((item, i) => observe(i, item))
      for (const key of Object.keys(bays)) observe(key, s.bays[key])
      for (const [key, pocket] of pocketActions)
        observe(key, occupant(s, pocket), s.bays[pocket.bay]?.sealed)
      return { ...revisions }
    },
    // A two-hand sweep can send both actions from the same snapshot.
    // Only follow a stack placement by this connection on the same cup.
    apply(s, data, connection, run) {
      let error = this.changed(s, data)
      const index = data.id
      const cup = Number.isInteger(index) && s.slots[index]
      if (
        data.afterPlacement != null &&
        (index === '茶阀' || index === '小流量')
      ) {
        // The client clicked before receiving the placement result. Never
        // turn a failed placement into an empty pour or toggle a sensor.
        if (
          !placement ||
          placement.connection !== connection ||
          placement.sequence !== data.afterPlacement ||
          placement.cup !== s.slots[1] ||
          s.open ||
          s.sensor ||
          placement[index] !== revisions[index] ||
          revisions[index] !== data.revision + 1
        )
          return '放杯没接上，先看阀下再开'
        placement = null
        error = null
      }
      if (
        error &&
        !(
          cup &&
          (data.expectedTool === '瓜盆' || data.expectedTool === '标签') &&
          stacks.get(index) === connection &&
          revisions[index] === data.revision + 1
        )
      )
        return error
      const result = run()
      observeWaste(s)
      const control = placeKey(index, data.h)
      // One hire can transfer both fruit duties. A receiving change can
      // cancel purchasing. Observe aliases before another command arrives.
      if (Object.hasOwn(dutyControls, control) || index === '开早订奶') {
        for (const key of Object.keys(dutyControls)) observeControl(s, key)
      } else if (Object.hasOwn(switches, control)) observeControl(s, control)
      // Two commands can arrive before either client receives a new frame.
      observeTap(s)
      if (
        index === 1 &&
        !cup &&
        s.slots[1] &&
        !s.open &&
        !s.sensor &&
        Number.isSafeInteger(data.placementSequence)
      ) {
        placement = {
          connection,
          sequence: data.placementSequence,
          cup: s.slots[1],
          茶阀: revisions.茶阀,
          小流量: revisions.小流量,
        }
      }
      if (
        Number.isInteger(index) &&
        !cup &&
        s.slots[index] &&
        data.expectedTool === '五连杯'
      ) {
        observe(index, s.slots[index])
        stacks.set(index, connection)
      }
      return result
    },
    changed(s, data) {
      const left = pairStart(data.id)
      if (left != null) {
        for (const i of [left, left + 1]) observe(i, s.slots[i])
        return data.revision === revisions[left] &&
          data.rightRevision === revisions[left + 1]
          ? ''
          : '杯位变了，两杯都没动'
      }
      const key = placeKey(data.id, data.h)
      if (key == null) return ''
      if (key === '扎袋' || key === '清果皮' || key === '喊清运') {
        observeWaste(s)
        return revisions[key] === data.revision
          ? ''
          : key === '喊清运'
            ? '清运情况已变，按 Tab 看分工'
            : key === '扎袋'
              ? '袋子已换，没动新袋'
              : '皮桶已清，没动新一批'
      }
      if (key === '奶架序') {
        observeMilk(s)
        return data.revision === revisions[key] ? '' : '奶架变了，重新核对盒身'
      }
      if (data.id === '按单烧水' && data.waterTarget !== plannedWater(s))
        return '预订用水量变了，看下牌重新设定'
      if (Object.hasOwn(switches, key)) {
        observeControl(s, key)
        return revisions[key] === data.revision
          ? ''
          : key + '状态已变 · ' + switches[key](s) + '，重新确认'
      }
      if (key === '排茶') {
        observeTap(s)
        return revisions[key] === data.revision
          ? ''
          : '主桶已换批或排空，确认后重新按住'
      }
      if (key === '壶座') {
        observeTap(s)
        if (revisions[key] === data.revision) return ''
        return s.jug?.running
          ? '大口阀已开，确认后再点'
          : s.jug?.dock
            ? '大口阀已关，确认壶座再点'
            : '壶座空了，先找分茶壶'
      }
      if (key === '茶阀' || key === '小流量') {
        observeTap(s)
        if (revisions[key] === data.revision) return ''
        return s.open
          ? s.trickle
            ? '茶阀已收小，再点关阀'
            : '茶阀已开，确认后再点'
          : '茶阀已关，确认阀下杯再开'
      }
      if (Object.hasOwn(sealStations, key)) {
        observeSeal(s, key)
        return revisions[key] === data.revision
          ? ''
          : '袋内变了，重新核对后封袋'
      }
      const pocket = pocketActions.get(key)
      if (pocket) {
        observe(key, occupant(s, pocket), s.bays[pocket.bay]?.sealed)
        return revisions[key] === data.revision ? '' : '袋内杯子变了，重新瞄准'
      }
      const pad = typeof key === 'number'
      if (pad && (key < 0 || key >= s.slots.length)) return '无效杯位'
      observe(key, pad ? s.slots[key] : s.bays[key])
      if (revisions[key] === data.revision) return ''
      return pad ? '杯位变了，重新瞄准' : '取餐位变了，重新看袋'
    },
  }
}

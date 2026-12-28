// Allow one uncompressed entry at 6 kB/s, with a bounded grace period.
// The initial seat is never active while waiting for its first receipt.
export function entryWait(bytes = 0) {
  return bytes > 32000 ? Math.min(60000, 8000 + bytes / 6) : 8000
}
// WebSocket preserves order. Only advance this connection's baseline when
// handing a frame to the transport, never when skipping a congested socket.
const frequent = new Set([
  'ledger',
  'revisions',
  'ice',
  'slots',
  'paperCreases',
])

function parts(value) {
  const result = new Map()
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++)
      result.set(i, JSON.stringify(value[i]) ?? 'null')
  } else {
    for (const k of Object.keys(value)) {
      const v = value[k]
      const text = typeof v === 'number' ? v : JSON.stringify(v)
      if (text !== undefined) result.set(k, text)
    }
  }
  return result
}

function sameCounters(before, value) {
  for (const [key, count] of before) if (value[key] !== count) return false
  return true
}

// These fields can contain long repeated runs (ticket rolls, order items,
// badge grids). Compare the JSON already held for this socket. Offsets are
// UTF-16 code units on both ends, including when a cut splits an emoji.
const editable = new Set([
  'history',
  'printer',
  'book',
  'staff',
  'prepper',
  'monitor',
  'bands',
  'bays',
  'partner',
  'hands',
  'prep',
  'clean',
  'looseCups',
])
function edit(before, text) {
  if (!before || text.length < 160) return
  const n = Math.min(before.length, text.length)
  let start = 0,
    tail = 0
  while (start < n && before.charCodeAt(start) === text.charCodeAt(start))
    start++
  while (
    tail < n - start &&
    before.charCodeAt(before.length - tail - 1) ===
      text.charCodeAt(text.length - tail - 1)
  )
    tail++
  if (start + tail < 96) return
  const delta = [start, tail, text.slice(start, text.length - tail)]
  // Allow room for the envelope and the second level of JSON quoting.
  if (JSON.stringify(delta).length + 24 < text.length) return delta
}

// A close prepends a receipt and may evict the oldest one. A slow seat can
// miss several closes. Never reuse a day solely because its number matches.
function receiptEdit(before, value, text) {
  if (!before || !Array.isArray(value) || value.length < 2) return
  const old = JSON.parse(before)
  if (!Array.isArray(old) || !old[0]?.day) return
  const first = value.findIndex((row) => row?.day === old[0].day)
  if (first < 1) return
  const fresh = value.slice(0, first)
  const keep = value.length - first
  if (JSON.stringify([...fresh, ...old.slice(0, keep)]) === text)
    return [keep, fresh]
}

// At 20 Hz allow 250 ms of ordinary snapshots in flight. Gate before
// encoding: the delta baseline must always be the last frame actually sent.
// Action results, handoffs and reentry corrections bypass this soft limit.
export function worldStream(compact, spans, paced) {
  const encode = encoder(compact, spans)
  let sent = 0, seen = 0
  return {
    acknowledge(n) {
      if (Number.isSafeInteger(n) && n > seen && n <= sent) seen = n
    },
    ready() {
      return !paced || sent - seen < 5
    },
    encode(s, seat, peer, peerMove, immediate = false) {
      const track = paced && !immediate
      const text = encode(s, seat, peer, peerMove, track ? sent + 1 : undefined)
      if (track && text) sent++
      return text
    },
  }
}

export function encoder(compact = false, spans = false) {
  let previous = null,
    peerBefore
  return (s, seat, peer, peerMove, frame) => {
    let edits
    const fields = new Map(),
      changes = {},
      updates = {}
    for (const [name, value] of Object.entries(s)) {
      const before = previous?.get(name)
      // A reprint advances 'until' before the roll. A paired peel adds a
      // short-lived animation after it. Never let either invalidate the roll.
      if (
        compact &&
        spans &&
        name === 'printer' &&
        Array.isArray(value?.roll)
      ) {
        const { roll, ...machine } = value
        const text = JSON.stringify(roll)
        const meta = JSON.stringify(machine)
        fields.set(name, { text, meta })
        if (before?.text === text && before.meta === meta) continue
        const delta = edit(before?.text, text)
        if (delta) (edits ??= {}).printer = [...delta, machine]
        else changes.printer = value
        continue
      }
      if (compact && frequent.has(name) && value && typeof value === 'object') {
        // Keep serialized baselines. The simulation changes objects in place.
        // Most control revisions stay unchanged through hundreds of ticks.
        if (
          name === 'revisions' &&
          before instanceof Map &&
          before.size === Object.keys(value).length &&
          sameCounters(before, value)
        ) {
          fields.set(name, before)
          continue
        }
        const current = parts(value)
        fields.set(name, current)
        if (!previous) continue
        if (
          !(before instanceof Map) ||
          (Array.isArray(value) && before.size !== value.length) ||
          [...before.keys()].some((k) => !current.has(k))
        ) {
          changes[name] = value
          continue
        }
        for (const [key, text] of current) {
          if (before.get(key) !== text)
            (updates[name] ??= {})[key] = value[key] ?? null
        }
        continue
      }
      const text = JSON.stringify(value)
      if (text === undefined) continue
      fields.set(name, text)
      if (before === text) continue
      const delta =
        compact &&
        spans &&
        name !== 'printer' &&
        editable.has(name) &&
        (name === 'history'
          ? receiptEdit(before, value, text)
          : edit(before, text))
      if (delta) (edits ??= {})[name] = delta
      else changes[name] = value
    }
    const removed = []
    if (previous)
      for (const k of previous.keys()) if (!fields.has(k)) removed.push(k)
    const reset = !previous || (!compact && removed.length)
    const samePeer = peerBefore === peer
    peerBefore = peer
    previous = fields
    if (reset) return JSON.stringify({ s, seat, peer, peerMove, frame })
    const nested = Object.keys(updates).length > 0
    if (
      !edits &&
      samePeer &&
      !removed.length &&
      !nested &&
      !Object.keys(changes).length
    )
      return null
    return JSON.stringify({
      frame,
      patch: changes,
      edits,
      seat,
      peer,
      peerMove,
      updates: nested ? updates : undefined,
      removed: removed.length ? removed : undefined,
    })
  }
}
// A browser can animate or predict local state between packets. Preserve the
// last authoritative text outside the game world, separately per socket.
export function receiver() {
  const baseline = new Map()
  return (world, data) => {
    if (data.s) baseline.clear()
    for (const key of data.removed ?? []) baseline.delete(key)
    const incoming = data.s ?? data.patch
    for (const key of editable)
      if (Object.hasOwn(incoming, key))
        baseline.set(
          key,
          JSON.stringify(
            key === 'printer' ? incoming[key]?.roll : incoming[key],
          ),
        )
    merge(world, data, baseline)
  }
}

export function merge(world, data, baseline) {
  if (data.s) {
    for (const key of Object.keys(world))
      if (!Object.hasOwn(data.s, key)) delete world[key]
  }
  for (const key of data.removed ?? []) delete world[key]
  Object.assign(world, data.s ?? data.patch)
  if (data.edits) {
    for (const [key, edit] of Object.entries(data.edits)) {
      const old = baseline
        ? baseline.get(key)
        : JSON.stringify(key === 'printer' ? world[key].roll : world[key])
      if (key === 'history') {
        const [keep, fresh] = edit
        const history = [...fresh, ...JSON.parse(old).slice(0, keep)]
        world.history = history
        baseline?.set(key, JSON.stringify(history))
        continue
      }
      const [head, tail, middle, machine] = edit
      const text = old.slice(0, head) + middle + old.slice(old.length - tail)
      world[key] =
        key === 'printer'
          ? { ...machine, roll: JSON.parse(text) }
          : JSON.parse(text)
      baseline?.set(key, text)
    }
  }
  for (const [name, patch] of Object.entries(data.updates ?? {})) {
    const prior = world[name]
    world[name] = Array.isArray(prior)
      ? Object.assign(prior.slice(), patch)
      : { ...prior, ...patch }
  }
}

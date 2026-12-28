// Move down the right side of the pavement, clear of the waiting line.
// Business arrival remains at riderAt even if the rider is already visible.
export const queuePlaces = [
  [3.75, -1.56],
  [4.02, -2.24],
  [3.41, -2.62],
  [3.9, -3.27],
  [3.32, -3.85],
  [1.71, -4.2],
]
export const helperX = 3.14
// One lane per possible human hand, clear of the queue and rider.
export const runnerPlaces = [
  [helperX, -1.43],
  [3.43, -2.05],
  [2.76, -2.69],
  [2.88, -3.33],
]
export const riderLead = 3.5
export function riderPose(left) {
  const distance = Math.max(0, left) * 1.48
  const heading = -0.56
  return {
    x: 4.38 - Math.min(distance, 0.48) * Math.sin(heading),
    z:
      -1.49 -
      Math.min(distance, 0.48) * Math.cos(heading) -
      Math.max(0, distance - 0.48),
    angle:
      heading * Math.max(0, Math.min(1, distance * 4, (0.63 - distance) * 4)),
    stride: -distance * 4.9,
  }
}
export function approachingRider(s) {
  return s.book.queue.find(
    (o) =>
      o.riderAt != null &&
      o.riderAt > s.time &&
      o.riderAt - s.time <= riderLead,
  )
}

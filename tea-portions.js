// A one-litre sleeve contains two sealed sachets. The blue dispenser can
// release the pair together or separate them without opening the tea.
export function teaStep(s) {
  return s?.leaves?.half ? 0.5 : 1
}
export function brewSize(s, ml) {
  const step = teaStep(s)
  return Math.ceil(Math.max(0, ml - 1e-7) / (step * 1000)) * step
}

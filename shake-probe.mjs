export function traceShakePans() {
  window.shakePans = []
  const connect = AudioBufferSourceNode.prototype.connect
  AudioBufferSourceNode.prototype.connect = function (node, ...rest) {
    if (node instanceof StereoPannerNode) window.shakePans.push(node.pan.value)
    return connect.call(this, node, ...rest)
  }
}

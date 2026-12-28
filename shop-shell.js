import * as T from 'three'

const unit = new T.BoxGeometry()
const finish = new T.MeshStandardMaterial()

// Keep separately culled runs of fixed cabinetry. Interactive parts stay in
// the target list as independent meshes with their own materials.
export function fixedBlocks(scene, build) {
  const blocks = []
  build((x, y, z, w, h, d, color, ...extra) => {
    if (extra.length)
      throw new Error('Fixed blocks cannot have targets or parents')
    blocks.push([
      new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z),
      new T.Color(color),
    ])
  })
  const mesh = new T.InstancedMesh(unit, finish, blocks.length)
  blocks.forEach(([matrix, color], i) => {
    mesh.setMatrixAt(i, matrix)
    mesh.setColorAt(i, color)
  })
  mesh.computeBoundingSphere()
  // Draw large opaque surfaces after the small objects that hide them.
  mesh.renderOrder = 1
  scene.add(mesh)
  return mesh
}

import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { join } from 'node:path'

// Compile a private copy. Observe both hands after all station and grip poses.
export function buildProbe(dir) {
  return build({
    root: fileURLToPath(new URL('../..', import.meta.url)),
    logLevel: 'error',
    build: { outDir: join(dir, 'dist') },
    plugins: [
      {
        name: 'cup-clearance',
        transform(source, id) {
          if (id.endsWith('/arm-pose.js')) return source.replace('return elbow', `
            const sample = window.armSample ??= { poses: 0, shortest: Infinity, longest: 0, gap: 0 }
            sample.poses++
            sample.shortest = Math.min(sample.shortest, sleeve.scale.y, forearm.scale.z)
            sample.longest = Math.max(sample.longest, sleeve.scale.y, forearm.scale.z)
            const endpoint = (mesh, sign, length, local) => local.clone()
              .applyQuaternion(mesh.quaternion).multiplyScalar(sign * length / 2).add(mesh.position)
            sample.gap = Math.max(sample.gap,
              endpoint(sleeve, -1, .261 * sleeve.scale.y, down).distanceTo(shoulder),
              endpoint(sleeve, 1, .261 * sleeve.scale.y, down).distanceTo(endpoint(forearm, -1, .29 * forearm.scale.z, forward)),
              endpoint(forearm, 1, .29 * forearm.scale.z, forward).distanceTo(wrist))
            return elbow`)
          if (!id.endsWith('/main.js')) return
          return source.replace(
            'r.render(scene, cam)',
            `
        r.render(scene,cam)
        if(peer){
          window.wrists=[...heldCups,...peerCups].map(m=>m.visible ? m.getWorldPosition(cam.position.clone()).toArray() : null)
        }
        if(peer && [...heldCups,...peerCups].every(m=>m.visible)){
          const frame=window.gaps??={body:Infinity,cups:Infinity,frames:0}
          frame.frames++
          const points=[...heldCups,...peerCups].map(m=>m.getWorldPosition(cam.position.clone()))
          points.forEach((p,i)=>{
            const other=i<2?peer:cam.position
            const x=Math.max(0,Math.abs(p.x-other.x)-0.198)
            const z=Math.max(0,Math.abs(p.z-other.z)-0.148)
            frame.body=Math.min(frame.body, Math.hypot(x,z)-0.101)
            for(const q of points.slice(i+1)) frame.cups=Math.min(frame.cups,Math.hypot(p.x-q.x,p.z-q.z)-0.202)
          })
        }
      `,
          )
        },
      },
    ],
  })
}

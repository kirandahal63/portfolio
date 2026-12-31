import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { S, clamp, mix, near, smooth } from '../store'
import { FONT, NP, paint, rr, wrap } from './label'
import Disaster from './Disaster'

// What the playground's automation does for real: a letter flies off, an alarm goes round, or a report prints.
export default function Effects({ laptop }) {
  const root = useRef(), plane = useRef(), rings = useRef([]), sheets = useRef([]), red = useRef(), made = useRef(null)
  const kite = useMemo(() => {
    const g = new THREE.BufferGeometry(), n = [0, 0, 0.5], k = [0, -0.13, -0.4]
    g.setAttribute('position', new THREE.Float32BufferAttribute([n, [-0.36, 0.05, -0.4], [-0.05, 0, -0.4], n, [0.05, 0, -0.4], [0.36, 0.05, -0.4], n, [-0.05, 0, -0.4], k, n, k, [0.05, 0, -0.4]].flat(), 3)); g.computeVertexNormals(); return g
  }, [])
  const path = useMemo(() => new THREE.CatmullRomCurve3([[0, 1.1, -0.9], [0.4, 1.3, 0.6], [1.5, 1.9, 1.5], [0.6, 2.7, 0.4], [-1.6, 2.4, 0.2], [-3.4, 3.6, -0.8]].map((p) => new THREE.Vector3(...p))), [])
  const ringMat = useMemo(() => [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ color: '#d2492a', transparent: true, toneMapped: false })), [])
  const look = useMemo(() => new THREE.Vector3(), [])
  const page = (i) => (r) => paint(560, 740, (g, w, h) => {
    rr(g, 0, 0, w, h, 14, '#fdfcf8'); g.fillStyle = '#10231f'; g.font = `800 58px ${FONT}`; g.fillText(r.notes?.[i][0] ?? ['Summary', 'Details', 'Next step'][i], 46, 100)
    if (r.notes?.[i][1]) { rr(g, 46, 130, 468, 12, 6, r.bad ? '#a0381f' : '#1f5a4b'); g.fillStyle = '#10231f'; g.font = `600 40px ${FONT}`; let y = 212; for (const line of r.notes[i][1]) y = wrap(g, line, 46, y, 470, 50) + 26 }
    else if (i < 2) r.facts.forEach(([a, b], n) => { g.fillStyle = '#5b7894'; g.font = `600 30px ${FONT}`; g.fillText(a, 46, 190 + n * 170); g.fillStyle = '#10231f'; g.font = `700 40px ${FONT}, ${NP}`; g.fillText(b.slice(0, 21), 46, 240 + n * 170); rr(g, 46, 264 + n * 170, 468, 16, 8, '#dfe6e1'); rr(g, 46, 264 + n * 170, 468 * [0.9, 0.62, 0.78][n], 16, 8, '#a0381f') })
    else { g.fillStyle = '#1f5a4b'; g.fillRect(46, 160, 468, 200); g.fillStyle = '#fff'; g.font = `700 44px ${FONT}`; g.fillText('Send to a person', 78, 275) }
  })
  useFrame(({ clock }) => {
    const r = S.play, on = near(8, 0.5), t = performance.now() / 1000 - (S.fxAt ?? 0)
    root.current.visible = !!r && on > 0.05; red.current.intensity = 0; if (!root.current.visible) return
    root.current.matrix.copy(laptop.current.matrixWorld)
    if (made.current !== r) { made.current = r; if (r.act === 'report') sheets.current.forEach((m, i) => { m.material.map?.dispose(); m.material.map = page(i)(r); m.material.needsUpdate = true }) }
    const k = clamp((t - 0.7) / 2.6); plane.current.visible = r.act === 'reply' && k > 0 && k < 1
    if (plane.current.visible) { path.getPoint(k, plane.current.position); path.getPoint(Math.min(1, k + 0.01), look); root.current.localToWorld(look); plane.current.lookAt(look); plane.current.scale.setScalar(smooth(k * 6) * 1.25) }
    rings.current.forEach((m, i) => { const q = ((t * 0.7 - i * 0.33) % 1 + 1) % 1; m.visible = r.act === 'alert' && t < 5 && t > i * 0.4; m.scale.setScalar(1.2 + q * 2.6); ringMat[i].opacity = (1 - q) * 0.9 })
    if (r.act === 'alert' && t < 5) red.current.intensity = 30 * Math.max(0, Math.sin(t * 7)) * on
    sheets.current.forEach((m, i) => {
      const s = smooth((t - 0.5 - i * 0.28) / 0.9); m.visible = r.act === 'report' && s > 0.01
      m.position.set(mix(0, -1.05 + i * 1.05, s), mix(0.1, 0.72, s) + Math.sin(clock.elapsedTime * 1.2 + i) * 0.02, mix(-0.9, 0.75, s)); m.rotation.set(-0.16, (1 - i) * 0.2, (1 - s) * 0.4); m.scale.setScalar(Math.max(0.001, s))
    })
  })
  return (
    <>
      <pointLight ref={red} color="#ff4020" position={[0.5, 1.5, 3]} distance={9} />
      <group ref={root} matrixAutoUpdate={false}>
        <mesh ref={plane} geometry={kite}><meshStandardMaterial color="#ffffff" emissive="#fff1d6" emissiveIntensity={0.35} side={2} roughness={0.8} /></mesh>
        <Disaster />
        {ringMat.map((m, i) => <mesh key={i} ref={(x) => { rings.current[i] = x }} material={m} rotation-x={-Math.PI / 2} position-y={0.02}><torusGeometry args={[1, 0.012, 8, 90]} /></mesh>)}
        {[0, 1, 2].map((i) => <mesh key={i} ref={(x) => { sheets.current[i] = x }}><planeGeometry args={[0.92, 1.216]} /><meshBasicMaterial transparent toneMapped={false} side={2} /></mesh>)}
      </group>
    </>
  )
}

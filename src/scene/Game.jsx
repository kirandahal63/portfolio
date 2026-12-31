import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { S, click, near, ui, isWide } from '../store'
import { FONT, paint } from './label'
import { IDX } from '../data'

// Fruit jumps out of the laptop. Cut it with the mouse, a finger, or a hand on camera.
const KINDS = [
  { skin: '#ef8a1d', flesh: '#ff7a2e', pith: '#ffe6d2', wedge: 9, r: 0.27, pts: 1 },
  { skin: '#e0307c', flesh: '#fbf6f4', pith: '#ffc4dc', seeds: true, r: 0.34, pts: 1 },
  { skin: '#5a2f96', flesh: '#ff9a5a', pith: '#ffd9bd', core: true, r: 0.22, pts: 2 },
  { skin: '#c8302c', flesh: '#fff1e6', pith: '#fff8f2', core: true, r: 0.25, pts: 1 },
  { bomb: true, r: 0.24, pts: -3 },
]
export const ROUND = 25
const POOL = 9, DROPS = 140, TAN = Math.tan(16 * Math.PI / 180)

export default function Game({ laptop }) {
  const { size, camera } = useThree()
  const root = useRef(), refs = useRef([]), drops = useRef()
  const G = useRef({ items: Array.from({ length: POOL }, () => ({ on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), w: new THREE.Vector3(), cut: 0, ang: 0 })), next: 0, was: '', end: 0, d: Array.from({ length: DROPS }, () => ({ p: new THREE.Vector3(0, -99, 0), v: new THREE.Vector3(), l: 0 })), di: 0 })
  const half = useMemo(() => new THREE.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), [])
  const cap = useMemo(() => new THREE.CircleGeometry(1, 36).rotateX(Math.PI / 2), [])
  const mats = useMemo(() => KINDS.map((k) => k.bomb ? {
    skin: new THREE.MeshStandardMaterial({ color: '#141a19', roughness: 0.3, metalness: 0.6 }),
    in: new THREE.MeshStandardMaterial({ color: '#ff5a3c', emissive: '#ff5a3c', emissiveIntensity: 0.7, side: 2 }),
  } : {
    skin: new THREE.MeshStandardMaterial(k.seeds ? { roughness: 0.4, map: paint(512, 128, (g) => { g.fillStyle = '#e0307c'; g.fillRect(0, 0, 512, 128); g.strokeStyle = '#ff9cc4'; g.lineWidth = 15; for (let x = 16; x < 512; x += 46) { g.beginPath(); for (let y = 0; y <= 128; y += 8) g.lineTo(x + Math.sin(y * 0.3 + x) * 6, y); g.stroke() } }) } : { color: k.skin, roughness: 0.45 }),
    in: new THREE.MeshStandardMaterial({ side: 2, roughness: 0.6, map: paint(256, 256, (g) => {
      const c = (r, f) => { g.fillStyle = f; g.beginPath(); g.arc(128, 128, r, 0, 7); g.fill() }
      c(128, k.skin); c(118, k.pith); c(106, k.flesh)
      if (k.wedge) { g.strokeStyle = k.pith; g.lineWidth = 7; for (let i = 0; i < k.wedge; i++) { const a = i / k.wedge * 6.283; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(a) * 106, 128 + Math.sin(a) * 106); g.stroke() } c(12, k.pith) }
      if (k.seeds) { g.fillStyle = '#1d1210'; for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 38 + (i % 3) * 22; g.beginPath(); g.ellipse(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 4, 7, a, 0, 7); g.fill() } }
      if (k.core) { g.fillStyle = '#5a3420'; for (const a of [0.6, 2.1, 3.7, 5.2]) { g.beginPath(); g.ellipse(128 + Math.cos(a) * 24, 128 + Math.sin(a) * 24, 5, 10, a + 1.57, 0, 7); g.fill() } }
    }) }),
  }), [])
  const sign = useMemo(() => paint(256, 256, (g) => { g.fillStyle = '#ff5a3c'; g.font = `800 92px ${FONT}`; g.textAlign = 'center'; g.fillText('prod', 128, 155) }), [])
  const dropGeo = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DROPS * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(DROPS * 3), 3)); return g }, [])
  const tmp = useMemo(() => ({ v: new THREE.Vector3(), c: new THREE.Color() }), [])

  useFrame((_, dt) => {
    const keep = Math.max(0.16, dt * 1.6) // slow frames still count
    dt = Math.min(dt, 0.05)
    const s = G.current, play = ui().contact === 'play', t = performance.now() / 1000
    root.current.visible = near(IDX.contact) > 0.05
    if (play && s.was !== 'play') { s.end = t + ROUND; s.next = t + 0.5; s.items.forEach((f) => { f.on = false }); S.blade.length = 0 }
    s.was = ui().contact
    if (play) {
      const left = Math.max(0, Math.ceil(s.end - t))
      if (left !== ui().left) ui().set({ left })
      if (t > s.end || near(IDX.contact) < 0.3) ui().set({ contact: 'over' })
      if (t > s.next && t < s.end - 1) {
        const f = s.items.find((x) => !x.on), hw = 7.4 * TAN * (size.width / size.height)
        if (f) {
          Object.assign(f, { on: true, cut: 0, kind: Math.random() < 0.13 ? 4 : Math.floor(Math.random() * 4) })
          f.p.setFromMatrixPosition(laptop.current.matrixWorld); f.p.y += 0.25; f.p.z += 0.4
          const air = 1.75, tx = (Math.random() * 1.5 - 0.72) * hw // lands somewhere across the page
          f.v.set((tx - f.p.x) / air, 3.5 + Math.random() * 1.0, (1.6 - f.p.z) / air); f.w.set(Math.random() * 5 - 2.5, Math.random() * 5 - 2.5, Math.random() * 3)
          click(260, 0.12, 0.05)
        }
        s.next = t + 0.42 + Math.random() * 0.5
      }
    }
    // the blade: last few pointer positions, in pixels
    const b = S.blade; while (b.length && t - b[0].t > keep) b.shift()
    s.items.forEach((f, i) => {
      const g = refs.current[i]; g.visible = f.on; if (!f.on) return
      const K = KINDS[f.kind], r = K.r * (!isWide() ? 0.8 : 1)
      f.v.y -= 4.3 * dt; f.p.addScaledVector(f.v, dt); g.position.copy(f.p); g.scale.setScalar(r)
      const [A, B, lab] = g.children
      A.children[0].material = B.children[0].material = mats[f.kind].skin; A.children[1].material = B.children[1].material = mats[f.kind].in; lab.visible = !!K.bomb && !f.cut
      if (!f.cut) { g.rotation.x += f.w.x * dt; g.rotation.y += f.w.y * dt; if (K.bomb) g.rotation.set(0, 0, Math.sin(t * 8) * 0.15); A.position.set(0, 0, 0); B.position.set(0, 0, 0); A.rotation.set(0, 0, 0); B.rotation.set(Math.PI, 0, 0) }
      else {
        const k = t - f.cut; g.rotation.set(0.5, 0, f.ang)
        A.position.set(0, k * 1.7 + 0.08, 0); B.position.set(0, -k * 1.7 - 0.08, 0); A.rotation.set(k * 2.4 - 0.5, 0, k); B.rotation.set(Math.PI - k * 2.4 + 0.4, 0, -k)
      }
      if (f.p.y < -3.4) { f.on = false; return }
      if (!play || f.cut || !b.length) return
      const v = tmp.v.copy(f.p).project(camera), x = (v.x + 1) / 2 * size.width, y = (1 - v.y) / 2 * size.height, R = r / ((9 - f.p.z) * TAN) * size.height / 2 * 1.3
      for (const q of b) {
        const dx = q.x - q.px, dy = q.y - q.py, L = dx * dx + dy * dy || 1, u = Math.max(0, Math.min(1, ((x - q.px) * dx + (y - q.py) * dy) / L))
        if (Math.hypot(q.px + dx * u - x, q.py + dy * u - y) < R) {
          f.cut = t; f.ang = Math.atan2(-dy, dx); f.v.y = Math.max(f.v.y, 0.6); f.v.x *= 0.5
          ui().set({ score: Math.max(0, ui().score + K.pts), cut: ui().cut + 1 }); click(K.bomb ? 90 : 1100, K.bomb ? 0.4 : 0.09, K.bomb ? 0.2 : 0.1)
          for (let n = 0; n < 18; n++) { const d = s.d[s.di = (s.di + 1) % DROPS]; d.p.copy(f.p); d.v.set(Math.random() * 3 - 1.5, Math.random() * 3 - 0.8, Math.random() * 2); d.l = 0.8; d.c = K.bomb ? '#ff5a3c' : K.flesh }
          break
        }
      }
    })
    const P = dropGeo.attributes.position, C = dropGeo.attributes.color
    s.d.forEach((d, i) => { if (d.l > 0) { d.l -= dt; d.v.y -= 5 * dt; d.p.addScaledVector(d.v, dt); tmp.c.set(d.c).toArray(C.array, i * 3) } else d.p.y = -99; d.p.toArray(P.array, i * 3) })
    P.needsUpdate = C.needsUpdate = true
  })
  return (
    <group ref={root}>
      {Array.from({ length: POOL }, (_, i) => (
        <group key={i} ref={(r) => { refs.current[i] = r }} visible={false}>
          <group><mesh geometry={half} material={mats[0].skin} /><mesh geometry={cap} material={mats[0].in} /></group>
          <group><mesh geometry={half} material={mats[0].skin} /><mesh geometry={cap} material={mats[0].in} /></group>
          <mesh position-z={1.03}><planeGeometry args={[1.7, 1.7]} /><meshBasicMaterial map={sign} transparent toneMapped={false} /></mesh>
        </group>
      ))}
      <points ref={drops} geometry={dropGeo} frustumCulled={false}><pointsMaterial size={0.075} vertexColors transparent /></points>
    </group>
  )
}

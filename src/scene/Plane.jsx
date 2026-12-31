import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { S, clamp, near, smooth } from '../store'
import { IDX } from '../data'

// The message folds into a paper plane and leaves through the screen.
export default function Plane() {
  const ref = useRef()
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry(), n = [0, 0, 0.5], t = [0, 0, -0.4], k = [0, -0.13, -0.4]
    g.setAttribute('position', new THREE.Float32BufferAttribute([n, [-0.36, 0.05, -0.4], [-0.05, 0, -0.4], n, [0.05, 0, -0.4], [0.36, 0.05, -0.4], n, [-0.05, 0, -0.4], k, n, k, [0.05, 0, -0.4]].flat(), 3))
    g.computeVertexNormals(); return g
  }, [])
  const curve = useMemo(() => new THREE.CatmullRomCurve3([[0, 1, 0], [0.2, 1.1, 1.2], [1.2, 1.7, 2.2], [2.6, 2.6, 1.6], [5.5, 4.4, 0]].map((p) => new THREE.Vector3(...p))), [])
  const look = useMemo(() => new THREE.Vector3(), [])
  useFrame(() => {
    const t = S.sentAt > 0 ? (performance.now() / 1000 - S.sentAt) / 2.4 : -1
    ref.current.visible = t > 0 && t < 1 && near(IDX.contact) > 0.1
    if (!ref.current.visible) return
    const k = clamp(t * t * 0.6 + t * 0.4, 0, 0.99)
    curve.getPoint(k, ref.current.position)
    ref.current.parent.localToWorld(look.copy(curve.getPoint(Math.min(1, k + 0.01), look)))
    ref.current.lookAt(look); ref.current.scale.setScalar(smooth(t * 5) * 1.1)
  })
  return <mesh ref={ref} geometry={geo}><meshStandardMaterial color="#fffaf0" emissive="#fff1d6" emissiveIntensity={0.35} side={2} roughness={0.8} /></mesh>
}

import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { experience } from '../data'
import { S, click, damp, near, smooth, ui } from '../store'

const COLORS = ['#a0381f', '#e0b83a', '#1f5a4b', '#3d1033']
// Each step in Kiran's story is a cable. Scrolling plugs them in one by one.
export default function Cables() {
  const refs = useRef([]), all = useRef(), plugged = useRef(0)
  const parts = useMemo(() => COLORS.map((c, i) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.2, 0, 0), new THREE.Vector3(0.55, 0, 0), new THREE.Vector3(1.0, -0.25, 0.1 * i), new THREE.Vector3(1.4, -1.4, 0.3 + 0.1 * i), new THREE.Vector3(1.9, -3.4, 0.5),
  ]), 40, 0.035, 10)), [])
  useFrame((_, dt) => {
    const show = near(2, 0.95), p = S.local[2] ?? 0
    all.current.visible = show > 0.01
    let n = 0
    refs.current.forEach((g, i) => {
      const k = smooth((p + 0.12 - i * 0.26) / 0.2)
      if (k > 0.98) n++
      g.position.x = 1.62 + (1 - k * Math.min(1, show * 1.6)) * 3.2
    })
    if (n !== plugged.current) { if (n > plugged.current) click(240, 0.09, 0.14); plugged.current = n; ui().set({ charge: n }) }
    S.charge = damp(S.charge ?? 0, n ? experience[n - 1].charge : 0, 3, dt)
  })
  return (
    <group>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[1.606, 0, -0.62 + i * 0.36]}><boxGeometry args={[0.02, 0.055, 0.19]} /><meshStandardMaterial color="#060a09" roughness={0.9} /></mesh>
      ))}
      <group ref={all}>
        {COLORS.map((c, i) => (
          <group key={c} ref={(r) => { refs.current[i] = r }} position={[5, 0, -0.62 + i * 0.36]}>
            <mesh position={[0.12, 0, 0]}><boxGeometry args={[0.24, 0.1, 0.24]} /><meshStandardMaterial color={c} roughness={0.5} /></mesh>
            <mesh position={[-0.03, 0, 0]}><boxGeometry args={[0.08, 0.04, 0.15]} /><meshStandardMaterial color="#dfe3dd" metalness={1} roughness={0.25} /></mesh>
            <mesh geometry={parts[i]}><meshStandardMaterial color={c} roughness={0.6} /></mesh>
          </group>
        ))}
      </group>
    </group>
  )
}

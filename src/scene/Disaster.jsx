import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { DECK, KZ } from './keys'
import { S, damp, mix, reduced, smooth } from '../store'

// The tweet comes true in miniature: a small town on the keyboard, and help on its way.
const HOMES = [[-1.0, -0.36, 0.2], [-0.62, 0.12, 0.9], [-0.95, 0.4, 0.1], [-0.12, -0.4, 0.4], [0.2, 0.36, 1.2], [0.62, -0.28, 0.2], [1.02, 0.18, 0.7], [0.72, 0.42, 0]]
const N = 260
const FX = DECK[0] / 2.6, FZ = DECK[1] / 1.3 // the town was drawn on a 2.6 by 1.3 board; this fits it to the keyboard
const SURGE = { flash: ['#80745c', 0.05], glacier: ['#a3cbd6', 0.07], dam: ['#4f8ba3', 0.09], wave: ['#2f7f9f', 0.2] } // water colour, height of the front
const GROUND = { snow: '#dbe4e6', avalanche: '#dbe4e6', glacier: '#aebdbd', heat: '#b39467', dust: '#a88d66', volcano: '#544f4c', blast: '#5f625e' }
const PEAK = 0.52, HITS = [[-0.35, 0.05], [0.42, 0.02], [0.02, 0.45]]
const ZIG = [[0.09, 0.94], [-0.04, 0.62], [0.07, 0.58], [-0.05, 0.28], [0.04, 0.24], [-0.02, 0.02]]
const BOLT = ZIG.slice(1).map(([x, y], i) => { const [a, b] = ZIG[i]; return [(a + x) / 2, (b + y) / 2, Math.atan2(x - a, b - y), Math.hypot(a - x, b - y) + 0.02] })
const ground = new THREE.Color()
export default function Disaster() {
  const root = useRef(), homes = useRef([]), water = useRef(), boat = useRef(), bits = useRef(), left = useRef(), right = useRef(), heli = useRef(), rotor = useRef(), beam = useRef(), props = useRef({}), k = useRef(0), kind = useRef('flood')
  const o = useMemo(() => new THREE.Object3D(), []), c = useMemo(() => new THREE.Color(), [])
  const sea = useMemo(() => new THREE.PlaneGeometry(2.6, 1.3, 48, 24).rotateX(-Math.PI / 2), [])
  const seed = useMemo(() => Array.from({ length: N }, () => [Math.random(), Math.random(), Math.random(), Math.random()]), [])
  useFrame(({ clock }, dt) => {
    const r = S.play, on = r?.act === 'alert' && r.type
    if (on) kind.current = r.type
    k.current = damp(k.current, on && performance.now() / 1000 - S.fxAt > 0.25 ? 1 : 0, on ? 2.6 : 5, dt)
    const e = smooth(k.current), type = kind.current, t = reduced ? 1 : clock.elapsedTime, since = performance.now() / 1000 - (S.fxAt ?? 0)
    root.current.visible = e > 0.01; if (!root.current.visible) return
    root.current.scale.set(e, e, e); root.current.position.set(0, 0.162, KZ)
    const quake = type === 'quake' ? Math.max(0.25, 1 - since * 0.13) : 0, jit = (n) => Math.sin(t * 47 + n * 9) * 0.02 * quake
    left.current.position.set(-0.65 * FX - 0.05 * (quake > 0) + jit(1), 0.06 * (quake > 0) + jit(2) * 0.6, 0); left.current.rotation.z = quake ? 0.05 : 0
    right.current.position.set(0.65 * FX + 0.05 * (quake > 0) + jit(3), 0.03 * (quake > 0) + jit(4) * 0.6, 0); right.current.rotation.z = quake ? -0.035 : 0
    ground.set(GROUND[type] ?? '#6f7a72'); left.current.children[0].material.color.copy(ground); right.current.children[0].material.color.copy(ground)
    const surge = SURGE[type], P = props.current, grow = smooth((since - 0.4) / 3)
    for (const n in P) if (P[n]) P[n].visible = n === type || (n === 'slide' && type === 'avalanche')
    P.slide?.material.color.set(type === 'avalanche' ? '#e4ecee' : '#77705f')
    for (const m of [left.current.children[0], right.current.children[0]]) { m.scale.y = quake ? 2 : 1; m.position.y = quake ? -0.06 : -0.03 } // thicker when it lifts, so no gap opens above the keys
    // tornado path
    const fx = Math.sin(t * 0.55) * 0.85, fz = Math.cos(t * 0.8) * 0.25
    HOMES.forEach(([x, z, a], i) => {
      const g = homes.current[i], roof = g.children[1], near = type === 'storm' ? Math.exp(-((x - fx) ** 2 + (z - fz) ** 2) * 7) : 0
      g.position.set(x * FX + (quake ? Math.sign(x) * 0.05 + jit(i) : 0), type === 'flood' ? Math.sin(t * 1.4 + i) * 0.008 : quake ? (x > 0 ? 0.03 : 0.06) : 0, z * FZ)
      g.rotation.set(quake ? Math.sin(i * 5) * 0.16 + jit(i + 3) * 2 : 0, a, quake ? Math.cos(i * 3) * 0.2 : near * Math.sin(t * 30) * 0.08)
      g.visible = !((type === 'slide' || type === 'avalanche') && (i === 0 || i === 2)) && !(type === 'dam' && i === 0) && !(type === 'glacier' && i === 0)
      if (surge) g.position.y = Math.sin(t * 1.6 + i) * 0.007
      roof.position.set(near * Math.sin(t * 9) * 0.25, 0.25 + near * 0.42, near * Math.cos(t * 9) * 0.25); roof.rotation.set(near * t * 3, Math.PI / 4, near * 2)
    })
    water.current.visible = type === 'flood' || !!surge || type === 'cyclone'; boat.current.visible = type === 'flood' || (!!surge && since > 3.2)
    water.current.material.color.set(surge ? surge[0] : '#3f8fb0')
    if (surge || type === 'cyclone') {
      // A front of water sweeps across from the left, then the level settles.
      const front = surge ? -1.6 + 3.4 * smooth((since - 0.5) / 3) : 3, top = surge ? 0.13 : 0.06 * grow, crest = surge ? surge[1] : 0
      const p = sea.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), q = front - x + Math.sin(z * 7) * 0.05; p.setY(i, -0.02 + (top + 0.02) * smooth(q / 0.3) + crest * Math.exp(-(((q - 0.16) / 0.13) ** 2)) + (Math.sin(x * 6 + t * 3) * 0.009 + Math.sin(z * 9 - t * 2.4 + x * 2) * 0.008) * smooth(q / 0.3)) } p.needsUpdate = true; sea.computeVertexNormals()
      water.current.position.y = 0; const b = t * 0.35; boat.current.position.set(Math.sin(b) * 1.05, top + 0.035 + Math.sin(t * 2) * 0.012, 0.1 + Math.cos(b * 2) * 0.12); boat.current.rotation.set(Math.sin(t * 2) * 0.05, Math.cos(b) > 0 ? 0 : Math.PI, 0)
    }
    if (type === 'blast' && P.blast) { const q = Math.min(1, Math.max(0, (since - 0.5) / 1.6)); P.blast.scale.setScalar(0.05 + q * 1.1); P.blast.material.opacity = 0.75 * (1 - q) }
    if (type === 'bolt' && P.bolt) { const n = Math.max(0, Math.floor((since - 1) / 1.8)), q = since < 1 ? 9 : (since - 1) % 1.8; P.bolt.position.set([-0.62, 0.2, 0.72, -0.3][n % 4], 0, [0.12, 0.3, -0.2, -0.1][n % 4]); P.bolt.visible = reduced || q < 1; P.bolt.children.forEach((m) => { m.material.opacity = reduced ? 1 : 1 - smooth((q - 0.35) / 0.65) }) }
    if (type === 'meteor' && P.meteor) P.meteor.children.forEach((m, j) => { const q = (t / 2.4 + j / 3) % 1, u = 1 - Math.min(1, q / 0.5); m.visible = q < 0.56; m.position.set(HITS[j][0] - 0.95 * u, 0.05 + 1.35 * u, HITS[j][1] - 0.3 * u); m.rotation.set(t * 4, t * 3, 0) })
    if (type === 'flood') {
      const p = sea.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, Math.sin(x * 5 + t * 1.9) * 0.014 + Math.sin(z * 8 - t * 1.5 + x * 2) * 0.012) } p.needsUpdate = true; sea.computeVertexNormals()
      const level = 0.03 + 0.13 * smooth((since - 0.6) / 2.4); water.current.position.y = level
      const b = t * 0.35; boat.current.position.set(Math.sin(b) * 1.05, level + 0.035 + Math.sin(t * 2) * 0.012, 0.1 + Math.cos(b * 2) * 0.12); boat.current.rotation.set(Math.sin(t * 2) * 0.05, Math.cos(b) > 0 ? 0 : Math.PI, Math.sin(t * 1.6) * 0.05)
    }
    seed.forEach(([a, b, d, f], i) => {
      let s = 0, sx = 1, sy = 1, sz = 1
      if (type === 'storm') { const h = (b + t * (0.12 + d * 0.1)) % 1, q = 0.05 + h * h * 0.5 + d * 0.05, w = a * 6.283 + t * (7 - h * 3.5); o.position.set(fx + Math.cos(w) * q + Math.sin(h * 4 + t) * 0.06 * h, 0.04 + h * 1.15, fz + Math.sin(w) * q); s = (0.018 + f * 0.026) * (0.6 + h); c.set(f > 0.85 ? '#a0381f' : f > 0.45 ? '#8d959c' : '#5a6268') }
      else if (type === 'fire') { const H = HOMES[i % 6], h = (b + t * (0.45 + d * 0.5)) % 1; o.position.set(H[0] + (a - 0.5) * 0.22 * (1 - h * 0.4) + Math.sin(t * 3 + i) * 0.03 * h, 0.12 + h * (0.3 + f * 0.55), H[1] + (d - 0.5) * 0.2); s = 0.055 * (1 - h) + 0.008; c.set(h < 0.25 ? '#ffd27a' : h < 0.55 ? '#ff7a2e' : h < 0.8 ? '#c2352a' : '#4a4f52') }
      else if (type === 'quake' && i < 120) { const h = (b + t * 0.35) % 1; o.position.set((a - 0.5) * 0.5 * (0.4 + h), 0.02 + h * 0.3, (d - 0.5) * 1.2); s = 0.02 * (1 - h) + f * 0.012; c.set('#a59a88') }
      else if (type === 'cyclone') {
        if (i < 190) { const q = 0.1 + a * 0.95, w = (i % 3) * 2.094 + q * 3.4 + (b - 0.5) * 0.9 - t * 1.1; o.position.set(Math.cos(w) * q, 0.62 + d * 0.07 - q * 0.08, Math.sin(w) * q * 0.62); s = (0.05 + f * 0.07) * grow; sy = 0.4; c.set(f > 0.6 ? '#f0f4f3' : f > 0.25 ? '#c3ced0' : '#93a3a8') }
        else { const h = (b + t * (1 + d)) % 1; o.position.set((a - 0.5) * 2.2 + h * 0.18, 0.56 * (1 - h), (d - 0.5) * 1.1); s = 0.008; sy = 6; c.set('#a9c6d2') }
      }
      else if (type === 'volcano') {
        if (i < 70) { const h = (b + t * (0.35 + d * 0.25)) % 1, w = a * 6.283; o.position.set(0.1 + Math.cos(w) * h * (0.2 + f * 0.35), PEAK + h * (1.5 + f * 0.5) - h * h * 2.3, Math.sin(w) * h * (0.16 + f * 0.24)); s = 0.034 * (1 - h * 0.6); c.set(h < 0.35 ? '#ffd27a' : h < 0.7 ? '#ff7a2e' : '#a0381f') }
        else if (i < 150) { const h = (b + t * 0.16) % 1, w = (i % 4) * 1.571 + 0.5 + (a - 0.5) * 0.3, q = 0.05 + h * (0.3 + 0.3 * grow); o.position.set(0.1 + Math.cos(w) * q, Math.max(0.012, PEAK * (1 - q / 0.33) + 0.012), Math.sin(w) * q * 0.95); s = 0.045 * grow; sy = 0.5; c.set(h < 0.4 ? '#ffb04a' : h < 0.75 ? '#ff6a2e' : '#a0381f') }
        else { const h = (b + t * 0.14) % 1, w = a * 6.283 + t * 0.3; o.position.set(0.1 + Math.cos(w) * (0.05 + h * 0.4) + h * 0.2, PEAK + 0.08 + h * 0.62, Math.sin(w) * (0.05 + h * 0.3)); s = (0.05 + h * 0.09) * (1 - h * 0.5) * grow; c.set(f > 0.5 ? '#6d6a68' : '#4b4a4a') }
      }
      else if (type === 'meteor') {
        const j = i % 3, q = (t / 2.4 + j / 3) % 1, H = HITS[j]
        if (q < 0.5) { const u = 1 - q / 0.5 + b * 0.3; o.position.set(H[0] - 0.95 * u + (a - 0.5) * 0.07 * b, 0.05 + 1.35 * u + (d - 0.5) * 0.07 * b, H[1] - 0.3 * u); s = 0.055 * (1 - b); c.set(b < 0.25 ? '#ffd27a' : b < 0.6 ? '#ff7a2e' : '#6d5a50') }
        else { const h = (q - 0.5) / 0.5, w = a * 6.283; o.position.set(H[0] + Math.cos(w) * h * (0.12 + d * 0.4), 0.02 + Math.max(0, (0.5 + f) * h - 1.5 * h * h), H[1] + Math.sin(w) * h * (0.1 + d * 0.3)); s = 0.035 * (1 - h); c.set(h < 0.25 ? '#ffb04a' : f > 0.5 ? '#8a7f74' : '#5d544d') }
      }
      else if (type === 'blast') {
        const w = a * 6.283 + t * 0.08, hot = since < 2.6 + b
        if (i < 70) { const h = b * grow; o.position.set(0.05 + Math.cos(w) * (0.05 + d * 0.05 + 0.08 * (1 - b)), h * 0.72, Math.sin(w) * (0.05 + d * 0.05 + 0.08 * (1 - b))); s = (0.07 + f * 0.05) * grow; c.set(hot ? '#e8925a' : f > 0.5 ? '#a49b92' : '#857c75') }
        else if (i < 210) { const v = b * 6.283 + t * 0.5, q = (0.2 + Math.cos(v) * 0.13 * Math.sqrt(d)) * (0.4 + 0.75 * grow); o.position.set(0.05 + Math.cos(w) * q, 0.74 * grow + Math.sin(v) * 0.1 * Math.sqrt(d) + 0.05, Math.sin(w) * q); s = (0.08 + f * 0.06) * grow; c.set(hot ? (f > 0.5 ? '#f2b06f' : '#cf6a3c') : f > 0.6 ? '#cfc7bd' : f > 0.3 ? '#a89e95' : '#8a8079') }
        else { const q = 0.15 + (b * 0.35 + 0.6) * grow; o.position.set(0.05 + Math.cos(w) * q, 0.03 + d * 0.04, Math.sin(w) * q * 0.6); s = (0.05 + f * 0.05) * grow; c.set('#9b9187') }
      }
      else if (type === 'slide' || type === 'avalanche') { const h = Math.min(1, ((b + t * (0.12 + d * 0.12)) % 1) * 1.25), x = -1.08 + h * (0.75 + f * 0.75), z = (a - 0.5) * (0.12 + h * 1.05); o.position.set(x, Math.max(0.03, 0.62 * (1 - (x + 1.08) / 0.5)) + Math.abs(Math.sin(h * 14 + i)) * 0.035 * (1 - h), z); s = (0.045 + f * 0.05) * grow * Math.min(1, h * 9); c.set(type === 'slide' ? (f > 0.65 ? '#8d959c' : f > 0.3 ? '#8a6a4b' : '#6a4f38') : f > 0.4 ? '#f6f9f9' : '#cfdde2') }
      else if (type === 'snow') { const h = (b + t * (0.28 + d * 0.3)) % 1; o.position.set(((a * 2.6 + t * 0.35 + h * 0.3) % 2.6) - 1.3, 1 - h, (d - 0.5) * 1.25 + Math.sin(t * 2 + i) * 0.03); s = 0.018 + f * 0.018; c.set('#ffffff') }
      else if (type === 'bolt') {
        if (i < 90) { o.position.set((a - 0.5) * 2.3 + Math.sin(t * 0.3) * 0.1, 0.98 + (b - 0.5) * 0.09, (d - 0.5) * 0.9); s = 0.11 + f * 0.1; sy = 0.55; c.set(f > 0.5 ? '#77858c' : '#59666e') }
        else { const h = (b + t * (1.1 + d)) % 1; o.position.set((a - 0.5) * 2.4, 0.92 * (1 - h), (d - 0.5) * 1.2); s = 0.008; sy = 6; c.set('#a9c6d2') }
      }
      else if (type === 'dust') { const x = ((a * 2.6 + t * (0.5 + d * 0.5)) % 2.6) - 1.3; o.position.set(x, 0.05 + b * b * 0.6 + Math.sin(t * 2 + i) * 0.02, (f - 0.5) * 1.25); s = (0.012 + d * 0.02) * grow; sx = 3.2; sy = 0.5; c.set(d > 0.5 ? '#d8c09a' : '#b99a70') }
      else if (type === 'heat' && i < 110) { const h = (b + t * 0.12) % 1; o.position.set((a - 0.5) * 2.4 + Math.sin(t + i) * 0.03, 0.02 + h * 0.4, (d - 0.5) * 1.2); s = 0.016 * (1 - h); c.set('#e0bd86') }
      else if (type === 'gas') { const h = (b + t * 0.09) % 1, w = (a - 0.5) * 1.5 * h; o.position.set(-1 + h * 2.1, 0.08 + d * 0.16 * (0.4 + h) + Math.sin(t + i) * 0.015, 0.05 + w * 0.7); s = (0.05 + f * 0.09) * grow * Math.sin(Math.PI * Math.min(1, h + 0.12)); c.set(f > 0.5 ? '#aaa3bd' : '#8b84a3') }
      else if (type === 'swarm') { const w = a * 6.283 + t * (0.7 + d * 0.8); o.position.set(Math.cos(w) * (0.3 + b * 0.75) + Math.sin(t * 3 + i) * 0.05, 0.3 + f * 0.4 + Math.sin(t * 5 + i) * 0.04, Math.sin(w * 1.3) * 0.5); s = 0.02 * grow; sx = 1.8; sy = 0.6; c.set(f > 0.5 ? '#6a4f38' : '#8a6a4b') }
      else if ((type === 'glacier' && i < 40) || ((type === 'dam' || type === 'flash') && i < 45)) { const x = ((a * 2.5 + t * 0.12) % 2.5) - 1.25, on = smooth((-1.6 + 3.4 * smooth((since - 0.5) / 3) - x) / 0.3); o.position.set(x, 0.135 + Math.sin(t * 2 + i) * 0.01, (d - 0.5) * 1.15); s = (0.03 + f * (type === 'glacier' ? 0.07 : 0.03)) * on; c.set(type === 'glacier' ? '#eef6f8' : f > 0.5 ? '#6a4f38' : '#8a6a4b') }
      else o.position.set(0, -9, 0)
      o.rotation.set(t * 3 * f + i, t * 2 * d, 0); if (sx + sy + sz !== 3) o.rotation.set(0, sy > 1 ? 0 : i, 0); s = Math.max(0.0001, s); o.position.x *= FX; o.position.z *= FZ; o.scale.set(s * sx, s * sy, s * sz); o.updateMatrix(); bits.current.setMatrixAt(i, o.matrix); bits.current.setColorAt(i, c)
    })
    bits.current.instanceMatrix.needsUpdate = true; if (bits.current.instanceColor) bits.current.instanceColor.needsUpdate = true
    // the response flies in
    const h = smooth((since - 1.4) / 1.8), w = t * 0.7
    heli.current.visible = h > 0.01; heli.current.position.set(mix(3, Math.cos(w) * (type === 'blast' ? 1.05 : 0.8), h), mix(2, type === 'bolt' || type === 'volcano' ? 1.2 : 0.98, h) + Math.sin(t * 2.2) * 0.02, mix(1, 0.2 + Math.sin(w) * 0.22, h)); heli.current.rotation.set(0.08, -w + (Math.PI / 2) * 0 - Math.PI / 2, 0.06); rotor.current.rotation.y = t * 26; beam.current.material.opacity = 0.2 * h
  })
  const mat = (color, r = 0.6) => <meshStandardMaterial color={color} roughness={r} />
  return (
    <group ref={root} visible={false}>
      <group ref={left}><mesh position-y={-0.03}><boxGeometry args={[DECK[0] / 2, 0.06, DECK[1]]} />{mat('#6f7a72', 0.9)}</mesh></group>
      <group ref={right}><mesh position-y={-0.03}><boxGeometry args={[DECK[0] / 2, 0.06, DECK[1]]} />{mat('#6f7a72', 0.9)}</mesh></group>
      {HOMES.map((_, i) => (
        <group key={i} ref={(r) => { homes.current[i] = r }}>
          <mesh position-y={0.09}><boxGeometry args={[0.2, 0.18, 0.2]} />{mat(['#f1ecdc', '#d9e2dc', '#e8cdb8'][i % 3])}</mesh>
          <mesh position-y={0.25} rotation-y={Math.PI / 4}><coneGeometry args={[0.185, 0.14, 4]} />{mat(['#a0381f', '#1f5a4b', '#3b4b57'][i % 3])}</mesh>
          <mesh position={[0, 0.06, 0.101]}><planeGeometry args={[0.05, 0.1]} />{mat('#3a2a22')}</mesh>
        </group>
      ))}
      <mesh ref={water} geometry={sea} scale={[FX, 1, FZ]}><meshStandardMaterial color="#3f8fb0" roughness={0.12} metalness={0.25} transparent opacity={0.84} side={2} /></mesh>
      <group ref={boat}>
        <mesh><boxGeometry args={[0.3, 0.06, 0.13]} />{mat('#ff6a3d', 0.4)}</mesh><mesh position={[0.18, 0.012, 0]} rotation-z={-Math.PI / 2}><coneGeometry args={[0.062, 0.1, 4]} />{mat('#ff6a3d', 0.4)}</mesh>
        {[-0.07, 0.04].map((x) => <mesh key={x} position={[x, 0.075, 0]}><capsuleGeometry args={[0.024, 0.05, 4, 10]} />{mat('#fff1d6')}</mesh>)}
      </group>
      <group scale={[FX, 1, FZ]}>
      <mesh ref={(m) => { props.current.volcano = m }} visible={false} position={[0.1, PEAK / 2, 0]}><cylinderGeometry args={[0.06, 0.34, PEAK, 9]} /><meshStandardMaterial color="#5b4a43" roughness={0.95} flatShading /></mesh>
      <mesh ref={(m) => { props.current.slide = m }} visible={false} position={[-1.08, 0.31, 0]}><coneGeometry args={[0.5, 0.64, 7]} /><meshStandardMaterial color="#77705f" roughness={0.95} flatShading /></mesh>
      <group ref={(m) => { props.current.dam = m }} visible={false}>{[[-0.42, 0.4], [0.42, 0.4]].map(([z, h]) => <mesh key={z} position={[-1.2, h / 2, z]} rotation-x={z * 0.12}><boxGeometry args={[0.1, h, 0.44]} />{mat('#c9ccc6', 0.9)}</mesh>)}<mesh position={[-1.02, 0.1, 0.08]} rotation={[0.4, 0.5, 0.7]}><boxGeometry args={[0.09, 0.2, 0.2]} />{mat('#c9ccc6', 0.9)}</mesh></group>
      <group ref={(m) => { props.current.glacier = m }} visible={false}>{[[-1.12, 0.12, -0.42, 0.26], [-1.16, 0.16, 0, 0.3], [-1.1, 0.1, 0.42, 0.24]].map(([x, y, z, q], i) => <mesh key={z} position={[x, y, z]} rotation={[i, i * 2, 0.4]}><icosahedronGeometry args={[q, 0]} /><meshStandardMaterial color="#dcebf0" roughness={0.35} flatShading /></mesh>)}</group>
      <group ref={(m) => { props.current.meteor = m }} visible={false}>{HITS.map((_, i) => <mesh key={i}><icosahedronGeometry args={[0.075, 0]} /><meshStandardMaterial color="#4b423d" emissive="#ff5a1e" emissiveIntensity={0.5} roughness={0.9} flatShading /></mesh>)}</group>
      <mesh ref={(m) => { props.current.blast = m }} visible={false} position={[0.05, 0.1, 0]}><sphereGeometry args={[0.6, 28, 18]} /><meshBasicMaterial color="#ffe9c4" transparent opacity={0} depthWrite={false} toneMapped={false} /></mesh>
      <group ref={(m) => { props.current.bolt = m }} visible={false}>{BOLT.map(([x, y, a, l], i) => <mesh key={i} position={[x, y, 0]} rotation-z={a}><boxGeometry args={[0.026, l, 0.026]} /><meshBasicMaterial color="#fff1d6" transparent toneMapped={false} /></mesh>)}</group>
      <mesh ref={(m) => { props.current.heat = m }} visible={false} position={[-0.75, 0.98, -0.3]}><sphereGeometry args={[0.17, 28, 18]} /><meshBasicMaterial color="#ffb45e" toneMapped={false} /></mesh>
      </group>
      <instancedMesh ref={bits} args={[null, null, N]} frustumCulled={false}><boxGeometry /><meshStandardMaterial roughness={0.7} /></instancedMesh>
      <group ref={heli}>
        <mesh scale={[1.5, 0.9, 0.9]}><sphereGeometry args={[0.1, 22, 16]} />{mat('#ff6a3d', 0.35)}</mesh>
        <mesh position={[0.08, 0.012, 0]} scale={[1, 0.8, 0.86]}><sphereGeometry args={[0.085, 18, 12]} />{mat('#17242a', 0.1)}</mesh>
        <mesh position={[-0.23, 0.02, 0]}><boxGeometry args={[0.24, 0.03, 0.03]} />{mat('#ff6a3d', 0.35)}</mesh><mesh position={[-0.34, 0.06, 0]}><boxGeometry args={[0.04, 0.11, 0.014]} />{mat('#fff1d6')}</mesh>
        <group ref={rotor} position-y={0.12}>{[0, Math.PI / 2].map((a) => <mesh key={a} rotation-y={a}><boxGeometry args={[0.62, 0.007, 0.035]} />{mat('#20282a')}</mesh>)}</group>
        {[-0.07, 0.07].map((z) => <mesh key={z} position={[0, -0.125, z]}><boxGeometry args={[0.24, 0.012, 0.012]} />{mat('#20282a')}</mesh>)}
        <mesh ref={beam} position-y={-0.5}><coneGeometry args={[0.24, 0.8, 26, 1, true]} /><meshBasicMaterial color="#fff6d8" transparent opacity={0} depthWrite={false} side={2} toneMapped={false} /></mesh>
      </group>
    </group>
  )
}

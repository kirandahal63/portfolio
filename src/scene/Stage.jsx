import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { S, clamp, mix, near, reduced, smooth, ui, isSide, isWide } from '../store'
import Laptop from './Laptop'
import { IDX } from '../data'
import Game from './Game'
import Hills from './Hills'
import Effects from './Effects'

const D = Math.PI / 180
// One pose per section: x, y, z, rotX, rotY, rotZ, scale, lid angle in degrees.
const WIDE = [
  [0, -1.62, 0, 0.17, 0, 0, 1.12, 104],
  [2.55, -0.45, 1.0, 1.0, -0.26, 0.08, 1.42, 118],
  [1.85, -0.75, 0, 0.34, -0.92, 0, 1.03, 104],
  [2.15, -1.05, 0, 0.14, -0.26, 0, 1.05, 106],
  [2.3, -1.15, 0, 0.34, -0.38, 0, 0.98, 108],
  [-2.15, -1.2, 0, 0.24, 0.3, 0, 0.98, 106],
  [2.3, -1.05, 0, 0.5, -0.3, 0, 1.0, 112],
  [-2.3, -1.05, 0, 0.16, 0.6, 0, 1.0, 104],
  [1.5, -1.24, 0, 0, 0, 0, 1.36, 90],
  [1.74, 0, 0, -1.45, 0, 0, 1.08, 0],
  [2.2, -1.2, 0, 0.2, -0.28, 0, 0.98, 106],
  [-2.2, -1.1, 0, 0.13, 0.24, 0, 1.04, 105],
  [0, -1.5, 0, 0.2, 0, 0, 0.86, 104],
]
// Phones: the laptop lives in the top half and the text card scrolls over it.
const TALL = [
  [0, -0.1, 0, 0.17, 0, 0, 0.68, 104],
  [0, 1.1, 0, 1.0, -0.2, 0.08, 0.86, 118],
  [-0.2, 0.75, 0, 0.36, -0.86, 0, 0.62, 104],
  [0, 0.55, 0, 0.14, -0.2, 0, 0.66, 106],
  [0, 0.55, 0, 0.36, -0.36, 0, 0.6, 108],
  [0, 0.55, 0, 0.24, 0.24, 0, 0.6, 106],
  [0, 0.6, 0, 0.5, -0.26, 0, 0.6, 112],
  [0.1, 0.6, 0, 0.16, 0.5, 0, 0.58, 104],
  [0, 0.5, 0, 0.12, 0, 0, 0.64, 102],
  [0, 1.05, 0, -1.45, 0, 0, 0.5, 0],
  [0, 0.5, 0, 0.2, -0.2, 0, 0.58, 106],
  [0, 0.55, 0, 0.13, 0.2, 0, 0.66, 105],
  [0, -1.5, 0, 0.2, 0, 0, 0.62, 104],
]
const CLOSED = { w: [0, -0.35, 0, 0.62, -0.5, 0, 1.45, 0], t: [0, 0, 0, 0.62, -0.5, 0, 0.66, 0] }

function studio(gl) {
  // A dark photo studio with softboxes, so the metal has something to reflect.
  const s = new THREE.Scene()
  s.background = new THREE.Color('#232827')
  const box = (c, i, x, y, z, w, h) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: 2 }))
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m)
  }
  box('#fff1d6', 9, -5, 5, 2, 7, 1.4); box('#e8f1ee', 5, 5, 3, 3, 1.2, 6)
  box('#ffffff', 4, 0, 7, -3, 9, 2); box('#cfe0dc', 1.4, 0, 0, 8, 8, 4); box('#fff1d6', 2, 0, -6, 2, 6, 3)
  const p = new THREE.PMREMGenerator(gl), t = p.fromScene(s, 0.03).texture
  p.dispose(); return t
}

function Rig() {
  const { gl, scene, camera, size } = useThree()
  const g = useRef(), lamp = useRef(), sweep = useRef(), out = useMemo(() => new Array(8), [])
  const box = useMemo(() => ({ b: new THREE.Box3(), v: new THREE.Vector3() }), [])
  const setDpr = useThree((s) => s.setDpr), perf = useMemo(() => ({ avg: 1 / 60, n: 0, dpr: Math.min(devicePixelRatio, 1.75) }), [])
  useEffect(() => { S.hq = location.search.includes('hq'); scene.environment = studio(gl) }, [gl, scene])

  useFrame(({ clock }, dt) => {
    const a = size.width / size.height, tall = !isWide(), side = isSide()
    const P = tall ? TALL : WIDE, i = Math.floor(S.pos), f = S.pos - i
    const A = P[i], B = P[Math.min(i + 1, P.length - 1)]
    for (let k = 0; k < 8; k++) out[k] = mix(A[k], B[k], f)
    // Between scenes the shot leans and swings, like one long camera move.
    S.lean = mix(S.lean ?? 0, S.play && near(8, 0.4) > 0.5 ? 1 : 0, 1 - Math.exp(-4 * dt)); const L = S.lean * near(8, 0.6)
    out[3] += 0.3 * L; out[4] -= 0.42 * L; out[7] += 14 * L; out[1] -= 0.05 * L; out[6] *= 1 - 0.14 * L
    const E = S.end ?? 0, rise = smooth((E - 0.04) / 0.42), shut = smooth((E - 0.55) / 0.42), fin = near(IDX.credits, 0.7)
    out[1] -= (1 - rise) * 4.6 * smooth((S.pos - IDX.contact - 0.04) / 0.5); // clears the stage before the text arrives
    out[3] += 0.2 * shut * fin; out[7] *= 1 - shut * fin
    const swing = reduced ? 0 : Math.sin(f * Math.PI); out[2] += swing * 0.9; out[5] += swing * (i % 2 ? 0.13 : -0.13); out[3] += swing * 0.1
    if (side && S.pos < 1) out[1] += 0.62 * (1 - S.pos) // the landing laptop sits higher when it shares the row with the text
    if (tall && !side && size.height < 640 && S.pos < 1) out[1] += 0.28 * (1 - S.pos)
    const fit = side ? clamp((a * 5.16 * 0.48) / 2.38, 0.9, 1.75) : tall ? clamp(a / 0.46, 0.8, 1.35) : clamp(a / 1.7, 0.72, 1.06)
    const open = smooth((S.boot - 0.38) / 0.42)
    if (open < 1) { const c = tall ? CLOSED.t : CLOSED.w; for (let k = 0; k < 8; k++) out[k] = mix(c[k], out[k], open) }
    S.open = open
    const t = clock.elapsedTime, calm = (reduced ? 0 : 1) * (1 - near(8, 0.5))
    const breathe = Math.sin(t * 1.1) * 0.02 * calm + Math.sin(t * 1.6) * 0.03 * S.doze
    const hx = tall ? 0 : S.mx, hy = tall ? 0 : S.my
    S.hx = mix(S.hx ?? 0, hx, 0.07); S.hy = mix(S.hy ?? 0, hy, 0.07)
    g.current.position.set(out[0] * (tall ? 1 : a / 1.78), out[1] + breathe, out[2])
    if (side) { const k = open * (1 - smooth(S.pos - IDX.contact)); g.current.position.x = mix(out[0], out[0] * fit - a * 5.16 * 0.25, k); g.current.position.y = mix(out[1], (out[1] - 1.18) * fit, k) + breathe }
    g.current.rotation.set(out[3] + S.hy * 0.05 * calm, out[4] + S.hx * 0.09 * calm, out[5])
    g.current.scale.setScalar(out[6] * fit)
    const sent = S.sentAt > 0 ? smooth((performance.now() / 1000 - S.sentAt - 1.3) / 1.2) * near(IDX.contact, 0.9) : 0
    S.lid = mix(out[7], 0, sent) * D * (1 - 0.32 * S.doze)

    // The playground board is laid exactly over the laptop's screen.
    if (S.board && S.screen && near(8, 0.3) > 0) {
      const v = box.v, c = [[-1.48, 0.925], [1.48, -0.925]].map(([x, y]) => { v.set(x, y, 0).applyMatrix4(S.screen.matrixWorld).project(camera); return [(v.x + 1) / 2 * size.width, (1 - v.y) / 2 * size.height] })
      Object.assign(S.board.style, { left: `${c[0][0]}px`, top: `${c[0][1]}px`, width: `${c[1][0] - c[0][0]}px`, height: `${c[1][1] - c[0][1]}px` })
    }
    // Drop resolution a little on slow machines so it stays smooth.
    const d = (perf.avg = mix(perf.avg, dt, 0.04)); perf.n++
    if (!S.hq && perf.n > 90) {
      if (d > 1 / 38 && perf.dpr > 0.8) { perf.dpr = Math.max(0.8, perf.dpr - 0.25); setDpr(perf.dpr); perf.n = 0 }
    }

    scene.environmentIntensity = mix(0.05, 1.15, smooth((S.boot - 0.25) / 0.5)) * (1 - 0.45 * S.doze) * (1 - fin * mix(0.7, 0.55, rise) - fin * 0.2 * shut)
    lamp.current.position.set(S.hx * 5, 2.5 - S.hy * 2.5, 5)
    lamp.current.intensity = (26 + 60 * near(9, 0.6)) * open * (1 - S.doze * 0.7) * (1 - fin * mix(0.85, 0.5, rise) - fin * 0.25 * shut)
    const k = clamp(S.boot / 0.45)
    sweep.current.position.set(mix(-5, 4, k), 0.7, 2.6)
    sweep.current.intensity = Math.sin(k * Math.PI) * 60

    // Where the laptop is on screen, for "machine view".
    if (ui().machine) {
      let x0 = 1, x1 = -1, y0 = 1, y1 = -1
      for (const [x, y, z] of [[-1.6, 0, 1.1], [1.6, 0, 1.1], [-1.6, 0, -1.1], [1.6, 0, -1.1], [-1.6, 2, -1.4], [1.6, 2, -1.4]]) {
        const v = box.v.set(x, y, z).applyMatrix4(g.current.matrixWorld).project(camera)
        x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y)
      }
      S.laptopBox = [(x0 + 1) / 2 * size.width, (1 - y1) / 2 * size.height, (x1 - x0) / 2 * size.width, (y1 - y0) / 2 * size.height]
    }
  }, -1)

  return (
    <>
      <pointLight ref={lamp} color="#fff1d6" distance={14} />
      <pointLight ref={sweep} color="#fff1d6" distance={9} />
      <group ref={g}><Laptop /></group>
      <Hills />
      <Effects laptop={g} />
      <Game laptop={g} />
    </>
  )
}

export default function Stage() {
  return (
    <Canvas
      className="stage" aria-hidden="true"
      style={{ position: 'fixed', inset: 0, pointerEvents: 'none' }}
      dpr={[1, 1.75]} camera={{ fov: 32, position: [0, 0, 9], near: 0.5, far: 40 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      eventSource={document.body} eventPrefix="client"
      onCreated={({ gl }) => { gl.toneMappingExposure = 1.05 }}
    >
      <Rig />
    </Canvas>
  )
}

import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { S, clamp, click, damp, mix, near, reduced, smooth, ui, useUI } from '../store'
import { FONT, cursor, free, paint, pill, rr } from './label'
import { aqi, aqiColor, reports } from './sample'
import { cars } from './sim'
import { DECK, KZ } from './keys'

const easeUp = (i) => near(i, 0.62)

// ---------- Saans: a notebook whose chart becomes the valley
function Saans() {
  const root = useRef(), land = useRef(), panes = useRef([]), haze = useRef(), hNow = useRef(8), c = useMemo(() => new THREE.Color(), [])
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(2.7, 1.5, 46, 26).rotateX(-Math.PI / 2)
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)); return g
  }, [])
  const cells = useMemo(() => [
    ['Stream', 'kafka.read("aqi")'], ['Orchestrate', 'airflow.run("lakehouse")'], ['Advise', 'rag.ask("safe to jog?")'],
  ].map(([a, b]) => paint(720, 240, (g, w, h) => {
    rr(g, 3, 3, w - 6, h - 6, 26, 'rgba(255,255,255,.88)', '#fff', 5)
    g.fillStyle = '#4c6a86'; g.font = `600 40px ${FONT}`; g.fillText(a, 44, 88)
    g.fillStyle = '#10202e'; g.font = `700 50px ${FONT}`; g.fillText(b, 44, 168)
  })), [])
  const dots = useMemo(() => {
    const a = new Float32Array(260 * 3); for (let i = 0; i < 260; i++) { a[i * 3] = (Math.random() - 0.5) * 3; a[i * 3 + 1] = Math.random() * 1.1; a[i * 3 + 2] = (Math.random() - 0.5) * 1.8 }
    return new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(a, 3))
  }, [])
  useFrame(({ clock }, dt) => {
    const w = easeUp(4); root.current.visible = w > 0.01; if (!root.current.visible) return
    const p = S.local[4] ?? 0, t = clock.elapsedTime
    hNow.current = damp(hNow.current, ui().hour, 5, dt)
    const v = aqi(hNow.current), run = S.runAt ? clamp((performance.now() / 1000 - S.runAt) / 1.3) : 1
    const grow = smooth((p + 0.25) / 0.5) * w
    const pos = geo.attributes.position, col = geo.attributes.color
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) / 1.35, z = pos.getZ(i) / 0.75, r = Math.min(1, Math.hypot(x, z))
      const wave = smooth((run * 2.6 - (x + 1)) / 0.6) // "Run cell" sweeps left to right
      // Pollution pools in the middle of the valley.
      const local = v * (1 - 0.62 * r) + 14 * Math.sin(x * 6 + 1) * Math.cos(z * 5) + 10 * Math.sin(x * 13) * Math.sin(z * 9)
      pos.setY(i, Math.max(0, local / 190) * 0.95 * grow * wave)
      c.set(aqiColor(local * 1.1)); col.setXYZ(i, c.r, c.g, c.b)
    }
    pos.needsUpdate = col.needsUpdate = true; geo.computeVertexNormals()
    land.current.position.set(0, 0.3 + 0.12 * w, 0.5)
    haze.current.material.opacity = 0.15 + clamp(v / 200) * 0.65 * w
    haze.current.rotation.y = reduced ? 0 : Math.sin(t * 0.1) * 0.2
    panes.current.forEach((m, i) => {
      const k = smooth(w * 1.6 - i * 0.2) * smooth((p + 0.35 - i * 0.12) / 0.3)
      m.position.set(mix(-0.4, -1.5 + i * 0.16, k), mix(1, 1.98 - i * 0.44, k) + (reduced ? 0 : Math.sin(t + i) * 0.012), mix(-1.1, -0.42 + i * 0.2, k))
      m.scale.setScalar(k); m.material.opacity = k
    })
  })
  return (
    <group ref={root}>
      <group ref={land}>
        <mesh geometry={geo}><meshStandardMaterial vertexColors roughness={0.65} side={2} /></mesh>
        <mesh geometry={geo} position-y={0.004}><meshBasicMaterial wireframe color="#ffffff" transparent opacity={0.22} /></mesh>
        <points ref={haze} geometry={dots}><pointsMaterial color="#6f7f8f" size={0.022} transparent depthWrite={false} /></points>
      </group>
      {cells.map((m, i) => <mesh key={i} ref={(r) => { panes.current[i] = r }} rotation-y={0.22} renderOrder={6}><planeGeometry args={[1.32, 0.44]} /><meshBasicMaterial map={m} transparent toneMapped={false} depthWrite={false} /></mesh>)}
    </group>
  )
}

// ---------- OpsPilot: the workflow climbs out of the screen
const NODES = [
  ['Supplier file', [-1.5, 1.15, 0.1], '#f4f1e8'], ['Read with OCR', [-0.8, 1.6, 0.35], '#ff8fb4'], ['Compliance', [-0.05, 1.95, 0.5], '#8fd3ff'],
  ['Risk score', [-0.05, 1.05, 0.65], '#ffb067'], ['Your review', [0.75, 1.5, 0.5], '#ffd36b'], ['Recommendation', [1.5, 1.15, 0.3], '#8fe0ae'],
]
const WIRES = [[0, 1], [1, 2], [1, 3], [2, 4], [3, 4], [4, 5]]
const STEP = [[0], [1, 2], [3, 4], [5]]
function Ops() {
  const root = useRef(), refs = useRef([]), wires = useRef([]), pulses = useRef([]), drag = useRef(null), mats = useRef([])
  const geo = useMemo(() => new RoundedBoxGeometry(0.42, 0.42, 0.12, 4, 0.1), [])
  const tags = useMemo(() => NODES.map(([n]) => pill(n, 'rgba(20,4,16,.9)', '#fff', 42)), [])
  const pts = useMemo(() => NODES.map(([, p]) => new THREE.Vector3(...p)), [])
  const curves = useMemo(() => WIRES.map(() => new THREE.CubicBezierCurve3(...[0, 0, 0, 0].map(() => new THREE.Vector3()))), [])
  const plane = useMemo(() => new THREE.Plane(), []), tmp = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ clock, raycaster, camera }, dt) => {
    const w = easeUp(5); root.current.visible = w > 0.01; if (!root.current.visible) return
    const t = clock.elapsedTime, s = ui().ops
    if (s === 'running') { S.opsT += dt * 0.75; if (S.opsT >= 3) { S.opsT = 3; ui().set({ ops: 'review' }); click(700, 0.1) } }
    if (s === 'approved') { S.opsT += dt * 0.75; if (S.opsT >= 4) { S.opsT = 4; ui().set({ ops: 'done' }); click(1200, 0.2) } }
    if (drag.current) {
      const d = drag.current; plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(tmp), d.at)
      if (raycaster.ray.intersectPlane(plane, tmp)) root.current.worldToLocal(pts[d.i].copy(tmp))
    }
    const doneAt = [0, 1, 2, 2, 3, 4]
    refs.current.forEach((g, i) => {
      const k = smooth(w * 1.5 - i * 0.08)
      g.position.set(pts[i].x * k, mix(1, pts[i].y, k) + (reduced ? 0 : Math.sin(t * 1.2 + i) * 0.015), mix(-1.1, pts[i].z, k)); g.scale.setScalar(Math.max(0.001, k))
      const on = s !== 'idle' && S.opsT >= doneAt[i] - 0.02
      const waiting = i === 4 && s === 'review'
      mats.current[i].emissiveIntensity = waiting ? 0.5 + 0.4 * Math.sin(t * 6) : damp(mats.current[i].emissiveIntensity, on ? 0.55 : 0.06, 6, dt)
    })
    const stage = Math.floor(S.opsT), f = S.opsT - stage
    WIRES.forEach(([a, b], i) => {
      const A = refs.current[a].position, B = refs.current[b].position, c = curves[i]
      c.v0.copy(A); c.v0.x += 0.2; c.v3.copy(B); c.v3.x -= 0.2
      c.v1.copy(c.v0); c.v1.x += 0.3; c.v2.copy(c.v3); c.v2.x -= 0.3
      const m = wires.current[i]; m.geometry.dispose(); m.geometry = new THREE.TubeGeometry(c, 18, 0.012, 6)
      const live = (s === 'running' || s === 'approved') && STEP[stage]?.includes(i), pu = pulses.current[i]
      pu.visible = live; if (live) c.getPoint(f, pu.position)
      const passed = s !== 'idle' && STEP.findIndex((x) => x.includes(i)) < S.opsT
      m.material.color.set(passed ? '#fff1d6' : '#9a5c88')
    })
  })
  return (
    <group ref={root}>
      {NODES.map(([n, , col], i) => (
        <group key={n} ref={(r) => { refs.current[i] = r }}>
          <mesh geometry={geo}
            onPointerDown={(e) => {
              if (!free(e) || e.nativeEvent.pointerType === 'touch') return
              e.stopPropagation(); e.nativeEvent.preventDefault(); drag.current = { i, at: e.point.clone() }; cursor('grabbing')
              addEventListener('pointerup', () => { drag.current = null; cursor('') }, { once: true })
            }}
            onPointerOver={() => !drag.current && cursor('grab')} onPointerOut={() => !drag.current && cursor('')}>
            <meshStandardMaterial ref={(m) => { mats.current[i] = m }} color={col} emissive={col} emissiveIntensity={0.06} roughness={0.45} />
          </mesh>
          <mesh position={[0, -0.32, 0.08]}><planeGeometry args={[0.15 * tags[i].ratio, 0.15]} /><meshBasicMaterial map={tags[i].map} transparent toneMapped={false} /></mesh>
        </group>
      ))}
      {WIRES.map((_, i) => <mesh key={i} ref={(r) => { wires.current[i] = r }}><meshBasicMaterial toneMapped={false} /></mesh>)}
      {WIRES.map((_, i) => <mesh key={i} ref={(r) => { pulses.current[i] = r }}><sphereGeometry args={[0.05, 16, 12]} /><meshBasicMaterial color="#ffffff" toneMapped={false} /></mesh>)}
    </group>
  )
}

// ---------- SadakSetu: a junction in front of the laptop, watched by a camera
function Sadak() {
  const root = useRef(), rows = useRef([]), cam = useRef()
  const road = useMemo(() => paint(1400, 520, (g, w, h) => {
    g.fillStyle = '#6f7a72'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a3e44'
    g.fillRect(0, h / 2 - 118, w, 236); g.fillRect(w / 2 - 118, 0, 236, h); g.fillStyle = '#f1ecdc'
    for (let x = 0; x < w; x += 70) if (Math.abs(x - w / 2 + 18) > 145) g.fillRect(x, h / 2 - 4, 36, 8)
    for (let y = 0; y < h; y += 70) if (Math.abs(y - h / 2 + 18) > 145) g.fillRect(w / 2 - 4, y, 8, 36)
    for (let i = 0; i < 8; i++) { g.fillRect(w / 2 - 154, h / 2 - 106 + i * 28, 28, 16); g.fillRect(w / 2 + 126, h / 2 - 106 + i * 28, 28, 16) }
  }), [])
  const edges = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), [])
  const tags = useMemo(() => Object.fromEntries(['car', 'taxi', 'bus', 'bike'].map((k) => [k, pill(k, '#f7c81e', '#1b1d20', 44)])), [])
  useFrame(({ clock }) => {
    const w = easeUp(6); root.current.visible = w > 0.01; if (!root.current.visible) return
    root.current.position.set(0, 0.123, KZ); root.current.scale.setScalar(Math.max(0.001, w))
    if (S.incidentAt > 0) {
      const e = performance.now() / 1000 - S.incidentAt, n = e < 0.9 ? 0 : e < 2.3 ? 1 : e < 3.9 ? 2 : e < 5.5 ? 3 : 4
      if (n > ui().incident) { ui().set({ incident: n }); click(500 + n * 200, 0.12, 0.08) }
    }
    const list = cars(clock.elapsedTime), warn = ui().incident > 0
    rows.current.forEach((g, i) => {
      const c = list[i]; g.visible = !!c; if (!c) return
      const [box, line, tag] = g.children, L = c.kind === 'bus' ? 0.42 : c.kind === 'bike' ? 0.2 : 0.28, T = c.kind === 'bus' ? 0.2 : 0.12
      g.position.set(c.x * DECK[0] / 2.6, 0, c.z); g.rotation.y = c.v ? Math.PI / 2 : 0
      const edge = clamp(((c.kind === 'bus' ? 1.13 : 1.19) - Math.max(Math.abs(c.x), c.v ? Math.abs(c.z) * 2.6 / DECK[1] : 0)) * 8)
      box.scale.set(L, T, c.kind === 'bike' ? 0.06 : 0.14).multiplyScalar(edge || 0.001); box.position.y = 0.02 + T / 2; box.material.color.set(c.color)
      line.scale.set(L + 0.06, T + 0.08, c.kind === 'bike' ? 0.14 : 0.21).multiplyScalar(edge || 0.001); line.position.y = 0.03 + T / 2
      line.material.color.set(c.hit && warn ? '#ff5a3c' : '#f7c81e')
      const tg = tags[c.kind]; tag.material.map = tg.map; tag.scale.set(0.1 * tg.ratio, 0.1, 1).multiplyScalar(edge || 0.001); tag.position.y = T + 0.17
    })
    cam.current.rotation.y = 2.4 + (reduced || warn ? 0 : Math.sin(clock.elapsedTime * 0.5) * 0.35)
  })
  return (
    <group ref={root}>
      <mesh><boxGeometry args={[DECK[0], 0.04, DECK[1]]} /><meshStandardMaterial attach="material-0" color="#4c5650" /><meshStandardMaterial attach="material-1" color="#4c5650" /><meshStandardMaterial attach="material-2" map={road} roughness={0.95} /><meshStandardMaterial attach="material-3" color="#4c5650" /><meshStandardMaterial attach="material-4" color="#4c5650" /><meshStandardMaterial attach="material-5" color="#4c5650" /></mesh>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <group key={i} ref={(r) => { rows.current[i] = r }}>
          <mesh><boxGeometry /><meshStandardMaterial roughness={0.4} metalness={0.2} /></mesh>
          <lineSegments geometry={edges}><lineBasicMaterial toneMapped={false} /></lineSegments>
          <sprite><spriteMaterial toneMapped={false} /></sprite>
        </group>
      ))}
      <group position={[1.12, 0, -0.44]}>
        <mesh position-y={0.45}><cylinderGeometry args={[0.018, 0.024, 0.9, 12]} /><meshStandardMaterial color="#c9cfca" metalness={0.7} roughness={0.4} /></mesh>
        <group ref={cam} position-y={0.92} rotation-order="YXZ">
          <group rotation-z={0.45}>
            <mesh><boxGeometry args={[0.26, 0.12, 0.12]} /><meshStandardMaterial color="#eef1ec" roughness={0.4} /></mesh>
            <mesh position-x={-0.14} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.045, 0.045, 0.03, 20]} /><meshStandardMaterial color="#0a0c0d" roughness={0.1} /></mesh>
          </group>
        </group>
      </group>
    </group>
  )
}

// ---------- NagarAI: the page comes apart into plan, code and finished site
function Nagar() {
  const root = useRef(), refs = useRef([]), rep = useUI((s) => s.report)
  const plan = useMemo(() => paint(960, 600, (g, w, h) => {
    rr(g, 2, 2, w - 4, h - 4, 20, 'rgba(255,243,230,.16)', '#fff3e6', 4); g.setLineDash([12, 10])
    for (const b of [[40, 40, 300, 50], [40, 130, 500, 200], [580, 130, 340, 420], [40, 360, 500, 190]]) { rr(g, ...b, 10, null, '#fff3e6', 4); g.beginPath(); g.moveTo(b[0], b[1]); g.lineTo(b[0] + b[2], b[1] + b[3]); g.globalAlpha = 0.4; g.stroke(); g.globalAlpha = 1 }
  }), [])
  const code = useMemo(() => paint(960, 600, (g, w, h) => {
    rr(g, 2, 2, w - 4, h - 4, 20, 'rgba(36,12,6,.93)')
    g.font = `600 34px ${FONT}`
    ;['@app.post("/complaints")', 'def report(text, photos):', '    text = to_english(text)', '    severity = classify(text)', '    if mentions_harm(text):', '        severity = "critical"', '    twin = find_duplicate(text)', '    return route(severity, twin)'].forEach((l, i) => { g.fillStyle = i % 3 ? '#ffd9b8' : '#ff9d73'; g.fillText(l.replace(/^ +/, ''), 60 + (l.length - l.trimStart().length) * 11, 100 + i * 62) })
  }), [])
  const page = useMemo(() => paint(960, 600, (g, w, h) => {
    const r = reports[rep]
    rr(g, 0, 0, w, h, 20, '#fffaf3'); rr(g, 0, 0, w, 76, 20, '#a0381f'); g.fillStyle = '#a0381f'; g.fillRect(0, 40, w, 36)
    g.fillStyle = '#fff'; g.font = `750 34px ${FONT}`; g.fillText('NagarAI', 40, 50)
    g.fillStyle = '#6b4a3c'; g.font = `600 28px ${FONT}`; g.fillText('New complaint', 40, 136)
    g.fillStyle = '#2a120a'; g.font = `750 40px ${FONT}, 'Mukta'`; g.fillText(r.text, 40, 196)
    ;[['Severity', r.sev, r.color], ['Category', r.cat, '#5e1c0d'], ['Sent to', r.dept, '#1f5a4b']].forEach(([a, b, c], i) => {
      const y = 240 + i * 112; rr(g, 40, y, w - 80, 94, 14, '#f3e6d8'); g.fillStyle = '#6b4a3c'; g.font = `600 30px ${FONT}`; g.fillText(a, 70, y + 58)
      g.font = `750 34px ${FONT}`; const tw = g.measureText(b).width; rr(g, 320, y + 18, tw + 48, 58, 12, c); g.fillStyle = '#fff'; g.fillText(b, 344, y + 59)
    })
  }), [rep])
  useFrame(({ clock }) => {
    const w = easeUp(7); root.current.visible = w > 0.01; if (!root.current.visible) return
    const p = smooth(((S.local[7] ?? 0) + 0.35) / 0.6) * w
    refs.current.forEach((m, i) => {
      m.position.set((i - 1) * 0.36 * p + 0.25 * p, 1.1 + (i - 1) * -0.05 * p + (reduced ? 0 : Math.sin(clock.elapsedTime + i) * 0.01), mix(-1.15, -0.72 + i * 0.62, p))
      m.scale.setScalar(mix(0.6, 1, p)); m.material.opacity = smooth(p * 2)
    })
  })
  return (
    <group ref={root}>
      {[plan, code, page].map((m, i) => <mesh key={i} ref={(r) => { refs.current[i] = r }} renderOrder={6 + i}><planeGeometry args={[2.3, 1.44]} /><meshBasicMaterial map={m} transparent toneMapped={false} side={2} /></mesh>)}
    </group>
  )
}

export default function Worlds() { return <><Saans /><Ops /><Sadak /><Nagar /></> }

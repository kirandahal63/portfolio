import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { ICE, rings, softSkills, techSkills } from '../data'
import { goTo } from '../scroll'
import { S, clamp, click, damp, mix, reduced, smooth, ui, isWide } from '../store'
import { FONT, cursor, free, paint, pill } from './label'

const TAU = Math.PI * 2, BLADES = 61
const now = () => performance.now() / 1000
const poly = (pts) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); return s }
const ex = (s, depth, bevel = 0.008, z = 0) => new THREE.ExtrudeGeometry(s, { depth, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 40 }).translate(0, 0, z)
const hole = (s, x, y, r) => { const h = new THREE.Path(); h.absarc(x, y, r, 0, TAU, true); s.holes.push(h); return s }

// The cooling plate that lifts out of the laptop. Two fans sit in it: one for what he knows, one for how he works.
const FAN = [{ x: -1.12, y: 0.06, r: 0.5 }, { x: 1.16, y: -0.08, r: 0.42 }]
function plateGeo() {
  const [a, b] = FAN
  const base = poly([[-1.72, 0.3], [-1.5, 0.66], [-0.55, 0.74], [-0.38, 0.56], [0.42, 0.56], [0.58, 0.44], [1.5, 0.44], [1.7, 0.2], [1.7, -0.42], [1.5, -0.62], [0.78, -0.62], [0.66, -0.74], [-0.2, -0.74], [-0.32, -0.62], [-1.42, -0.62], [-1.72, -0.34]])
  hole(hole(base, a.x, a.y, a.r + 0.045), b.x, b.y, b.r + 0.04)
  const pads = [
    [[-0.5, 0.5], [-0.42, 0.47], [0.12, 0.47], [0.2, 0.38], [0.2, -0.02], [0.08, -0.14], [-0.38, -0.14], [-0.5, -0.02]],
    [[0.28, 0.47], [0.4, 0.47], [0.54, 0.36], [0.74, 0.36], [0.62, 0.12], [0.62, -0.1], [0.38, -0.1], [0.28, 0]],
    [[-0.5, -0.22], [0.1, -0.22], [0.1, -0.42], [-0.02, -0.54], [-0.44, -0.54], [-0.5, -0.48]],
    [[0.18, -0.2], [0.6, -0.2], [0.72, -0.42], [0.72, -0.5], [0.62, -0.66], [0.18, -0.66]],
    [[-1.44, 0.6], [-0.62, 0.67], [-0.56, 0.62], [-0.74, 0.5], [-0.9, 0.58], [-1.3, 0.6]],
    [[-1.4, -0.56], [-0.6, -0.56], [-0.62, -0.4], [-0.78, -0.48], [-1.34, -0.5]],
    [[1.0, 0.4], [1.46, 0.4], [1.62, 0.2], [1.62, 0.14], [1.48, 0.32], [1.1, 0.37]],
    [[0.84, -0.56], [1.46, -0.56], [1.62, -0.4], [1.5, -0.46], [1.14, -0.52]],
  ].map((p) => ex(poly(p), 0.03, 0.01, 0.045))
  const insets = [poly([[-0.4, 0.37], [0.02, 0.37], [0.1, 0.3], [0.1, 0.04], [0.02, -0.04], [-0.32, -0.04], [-0.4, 0.04]]), poly([[0.36, 0.36], [0.5, 0.36], [0.6, 0.27], [0.56, 0.1], [0.36, 0.1]]), poly([[-0.42, -0.29], [0.02, -0.29], [0.02, -0.4], [-0.05, -0.47], [-0.42, -0.47]]), poly([[0.26, -0.28], [0.56, -0.28], [0.62, -0.42], [0.56, -0.58], [0.26, -0.58]])].map((s) => ex(s, 0.008, 0.006, 0.082))
  return { base: ex(base, 0.08, 0.014, -0.045), pads, insets }
}
function bladeGeo() {
  const pts = [], w = 0.009, mid = (k) => { const r = mix(0.56, 0.93, k), a = -0.55 * k ** 1.4; return [Math.cos(a) * r, Math.sin(a) * r] }
  for (let i = 0; i <= 8; i++) { const [x, y] = mid(i / 8); pts.push([x, y + w]) }
  for (let i = 8; i >= 0; i--) { const [x, y] = mid(i / 8); pts.push([x, y - w]) }
  return new THREE.ExtrudeGeometry(poly(pts), { depth: 0.12, bevelEnabled: false }).translate(0, 0, -0.1)
}
// Needles of cold air. Each one is a thin sliver that swirls into the fan and fades.
function needleGeo(n = 230) { // the smaller copy only thickens the swirl
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0, 0.5, 0, 0.5, 0, 0, 0, -0.5, 0], 3)); g.setIndex([0, 1, 3, 1, 2, 3])
  const s = new Float32Array(n * 4); for (let i = 0; i < n; i++) s.set([Math.random() * TAU, Math.random(), Math.random(), Math.random()], i * 4)
  g.setAttribute('s', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = n; return g
}
const needleMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending,
  uniforms: { t: { value: 0 }, o: { value: 0 }, c: { value: new THREE.Color(ICE) } },
  vertexShader: `attribute vec4 s; uniform float t; varying float a; varying vec2 q;
    void main(){ float l=fract(t*(.42+s.z*.5)+s.y); float e=smoothstep(0.,1.,l);
      float r=mix(2.05-s.w*.35,.98,e), g=s.x+e*(1.15+s.z*.4);
      vec2 rad=vec2(cos(g),sin(g)), tg=vec2(-rad.y,rad.x), d=normalize(tg*mix(.55,1.3,e)-rad);
      float len=(.26+.34*s.w)*mix(.7,1.25,e), wid=.017+.012*s.z;
      vec2 p=rad*r+d*position.x*len+vec2(-d.y,d.x)*position.y*wid;
      a=smoothstep(0.,.25,l)*smoothstep(1.,.8,l); q=position.xy;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,.13+(1.-e)*.34*s.z,1.); }`,
  fragmentShader: 'uniform float o; uniform vec3 c; varying float a; varying vec2 q; void main(){ float k=1.-abs(q.y)*1.6; gl_FragColor=vec4(mix(c,vec3(1.),smoothstep(-.1,.5,q.x)*.55)*1.35,clamp(a*k*o,0.,1.));\n#include <colorspace_fragment>\n}',
})
// Heat leaving through the fins: long wavering red threads.
function heatGeo(x0, x1, y, n = 46, seg = 22) {
  const p = [], k = [], sd = [], idx = []
  for (let i = 0; i < n; i++) { const x = mix(x0, x1, Math.random()), s = Math.random(), z = Math.random() * 0.12 - 0.04, b0 = p.length / 3
    for (let j = 0; j <= seg; j++) for (const e of [-1, 1]) { p.push(x + e * (0.0022 + s * 0.002), y, z); k.push(j / seg); sd.push(s) }
    for (let j = 0; j < seg; j++) { const b = b0 + j * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2) } }
  const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(k, 1)); g.setAttribute('sd', new THREE.Float32BufferAttribute(sd, 1)); return g
}
const heatMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, o: { value: 0 } },
  vertexShader: `attribute float k,sd; uniform float t; varying float a; void main(){ vec3 p=position; p.y+=k*(.55+sd*.75); p.x+=sin(k*5.+sd*30.+t*2.2)*.05*k+(sd-.5)*k*.5; p.z+=k*.15;
    float d=fract(k*.8-t*(.5+sd*.4)+sd*9.); a=(1.-k)*smoothstep(0.,.08,k)*(.35+.9*smoothstep(.2,.9,d)); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
  fragmentShader: 'uniform float o; varying float a; void main(){ gl_FragColor=vec4(vec3(1.,.13,.08),clamp(a*o*1.7,0.,1.));\n#include <colorspace_fragment>\n}',
})
const DUST = 900
function dustGeo() {
  const p = [], s = []
  for (let i = 0; i < DUST; i++) { const a = Math.random() * TAU, r = 0.5 + Math.sqrt(Math.random()) * 0.48; p.push(Math.cos(a) * r, Math.sin(a) * r, 0.05); s.push(Math.random()) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('sd', new THREE.Float32BufferAttribute(s, 1)); return g
}
const dustMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { b: { value: 0 }, o: { value: 0 }, px: { value: 2 } },
  vertexShader: `attribute float sd; uniform float b,px; varying float a;
    void main(){ vec3 p=position; float r=length(p.xy), w=fract(sd*7.7), e=1.-exp(-b*(1.2+sd*2.6)), an=atan(p.y,p.x)-e*(.9+w*1.3);
      float clump=.5+.5*sin(atan(p.y,p.x)*5.+sd*3.); r+=e*(.35+sd*1.9)*(.5+clump*.7);
      p=vec3(cos(an)*r,sin(an)*r-e*e*.5*w,p.z+e*(.2+w*1.5)); a=(1.-smoothstep(.55,1.,e))*(.25+.75*sd)*mix(.4,1.,step(.02,b));
      vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=px*(.5+w*1.5)*(9./-m.z); }`,
  fragmentShader: 'uniform float o; varying float a; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(1.,.97,.9,clamp(smoothstep(.5,.05,d)*a*o*1.4,0.,1.));\n#include <colorspace_fragment>\n}',
})

const LOGO = Object.fromEntries(Object.entries(import.meta.glob('../assets/tech/*.svg', { query: '?raw', import: 'default', eager: true })).map(([k, v]) => [k.split('/').pop().slice(0, -4), v]))
// A round white badge with a logo in it. The picture arrives a moment after the badge.
function badge(name) {
  const c = document.createElement('canvas'); c.width = c.height = 192
  const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(96, 96, 94, 0, TAU); g.fill()
  const i = new Image(); i.onload = () => { g.drawImage(i, 41, 41, 110, 110); t.needsUpdate = true }
  i.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(LOGO[name])}`
  return t
}

/* Played by scrolling, forwards or backwards. The cover comes off on the way in from the playground, then:
   0.00 to 0.14  move in on the first fan
   0.10 to 0.32  it brakes, turns the other way, blows its dust off, and the logos ride out
   0.50 to 0.65  travel along the plate to the second fan
   0.66 to 0.88  the same again for how he works */
const BEAT = [0.1, 0.66]
const beat = (id) => clamp(((S.local[9] ?? 0) - BEAT[id]) / 0.22)
const replay = () => (S.reverseAt > 0 ? now() - S.reverseAt : 99)

function Fan({ id, share }) {
  const F = FAN[id], rotor = useRef(), st = useRef({ v: 12, a: 0, hover: 0 })
  const inst = useMemo(() => { const o = new THREE.Object3D(); return Array.from({ length: BLADES }, (_, i) => { o.rotation.z = (i / BLADES) * TAU; o.updateMatrix(); return o.matrix.clone() }) }, [])
  const mats = useMemo(() => ({
    blade: new THREE.MeshStandardMaterial({ color: '#3a3d41', metalness: 0.75, roughness: 0.38, transparent: true }),
    blur: new THREE.MeshBasicMaterial({ map: share.blur, transparent: true, opacity: 0, depthWrite: false }),
    air: needleMat(), dust: dustMat(),
  }), [share])
  useFrame(({ clock, gl }, dt) => {
    const f = st.current, e = S.explode ?? 0, mine = ui().fan === id, r = mine ? replay() : 99
    // The button replays the same move on a timer; otherwise scroll decides.
    const q = r < 2.4 ? clamp(r / 2.4) : beat(id)
    let want = q < 0.05 ? -14 : q < 0.2 ? mix(-14, 0, (q - 0.05) / 0.15) : q < 0.3 ? 0 : q < 1 ? 36 : 5 + clamp(S.vel, 0, 9) * 2.5
    if (reduced) want = 0
    f.v = damp(f.v, want, 7, dt); f.a += f.v * dt; rotor.current.rotation.z = f.a
    const fast = smooth((Math.abs(f.v) - 5) / 16); mats.blur.opacity = fast * 0.8; mats.blade.opacity = 1 - fast * 0.7
    mats.air.uniforms.t.value = clock.elapsedTime
    mats.air.uniforms.o.value = damp(mats.air.uniforms.o.value, smooth((e - 0.75) / 0.25) * (q < 0.08 ? 1 : q < 0.85 ? 0 : 0.42), 6, dt)
    mats.dust.uniforms.b.value = Math.max(0, q - 0.28) * 4; mats.dust.uniforms.o.value = reduced ? 0 : e; mats.dust.uniforms.px.value = 1.6 * gl.getPixelRatio()
  })
  const spin = (e) => {
    if (!free(e) || S.explode < 0.8) return
    e.stopPropagation(); click(220, 0.4, 0.1)
    if (ui().fan !== id) goTo('skills', id ? 0.96 : 0.42); else S.reverseAt = now()
  }
  return (
    <group position={[F.x, F.y, 0]} scale={F.r}>
      <mesh position-z={-0.09}><circleGeometry args={[1.06, 64]} /><meshStandardMaterial color="#050506" roughness={0.9} /></mesh>
      <mesh position-z={0.05}><torusGeometry args={[0.99, 0.028, 12, 110]} /><meshStandardMaterial color="#9b9ea3" metalness={0.95} roughness={0.22} /></mesh>
      <group ref={rotor}>
        <instancedMesh args={[share.blade, mats.blade, BLADES]} ref={(m) => { if (m && !m.userData.set) { m.userData.set = 1; inst.forEach((x, i) => m.setMatrixAt(i, x)); m.instanceMatrix.needsUpdate = true } }} />
        <mesh rotation-x={Math.PI / 2}><cylinderGeometry args={[0.56, 0.6, 0.2, 72]} /><meshStandardMaterial color="#17181a" metalness={0.55} roughness={0.42} /></mesh>
        <mesh position-z={0.1}><torusGeometry args={[0.36, 0.03, 12, 72]} /><meshStandardMaterial color="#2a2c2f" metalness={0.9} roughness={0.25} /></mesh>
        <mesh position-z={0.102}><circleGeometry args={[0.345, 64]} /><meshStandardMaterial color="#6d7075" metalness={0.85} roughness={0.34} /></mesh>
      </group>
      <mesh position-z={0.055} material={mats.blur}><ringGeometry args={[0.57, 0.95, 72]} /></mesh>
      <mesh position-z={0.14} onClick={spin} onPointerMove={(e) => { if (free(e) && S.explode > 0.8) cursor('pointer') }} onPointerOut={() => cursor('')}>
        <circleGeometry args={[1, 40]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <mesh geometry={share.halo} material={mats.air} frustumCulled={false} renderOrder={6} />
      <mesh geometry={share.needles} material={mats.air} frustumCulled={false} renderOrder={7} />
      <points geometry={share.dust} material={mats.dust} frustumCulled={false} renderOrder={8} />
    </group>
  )
}

// Logos on rings around the fan. Each ring turns at its own pace.
function Orbit({ id, list }) {
  const root = useRef(), kids = useRef([]), lines = useRef([]), turn = useRef(list.map((_, i) => i * 0.7)), over = useRef(null), tag = useRef()
  const items = useMemo(() => list.flatMap((r, ring) => r.items.map((it, i) => ({ ...it, ring, i, n: r.items.length, map: badge(it.icon), s: 0, o: 1 }))), [list])
  const names = useMemo(() => Object.fromEntries(items.map((x) => [x.name, pill(x.name, '#fff1d6', '#07110f', 46)])), [items])
  const dots = useMemo(() => new THREE.CircleGeometry(0.026, 16), [])
  const line = useMemo(() => list.map((r) => new THREE.RingGeometry(r.r - 0.009, r.r + 0.009, 140)), [list])
  const lineMat = useMemo(() => list.map((r) => new THREE.MeshBasicMaterial({ color: r.color, transparent: true, depthTest: false, toneMapped: false })), [list])
  useFrame(({ clock }, dt) => {
    const e = S.explode ?? 0, r = ui().fan === id ? replay() : 99, q = r < 2.4 ? clamp(r / 2.4) : beat(id), gone = id === 0 ? smooth(((S.local[9] ?? 0) - 0.48) / 0.07) : 0
    const show = (reduced ? 1 : smooth((q - 0.35) / 0.65)) * (1 - gone) * smooth((e - 0.6) / 0.4)
    root.current.visible = show > 0.01; if (!root.current.visible) return
    const pick = id ? ui().soft : ui().tech, still = over.current !== null, phone = !isWide() ? 1.25 : 1
    const lit = pick < 0 ? null : id ? [softSkills[pick].name] : techSkills[pick].tools
    list.forEach((g, i) => { if (!still && !reduced) turn.current[i] += dt * [0.11, -0.075, 0.05][i]; const k = smooth(show * 1.5 - i * 0.18); lines.current[i].scale.setScalar(Math.max(0.001, k)); lines.current[i].rotation.z = turn.current[i]; lineMat[i].opacity = k * 0.8 })
    let top = null
    kids.current.forEach((m, j) => {
      const it = items[j], k = smooth(show * 1.6 - it.ring * 0.16 - (it.i / it.n) * 0.34), a = turn.current[it.ring] + (it.i / it.n) * TAU - (1 - k) * 2.2, R = list[it.ring].r * mix(0.45, 1, k)
      const on = over.current === it.name || (lit && lit.includes(it.name))
      it.s = damp(it.s, on ? 1.38 : 1, 9, dt); it.o = damp(it.o, lit && !on ? 0.22 : 1, 8, dt)
      m.position.set(Math.cos(a) * R, Math.sin(a) * R, on ? 0.06 : 0.02); m.scale.setScalar(Math.max(0.001, k) * it.s * phone); m.material.opacity = it.o * k; m.renderOrder = on ? 12 : 10
      if (over.current === it.name || (id === 1 && on)) top = m, tag.current.userData.n = it.name
    })
    tag.current.visible = !!top
    if (top) { const p = names[tag.current.userData.n]; tag.current.material.map = p.map; tag.current.scale.set(0.15 * p.ratio, 0.15, 1); tag.current.position.set(top.position.x, top.position.y - 0.31, 0.1) }
  })
  return (
    <group ref={root}>
      {list.map((r, i) => <group key={i} ref={(x) => { lines.current[i] = x }}>
        <mesh geometry={line[i]} material={lineMat[i]} renderOrder={9} />
        {r.items.map((_, j) => { const a = ((j + 0.5) / r.items.length) * TAU; return <mesh key={j} geometry={dots} material={lineMat[i]} position={[Math.cos(a) * r.r, Math.sin(a) * r.r, 0]} renderOrder={9} /> })}
      </group>)}
      {items.map((it, j) => (
        <mesh key={it.name} ref={(x) => { kids.current[j] = x }}
          onPointerOver={(e) => { if (free(e)) { e.stopPropagation(); over.current = it.name; cursor('pointer') } }} onPointerOut={() => { if (over.current === it.name) over.current = null; cursor('') }}
          onClick={(e) => { if (!free(e)) return; e.stopPropagation(); click(900, 0.05); const f = id ? 'soft' : 'tech', n = id ? softSkills.findIndex((s) => s.name === it.name) : techSkills.findIndex((s) => s.tools.includes(it.name)); ui().set({ [f]: ui()[f] === n ? -1 : n }) }}>
          <circleGeometry args={[list[it.ring].size, 40]} /><meshBasicMaterial map={it.map} transparent depthTest={false} toneMapped={false} />
        </mesh>
      ))}
      <mesh ref={tag} renderOrder={14}><planeGeometry /><meshBasicMaterial transparent depthTest={false} toneMapped={false} /></mesh>
    </group>
  )
}
const TECH = rings.map((r, i) => ({ r: [1.12, 1.52, 1.93][i], size: [0.19, 0.185, 0.18][i], color: ['#7fd6f5', '#3f9fc4', '#8fa39b'][i], items: Object.entries(r.items).map(([name, icon]) => ({ name, icon })) }))
const SOFT = [[0, 4], [4, 10]].map(([a, b], i) => ({ r: [1.16, 1.68][i], size: 0.23, color: ['#7fd6f5', '#8fa39b'][i], items: softSkills.slice(a, b).map((s) => ({ name: s.name, icon: s.icon })) }))

export default function Fans() {
  const root = useRef(), orbit = useRef(), heat = useMemo(heatMat, [])
  const plate = useMemo(plateGeo, [])
  const share = useMemo(() => ({
    blade: bladeGeo(), needles: needleGeo(), halo: needleGeo(90), dust: dustGeo(),
    blur: paint(512, 512, (g) => { for (let r = 145; r < 254; r += 1.4) { const v = 40 + Math.random() * 60; g.strokeStyle = `rgba(${v},${v},${v + 4},${0.25 + Math.random() * 0.4})`; g.lineWidth = 2; g.beginPath(); g.arc(256, 256, r, 0, TAU); g.stroke() } }),
  }), [])
  const etch = useMemo(() => paint(2048, 1024, (g) => {
    // plate coordinates: x -1.75..1.75, y -0.875..0.875
    const X = (x) => (x + 1.75) / 3.5 * 2048, Y = (y) => (0.875 - y) / 1.75 * 1024, T = (s, x, y, z, w = 700, a = 'left') => { g.font = `${w} ${z}px ${FONT}`; g.textAlign = a; g.fillText(s, X(x), Y(y)) }
    g.fillStyle = '#17181a'; T('Think', -0.34, 0.27, 34); T('Ship', 0.39, 0.29, 28); T('Learn', -0.38, -0.36, 26); T('Build', 0.3, -0.36, 26)
    g.lineWidth = 15; g.lineCap = 'round'; g.strokeStyle = '#17181a'; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(X(-1.28 + i * 0.055), Y(0.655 + i * 0.003)); g.lineTo(X(-1.25 + i * 0.055), Y(0.612 + i * 0.002)); g.stroke() }
  }), [])
  const heats = useMemo(() => [heatGeo(-1.5, -0.6, 0.86), heatGeo(0.75, 1.5, 0.62, 34)], [])
  const [fins, finM] = useMemo(() => { const o = new THREE.Object3D(), l = []; for (const [a, b, y] of [[-1.5, -0.58, 0.8], [0.72, 1.52, 0.55]]) for (let x = a; x < b; x += 0.021) { o.position.set(x, y, 0); o.updateMatrix(); l.push(o.matrix.clone()) } return [l, new THREE.BoxGeometry(0.007, 0.13, 0.13)] }, [])
  useFrame(({ clock }) => {
    const e = S.explode ?? 0, p = S.local[9] ?? 0, tall = !isWide(), k = tall ? 0.95 : 1, drift = reduced ? 0 : clock.elapsedTime
    // Three framings: the whole plate, the first fan, the second fan. Scroll moves between them.
    const shot = (r, s, tilt, F) => { const c = Math.cos(r), n = Math.sin(r); return F ? [r, s * k, tilt, -(F.x * c - F.y * n) * s * k * Math.cos(tilt), -(F.x * n + F.y * c) * s * k] : [r, s * k, tilt, 0, 0] }
    const A = shot(-0.42, 1.12, 0.1), B = shot(-0.36, 1.5, 0.24, FAN[0]), C = shot(0.3, 1.72, -0.22, FAN[1]), u = smooth(p / 0.14), v = smooth((p - 0.5) / 0.15)
    const [r, s, tilt, x, y] = A.map((n, i) => mix(mix(n, B[i], u), C[i], v))
    root.current.visible = e > 0.02
    root.current.position.set(x * e, -0.08 - e * 1.1, y * e)
    root.current.scale.setScalar(mix(0.86, s, e))
    root.current.rotation.set(Math.PI / 2 + Math.sin(drift * 0.4) * 0.04 * e, (tilt + (S.hx ?? 0) * 0.1 + Math.sin(drift * 0.3) * 0.03) * e, r * e)
    orbit.current.scale.setScalar(tall ? 0.86 : 0.76)
    heat.uniforms.t.value = drift; heat.uniforms.o.value = smooth((e - 0.75) / 0.25) * mix(1, 0.4, u)
  })
  return (
    <>
    <group ref={root}>
      <mesh geometry={plate.base}><meshStandardMaterial color="#4a4d51" metalness={0.8} roughness={0.36} /></mesh>
      {plate.pads.map((g, i) => <mesh key={i} geometry={g}><meshStandardMaterial color="#b9bbbe" metalness={0.55} roughness={0.46} /></mesh>)}
      {plate.insets.map((g, i) => <mesh key={i} geometry={g}><meshStandardMaterial color="#d3d4d6" metalness={0.5} roughness={0.38} /></mesh>)}
      <mesh position-z={0.104}><planeGeometry args={[3.5, 1.75]} /><meshBasicMaterial map={etch} transparent depthWrite={false} /></mesh>
      {[[-0.56, 0.62], [0.24, 0.52], [0.66, -0.12], [-0.56, -0.6], [0.14, -0.69], [1.6, -0.3], [-1.62, 0.32], [0.8, 0.4]].map(([x, y]) => (
        <group key={`${x}${y}`} position={[x, y, 0.05]} rotation-x={Math.PI / 2}><mesh><cylinderGeometry args={[0.032, 0.036, 0.04, 24]} /><meshStandardMaterial color="#1c1d1f" metalness={0.9} roughness={0.3} /></mesh><mesh position-y={0.021}><cylinderGeometry args={[0.014, 0.014, 0.004, 6]} /><meshStandardMaterial color="#77797d" metalness={1} roughness={0.3} /></mesh></group>
      ))}
      <instancedMesh args={[finM, null, fins.length]} ref={(m) => { if (m && !m.userData.set) { m.userData.set = 1; fins.forEach((x, i) => m.setMatrixAt(i, x)); m.instanceMatrix.needsUpdate = true } }}><meshStandardMaterial color="#8d5a49" metalness={1} roughness={0.32} /></instancedMesh>
      {heats.map((g, i) => <mesh key={i} geometry={g} material={heat} frustumCulled={false} renderOrder={6} />)}
      <Fan id={0} share={share} />
      <Fan id={1} share={share} />
    </group>
    <group ref={orbit} position={[0, -1.75, 0]} rotation-x={Math.PI / 2}><Orbit id={0} list={TECH} /><Orbit id={1} list={SOFT} /></group>
    </>
  )
}

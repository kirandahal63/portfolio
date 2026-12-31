import { useMemo, useRef } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import * as THREE from 'three'
import { S, click, clamp, smooth, ui } from '../store'
import { projects } from '../data'
import Keyboard from './Keyboard'
import { DECK } from './keys'
import { goTo } from '../scroll'
import cutout from '../assets/kiran-cutout.webp'
import { cursor, free } from './label'
import { H, W, drawScreen, lively } from './screens'
import Cables from './Cables'
import Fans from './Fans'
import Worlds from './Worlds'
import Certs from './Certs'
import Plane from './Plane'

export const slab = (w, d, h, r, bevel = 0.012) => {
  const s = new THREE.Shape(), x = -w / 2, y = -d / 2
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r)
  s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d)
  s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r)
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y)
  const g = new THREE.ExtrudeGeometry(s, { depth: h - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 10 })
  g.translate(0, 0, -h / 2 + bevel)
  return g
}
const flat = (g) => g.rotateX(-Math.PI / 2)

// ---------- Kiran, standing a little in front of the screen. He assembles from pixels.
function Portrait() {
  const tex = useLoader(THREE.TextureLoader, cutout)
  const ref = useRef()
  const mat = useMemo(() => {
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8
    return new THREE.ShaderMaterial({
      transparent: true, uniforms: { map: { value: tex }, p: { value: 0 }, lit: { value: 1 } },
      vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform sampler2D map; uniform float p,lit; varying vec2 u;
        float r(vec2 v){ return fract(sin(dot(v,vec2(12.98,78.23)))*43758.54); }
        void main(){
          float n = p<.35 ? 14. : p<.6 ? 28. : p<.85 ? 56. : 112.;
          vec2 g=vec2(n*1.2,n), cell=(floor(u*g)+.5)/g;
          vec2 q = p>.995 ? u : mix(cell,u,smoothstep(.8,1.,p));
          float show = step(r(floor(u*vec2(33.6,28.))), p*1.25-(1.-u.y)*.2);
          vec4 c = texture2D(map,q);
          gl_FragColor = vec4(c.rgb*lit, c.a*show);
          #include <colorspace_fragment>
        }`,
    })
  }, [tex])
  useFrame(() => {
    const p = clamp((S.boot - 0.72) / 0.28) * clamp(1 - S.pos * 2.4)
    mat.uniforms.p.value = p; mat.uniforms.lit.value = 1 - 0.75 * S.doze; ref.current.visible = p > 0.005
  })
  return <mesh ref={ref} position={[0, 0.1 + 1.18, 0.13]} material={mat} renderOrder={5}><planeGeometry args={[2.827, 2.36]} /></mesh>
}

function Screen() {
  const cv = useMemo(() => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c }, [])
  const tex = useMemo(() => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }, [cv])
  const mat = useRef(), glow = useRef(), last = useRef(0)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const between = Math.abs(S.pos - Math.round(S.pos)) > 0.02, gap = between ? 0.03 : lively(Math.round(S.pos)) ? 0.07 : 0.35
    if (t - last.current > gap && S.lid > 0.12) { last.current = t; drawScreen(cv.getContext('2d'), t); tex.needsUpdate = true }
    const b = smooth((S.boot - 0.42) / 0.2) * (1 - 0.85 * S.doze) * smooth(S.lid / 0.5)
    mat.current.color.setScalar(b); glow.current.intensity = b * 2.2
  })
  const target = (e) => {
    if (!free(e) || !e.uv) return null
    const x = e.uv.x * W, y = (1 - e.uv.y) * H, at = Math.round(S.pos)
    if (at === 3) {
      const i = Math.floor((x - 150) / 255)
      if (y > 260 && y < 530 && i >= 0 && i < 4) return () => goTo(projects[i].id)
      if (x > 980 && x < 1130 && y > 570 && y < 745) return () => ui().set({ binned: true })
    }
    return null
  }
  return (
    <>
      <mesh ref={(r) => { S.screen = r }} position={[0, 1.02, 0.004]} onClick={(e) => { const f = target(e); if (f) { click(); f() } }}
        onPointerMove={(e) => cursor(target(e) ? 'pointer' : '')} onPointerOut={() => cursor('')}>
        <planeGeometry args={[2.96, 1.85]} /><meshBasicMaterial ref={mat} map={tex} toneMapped={false} />
      </mesh>
      <pointLight ref={glow} position={[0, 0.8, 0.9]} color="#dfeae4" distance={3} />
    </>
  )
}

export default function Laptop() {
  const body = useRef()
  const lid = useRef(), cover = useRef(), tray = useRef(), shell = useRef()
  const geo = useMemo(() => ({
    base: flat(slab(3.2, 2.2, 0.13, 0.13)), cover: flat(slab(3.12, 2.12, 0.02, 0.12, 0.006)), tray: flat(slab(3.06, 2.06, 0.01, 0.1, 0.003)),
    deck: flat(slab(...DECK, 0.006, 0.05, 0.002)), pad: flat(slab(1.25, 0.62, 0.008, 0.06, 0.003)),
    lid: slab(3.2, 2.1, 0.06, 0.13), bezel: slab(3.1, 2.0, 0.004, 0.1, 0.001),
  }), [])
  const metal = useMemo(() => new THREE.MeshStandardMaterial({ color: '#b3b7b2', metalness: 0.9, roughness: 0.34 }), [])
  useFrame(() => {
    lid.current.rotation.x = Math.PI / 2 - S.lid
    // Opens during the scroll from the playground, so it arrives already open.
    const e = smooth((S.pos - 8.42) / 0.54) * (1 - smooth((S.pos - 9.02) / 0.42))
    S.explode = e
    // The cooling plate stays in the light; the laptop drops back into the dark.
    const away = smooth((e - 0.25) / 0.75); body.current.position.set(0, away * 7, -away * 4.5); body.current.visible = away < 0.99
    cover.current.position.set(e * 0.6, -0.076 - e * 1.5, e * e * 5)
    cover.current.rotation.z = e * 0.5
    cover.current.visible = e < 0.97
    tray.current.visible = e > 0.01
  })
  return (
    <>
      <group ref={body}>
      <mesh ref={shell} geometry={geo.base} material={metal} />
      <mesh geometry={geo.deck} position={[0, 0.067, -0.31]}><meshStandardMaterial color="#0a100e" roughness={0.8} /></mesh>
      <mesh geometry={geo.pad} position={[0, 0.067, 0.67]}><meshStandardMaterial color="#7b807c" metalness={0.8} roughness={0.42} /></mesh>
      <Keyboard />
      <mesh ref={cover} geometry={geo.cover} material={metal} />
      <group ref={tray}>
        <mesh geometry={geo.tray} position={[0, -0.066, 0]}><meshStandardMaterial color="#141d1a" roughness={0.75} metalness={0.3} /></mesh>
      </group>
      <Cables />
      <group ref={lid} position={[0, 0.082, -1.07]}>
        <mesh geometry={geo.lid} material={metal} position={[0, 1.05, -0.032]} />
        <mesh geometry={geo.bezel} position={[0, 1.05, 0]}><meshStandardMaterial color="#050807" roughness={0.3} /></mesh>
        <Screen />
        <Portrait />
        <Plane />
      </group>
      </group>
      <Fans />
      <Worlds />
      <Certs />
    </>
  )
}

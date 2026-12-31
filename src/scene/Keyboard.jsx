import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { S, click, damp, near, reduced, ui, useUI } from '../store'
import { LIGHT, keyFacts } from '../data'
import { FONT, cursor, free, paint } from './label'
import { KEYS, KH, KW, KZ } from './keys'

// One colour of backlight. A wave rolls across it, and every key press sends out a ring.
const vert = 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }'
const frag = `uniform sampler2D map; uniform float t,base,legend,lit; uniform vec3 col,rip; varying vec2 u;
  void main(){
    vec2 p=(u-.5)*vec2(${KW},${KH});
    float w=.5+.5*sin(p.x*2.1+p.y*1.2-t*2.);
    float d=distance(p,rip.xy), ring=smoothstep(.16,0.,abs(d-rip.z*2.4))*exp(-rip.z*1.7);
    float i=base*(.42+.75*w*w)+ring*2.6*step(.05,base);
    vec4 m=texture2D(map,u);
    if(legend>.5){ vec3 c=mix(mix(col*(.35+i),vec3(.02),lit),mix(col,vec3(1.),.25)*(.25+i*1.1),m.r); gl_FragColor=vec4(c,m.a); }
    else gl_FragColor=vec4(col*i*1.35,1.);
    #include <colorspace_fragment>
  }`

export default function Keyboard() {
  const mesh = useRef(), key = useUI((s) => s.key)
  const geo = useMemo(() => new RoundedBoxGeometry(1, 1, 1, 3, 0.12), [])
  const o = useMemo(() => new THREE.Object3D(), [])
  const C = useMemo(() => ({ c: new THREE.Color(), cap: new THREE.Color('#121315'), on: new THREE.Color(LIGHT), hot: new THREE.Color('#ffffff') }), [])
  const map = useMemo(() => paint(1450, 560, (g) => {
    g.textAlign = 'center'; g.textBaseline = 'middle'
    for (const k of KEYS) {
      if (!k.l.trim()) continue
      g.fillStyle = keyFacts[k.l] ? '#000' : '#fff'
      g.font = `${keyFacts[k.l] ? '800 50px' : '600 36px'} ${FONT}`
      g.fillText(k.l, (k.x / KW + 0.5) * 1450, ((k.z - KZ) / KH + 0.5) * 560)
    }
  }), [])
  const [deck, legend] = useMemo(() => [0, 1].map((l) => new THREE.ShaderMaterial({
    transparent: !!l, depthWrite: !l, vertexShader: vert, fragmentShader: frag,
    uniforms: { map: { value: map }, t: { value: 0 }, base: { value: 0 }, legend: { value: l }, lit: { value: 0 }, col: { value: new THREE.Color(LIGHT) }, rip: { value: new THREE.Vector3(0, 0, 99) } },
  })), [map])
  useFrame(({ clock }, dt) => {
    const lit = near(1, 0.45), t = reduced ? 0 : clock.elapsedTime
    for (const m of [deck, legend]) {
      const u = m.uniforms
      u.t.value = t; u.lit.value = lit; u.base.value = (0.3 + 0.7 * near(1, 0.9)) * (1 - 0.7 * near(0, 0.5)) * (S.open ?? 0) * (1 - 0.8 * S.doze)
      u.rip.value.set(S.ripple[0], -(S.ripple[1] - KZ), performance.now() / 1000 - S.ripple[2])
    }
    KEYS.forEach((k, i) => {
      const down = S.pressed.has(k.l) || (key === k.l && lit > 0.5)
      k.y = damp(k.y, down ? -0.02 : 0, 24, dt)
      o.position.set(k.x, 0.078 + k.y, k.z); o.scale.set(k.w, 0.04, 0.192); o.updateMatrix()
      mesh.current.setMatrixAt(i, o.matrix)
      C.c.copy(C.cap); if (keyFacts[k.l]) C.c.lerp(key === k.l ? C.hot : C.on, lit)
      mesh.current.setColorAt(i, C.c)
    })
    mesh.current.instanceMatrix.needsUpdate = true; mesh.current.instanceColor.needsUpdate = true
  })
  const here = () => S.pos > 0.6 && S.pos < 1.5
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.0735, KZ]} material={deck}><planeGeometry args={[KW, 1.04]} /></mesh>
      <instancedMesh ref={mesh} args={[geo, null, KEYS.length]} frustumCulled={false}
        onClick={(e) => { const k = KEYS[e.instanceId]; if (!k || !free(e) || !here()) return; S.ripple = [k.x, k.z, performance.now() / 1000]; click(1400); if (keyFacts[k.l]) ui().set({ key: k.l }) }}
        onPointerMove={(e) => cursor(free(e) && here() ? 'pointer' : '')} onPointerOut={() => cursor('')}>
        <meshStandardMaterial roughness={0.5} metalness={0.1} />
      </instancedMesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.1005, KZ]} material={legend}><planeGeometry args={[KW, KH]} /></mesh>
    </group>
  )
}

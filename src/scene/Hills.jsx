import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { S, near, reduced, smooth } from '../store'

// Dark hills under the landing scene. They sink away as you scroll on.
export default function Hills() {
  const ref = useRef()
  const [geo, mat] = useMemo(() => [new THREE.PlaneGeometry(22, 14, 150, 100).rotateX(-Math.PI / 2).translate(0, 0, -1.4), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, k: { value: 0 }, m: { value: new THREE.Vector2() } },
    vertexShader: `float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
      varying vec3 w; varying float h; varying vec2 q;
      void main(){ vec3 p=position; q=p.xz; float side=smoothstep(1.3,5.,abs(p.x));
        h=n2(q*.6)*.6+n2(q*1.3+4.)*.3+n2(q*2.9)*.1; p.y+=(h-.45)*(.12+1.35*side)+side*.18;
        vec4 g=modelMatrix*vec4(p,1.); w=g.xyz; gl_Position=projectionMatrix*viewMatrix*g; }`,
    fragmentShader: `uniform float t,k; uniform vec2 m; varying vec3 w; varying float h; varying vec2 q;
      void main(){ vec3 n=normalize(cross(dFdx(w),dFdy(w))); if(n.y<0.) n=-n;
        vec3 l=normalize(vec3(m.x*5.,2.6,1.5)-w), b=normalize(vec3(0.,1.6,-5.)-w);
        float d=max(dot(n,l),0.), e=pow(max(dot(n,b),0.),3.);
        float line=abs(fract(h*13.)-.5)/fwidth(h*13.); line=(1.-smoothstep(.0,1.3,line))*.10; // contour lines, like a map
        vec3 c=vec3(.004,.013,.011)+vec3(.022,.056,.046)*d*.8+vec3(.10,.17,.15)*e*.32+vec3(.45,.62,.55)*line*(.25+d);
        float a=smoothstep(-9.5,-3.,w.z)*k;
        gl_FragColor=vec4(c,a);
        #include <colorspace_fragment>
      }`,
  })], [])
  useFrame(({ clock }) => {
    const k = near(0, 0.75) * smooth((S.boot - 0.35) / 0.4) * (1 - 0.6 * S.doze)
    ref.current.visible = k > 0.01; mat.uniforms.k.value = k; mat.uniforms.t.value = reduced ? 0 : clock.elapsedTime; mat.uniforms.m.value.set(S.hx ?? 0, S.hy ?? 0)
    ref.current.position.y = -1.86 - S.pos * 1.6
  })
  return <mesh ref={ref} geometry={geo} material={mat} frustumCulled={false} renderOrder={-5} />
}

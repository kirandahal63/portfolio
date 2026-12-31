import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { IDX, certs } from '../data'
import { S, click, damp, mix, reduced, smooth, ui, useUI } from '../store'
import { FONT, cursor, free, rr, wrap } from './label'

const PHOTO = import.meta.glob('../assets/certs/*', { eager: true, import: 'default' })
const W = 960, H = 680
// A plain card with the facts from the CV. If a picture of the certificate is set, the card shows that instead.
function card(c) {
  const el = document.createElement('canvas'); el.width = W; el.height = H
  const g = el.getContext('2d'), t = new THREE.CanvasTexture(el), award = c.kind === 'Award'; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  const ink = award ? '#fff1d6' : '#10231f'
  rr(g, 0, 0, W, H, 34, award ? '#1f5a4b' : '#fdfcf8'); rr(g, 20, 20, W - 40, H - 40, 22, null, award ? '#5f9484' : '#c3cdc7', 4)
  g.fillStyle = award ? '#fff1d6' : '#a0381f'
  if (award) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 34 : 78; g.lineTo(150 + Math.cos(a) * r, 156 + Math.sin(a) * r) } g.fill() }
  else { g.beginPath(); g.arc(134, 140, 52, 0, 7); g.fill(); g.strokeStyle = '#fdfcf8'; g.lineWidth = 12; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(110, 142); g.lineTo(128, 160); g.lineTo(160, 122); g.stroke() }
  g.fillStyle = ink; g.font = `600 36px ${FONT}`; g.textAlign = 'right'; g.fillText(c.kind, W - 76, 152); g.textAlign = 'left'
  g.font = `800 ${c.name.length > 34 ? 62 : 74}px ${FONT}`; wrap(g, c.name, 80, 320, W - 160, c.name.length > 34 ? 72 : 84)
  g.font = `600 38px ${FONT}`; g.fillText('Kiran Dahal', 80, H - 84); g.textAlign = 'right'; g.fillText(c.by, W - 76, H - 84)
  const file = c.image && PHOTO[`../assets/certs/${c.image}`]
  if (file) { const i = new Image(); i.onload = () => { const s = Math.min(W / i.width, H / i.height), w = i.width * s, h = i.height * s; g.clearRect(0, 0, W, H); g.drawImage(i, (W - w) / 2, (H - h) / 2, w, h); t.needsUpdate = true }; i.src = file }
  return t
}

// The cards slide out of the screen and open like a hand of cards. The chosen one steps forward.
export default function Certs() {
  const root = useRef(), refs = useRef([]), st = useRef(certs.map((_, i) => ({ s: i ? 0 : 1, h: 0 }))), over = useRef(-1), at = useUI((s) => s.cert)
  const maps = useMemo(() => certs.map(card), [])
  useEffect(() => () => maps.forEach((m) => m.dispose()), [maps])
  useFrame(({ clock }, dt) => {
    const n = certs.length, base = IDX.certificates, t = reduced ? 0 : clock.elapsedTime
    root.current.visible = S.pos > base - 0.55 && S.pos < base + 0.55; if (!root.current.visible) return
    refs.current.forEach((m, i) => {
      const f = st.current[i]; f.s = damp(f.s, i === at ? 1 : 0, 6, dt); f.h = damp(f.h, over.current === i ? 1 : 0, 10, dt)
      // Dealt one by one while scrolling in, gathered again while scrolling out.
      const k = smooth((S.pos - base + 0.5 - i * 0.03) / 0.33) * (1 - smooth((S.pos - base - 0.04 - (n - 1 - i) * 0.02) / 0.32)), s = smooth(f.s)
      const a = (i - (n - 1) / 2) * 0.24, R = 2.35, fx = Math.sin(a) * (R + f.h * 0.1), fy = Math.cos(a) * (R + f.h * 0.1) - R + 1.42, fz = 0.42 + i * 0.035
      m.position.set(mix(0, mix(fx, 0, s), k), mix(1, mix(fy, 0.78, s) + Math.sin(t * 1.1 + i) * 0.012, k), mix(-0.95, mix(fz, 1.12, s), k))
      m.rotation.set(mix(-0.1, -0.12, s), mix(0, 0.16, s), -a * (1 - s) * k); m.scale.setScalar(Math.max(0.001, k * mix(1, 1.5, s) * (1 + f.h * 0.04)))
      m.renderOrder = 20 + i + (s > 0.5 ? 20 : 0)
    })
  })
  return (
    <group ref={root} visible={false}>
      {maps.map((map, i) => (
        <mesh key={certs[i].name} ref={(r) => { refs.current[i] = r }}
          onClick={(e) => { if (!free(e)) return; e.stopPropagation(); click(700, 0.06); ui().set({ cert: i }) }}
          onPointerOver={(e) => { if (free(e)) { e.stopPropagation(); over.current = i; cursor('pointer') } }} onPointerOut={() => { if (over.current === i) over.current = -1; cursor('') }}>
          <planeGeometry args={[0.96, 0.68]} /><meshBasicMaterial map={map} transparent toneMapped={false} side={2} />
        </mesh>
      ))}
    </group>
  )
}

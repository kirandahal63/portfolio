import { S } from '../store'
// A tiny simulated junction, shared by the 3D road and the camera picture on the laptop.
const loop = (v) => ((v + 1.3) % 2.6 + 2.6) % 2.6 - 1.3
export function cars(t) {
  const out = [
    { id: 1, kind: 'car', color: '#d8dcd6', x: loop(t * 0.34), z: 0.13 },
    { id: 2, kind: 'taxi', color: '#e9eef0', x: loop(t * 0.34 + 1.2), z: 0.13 },
    { id: 3, kind: 'bus', color: '#3f8fb0', x: loop(-t * 0.27 + 0.5), z: -0.13 },
    { id: 4, kind: 'car', color: '#8d959c', x: loop(-t * 0.27 - 0.9), z: -0.13 },
  ]
  if (S.incidentAt > 0) {
    const e = performance.now() / 1000 - S.incidentAt, k = Math.min(1, e / 0.9)
    // Clear the junction, then two vehicles touch and stop.
    out.forEach((c) => { if (Math.abs(c.x) < 0.5) c.x = Math.sign(c.x || 1) * 0.5 })
    out.push({ id: 5, kind: 'car', color: '#d8dcd6', x: -0.9 + 0.84 * k, z: 0.13, hit: true })
    out.push({ id: 6, kind: 'bike', color: '#b85c3a', x: 0.13, z: 0.8 - 0.55 * k, v: true, hit: true })
  } else out.push({ id: 5, kind: 'bike', color: '#b85c3a', x: 0.13, z: loop(-t * 0.3), v: true })
  return out
}

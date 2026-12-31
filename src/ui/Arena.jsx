import { useEffect, useRef } from 'react'
import { S, click, ui, useUI } from '../store'

// ---------- camera and hand tracking. MediaPipe Hands finds 21 points on each hand.
// The model is served from public/hands, and every frame is processed in the visitor's browser.
let stream, tracker, loading
const DIR = `${import.meta.env.BASE_URL}hands/`
function loadTracker() {
  loading ??= new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = `${DIR}hands.js`; s.onload = ok; s.onerror = no; document.head.append(s)
  }).then(async () => {
    const h = new window.Hands({ locateFile: (f) => DIR + f })
    h.setOptions({ maxNumHands: 2, modelComplexity: 0, minDetectionConfidence: 0.6, minTrackingConfidence: 0.5 })
    await h.initialize(); tracker = h
  }).catch((e) => { loading = null; throw e })
  return loading
}
export async function startCamera() {
  ui().set({ cam: 'asking' })
  try {
    if (location.hash !== '#contact') history.replaceState(null, '', '#contact') // some hosts reload the page after permission is given
    stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 960 }, height: { ideal: 540 }, facingMode: 'user' }, audio: false })
    ui().set({ cam: 'loading', contact: 'aim', score: 0, cut: 0, left: 25 })
    loadTracker().catch(() => ui().contact === 'aim' && ui().set({ cam: 'broken' }))
    return true
  } catch { stopCamera(); ui().set({ cam: 'no' }); return false }
}
function stopCamera() { stream?.getTracks().forEach((t) => t.stop()); stream = null }

const BONES = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]]

// The camera picture fills the scene, behind the laptop and the fruit.
export function Feed() {
  const on = useUI((s) => (s.contact === 'aim' || s.contact === 'play') && !!s.cam && s.cam !== 'no'), ref = useRef()
  useEffect(() => { if (on && stream && ref.current) { ref.current.srcObject = stream; ref.current.play().catch(() => {}); S.video = ref.current } return () => { S.video = null } }, [on])
  return on ? <video ref={ref} className="feed" muted playsInline aria-hidden="true" /> : null
}

export default function Arena() {
  const at = useUI((s) => s.contact), live = at === 'play' || at === 'aim', cam = useUI((s) => s.cam), cv = useRef(), read = useRef()

  useEffect(() => {
    if (!live) return
    const c = cv.current, g = c.getContext('2d'), k = Math.min(2, devicePixelRatio), trails = { mouse: [], 0: [], 1: [] }
    const fit = () => { c.width = innerWidth * k; c.height = innerHeight * k; g.setTransform(k, 0, 0, k, 0, 0) }
    fit(); addEventListener('resize', fit); S.blade.length = 0
    // Every blade point remembers the one before it, so two hands never join into one cut.
    const ends = {}
    const add = (id, x, y, min = 3, gap = 0.25) => {
      const t = performance.now() / 1000, tr = trails[id], last = ends[id], p = { x, y, t }
      ends[id] = p
      if (last && t - last.t < gap && Math.hypot(x - last.x, y - last.y) >= min) { p.px = last.x; p.py = last.y; S.blade.push(p) }
      tr.push(p)
    }
    const move = (e) => { const all = e.getCoalescedEvents?.() ?? []; for (const q of all.length ? all : [e]) add('mouse', q.clientX, q.clientY) }
    const down = (e) => { trails.mouse.length = 0; ends.mouse = null; add('mouse', e.clientX, e.clientY) }
    addEventListener('pointermove', move); addEventListener('pointerdown', down)

    let hands = [], raf, busy = false, ms = 0, fps = 0, lastT = 0, seen = 0, dead = false, wrote = 0
    const tips = [null, null]
    const place = (p) => { const v = S.video, s = Math.max(innerWidth / v.videoWidth, innerHeight / v.videoHeight); return [innerWidth / 2 - (p.x - 0.5) * v.videoWidth * s, innerHeight / 2 + (p.y - 0.5) * v.videoHeight * s] }
    const got = (r) => {
      if (dead || !S.video) return
      const list = r.multiHandLandmarks ?? [], gap = Math.min(0.9, Math.max(0.25, 2.6 / Math.max(fps, 1))) // slow cameras get more time between points
      // Keep each hand on the same trail from frame to frame.
      const next = list.map((lm, i) => ({ pts: lm.map(place), who: r.multiHandedness?.[i]?.label === 'Left' ? 'Right' : 'Left', sure: r.multiHandedness?.[i]?.score ?? 0 }))
      if (next.length === 2 && tips[0] && tips[1]) { const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); if (d(next[0].pts[8], tips[0]) + d(next[1].pts[8], tips[1]) > d(next[0].pts[8], tips[1]) + d(next[1].pts[8], tips[0])) next.reverse() }
      next.forEach((h, i) => { const [x, y] = h.pts[8], o = tips[i], q = o && Math.hypot(x - o[0], y - o[1]) < innerWidth * 0.6 ? [o[0] + (x - o[0]) * 0.75, o[1] + (y - o[1]) * 0.75] : (trails[i].length = 0, ends[i] = null, [x, y]); tips[i] = q; add(i, q[0], q[1], 9, gap) })
      const t = performance.now() / 1000; for (let i = next.length; i < 2; i++) if (!ends[i] || t - ends[i].t > gap) tips[i] = null // forgive a dropped frame
      hands = next
    }
    const look = async (now) => {
      const v = S.video
      if (busy || !tracker || !v || v.readyState < 2 || !v.videoWidth) return
      busy = true; tracker.onResults(got)
      const t0 = performance.now()
      try { await tracker.send({ image: v }) } catch { if (!dead) ui().set({ cam: 'broken' }) }
      const t1 = performance.now(); ms = ms ? ms * 0.85 + (t1 - t0) * 0.15 : t1 - t0; if (lastT) fps = fps * 0.85 + 1000 / Math.max(1, t1 - lastT) * 0.15; lastT = t1; busy = false
      if (!dead && ui().cam === 'loading') ui().set({ cam: 'on' })
      // The round begins once a hand has been in view for a moment.
      if (ui().contact === 'aim') { seen = hands.length ? seen || now : 0; if (seen && now - seen > 900) { click(900, 0.2, 0.1); ui().set({ contact: 'play' }) } }
    }
    const draw = (now) => {
      raf = requestAnimationFrame(draw); look(now)
      const t = performance.now() / 1000
      g.clearRect(0, 0, innerWidth, innerHeight); g.lineCap = g.lineJoin = 'round'
      for (const h of hands) {
        const xs = h.pts.map((p) => p[0]), ys = h.pts.map((p) => p[1]), pad = 22, x = Math.min(...xs) - pad, y = Math.min(...ys) - pad, w = Math.max(...xs) - x + pad, b = Math.max(...ys) - y + pad, L = Math.min(34, w / 4)
        g.strokeStyle = 'rgba(255,241,214,.85)'; g.lineWidth = 3; g.beginPath(); for (const [i, j] of BONES) { g.moveTo(...h.pts[i]); g.lineTo(...h.pts[j]) } g.stroke()
        h.pts.forEach(([a, d], i) => { g.fillStyle = i === 8 ? '#ff6a3d' : '#fff1d6'; g.beginPath(); g.arc(a, d, i === 8 ? 10 : 5, 0, 7); g.fill() })
        g.strokeStyle = '#f7c81e'; g.lineWidth = 4; g.beginPath()
        for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x + w, y + b, -1, -1], [x, y + b, 1, -1]]) { g.moveTo(cx + L * sx, cy); g.lineTo(cx, cy); g.lineTo(cx, cy + L * sy) } g.stroke()
        const tag = `${h.who} hand ${Math.round(h.sure * 100)}%`; g.font = "700 15px 'Archivo Variable'"; const tw = g.measureText(tag).width
        g.fillStyle = '#f7c81e'; g.fillRect(x - 2, y - 30, tw + 18, 26); g.fillStyle = '#1b1d20'; g.fillText(tag, x + 7, y - 12)
      }
      for (const tr of Object.values(trails)) {
        while (tr.length && t - tr[0].t > 0.24) tr.shift()
        for (const [w, col] of [[18, 'rgba(255,241,214,.35)'], [7, '#ffffff']]) for (let i = 1; i < tr.length; i++) { g.strokeStyle = col; g.lineWidth = Math.max(0.5, w * (1 - (t - tr[i].t) / 0.24)); g.beginPath(); g.moveTo(tr[i - 1].x, tr[i - 1].y); g.lineTo(tr[i].x, tr[i].y); g.stroke() }
      }
      if (read.current && now - wrote > 250) { wrote = now; const n = hands.length; read.current.replaceChildren(...[[n, n === 1 ? 'hand' : 'hands'], [n * 21, 'points'], [Math.round(ms), 'ms'], [Math.round(fps), 'fps']].map(([v, l]) => { const s = document.createElement('span'), e = document.createElement('b'); e.textContent = v; s.append(e, ` ${l}`); return s })) }
    }
    raf = requestAnimationFrame(draw)
    const esc = (e) => e.key === 'Escape' && ui().set({ contact: ui().contact === 'aim' ? 'ready' : 'over' }); addEventListener('keydown', esc)
    return () => { dead = true; cancelAnimationFrame(raf); removeEventListener('resize', fit); removeEventListener('keydown', esc); removeEventListener('pointermove', move); removeEventListener('pointerdown', down); stopCamera(); if (ui().cam && ui().cam !== 'no') ui().set({ cam: '' }) }
  }, [live])

  if (!live) return null
  return <div className="arena" aria-hidden="true"><canvas ref={cv} />{cam === 'on' && <p className="vision" ref={read} />}</div>
}

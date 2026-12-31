import { create } from 'zustand'

// Things that change every frame. Plain object on purpose: no React re-renders.
export const S = {
  boot: 0, pos: 0, local: [], vel: 0, mx: 0, my: 0, doze: 0, idleAt: performance.now(),
  opsT: 0, incidentAt: -1, sentAt: -1, runAt: 0, ripple: [0, 0, -99], blade: [], draft: null, reverseAt: -99, play: null, fxAt: 0, laptopBox: null, pressed: new Set(),
}
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches

// Three layouts: wide (text beside the laptop), stacked (tall screens, laptop on top) and side (short screens, laptop on the left while cards scroll).
// Keep these in step with the media queries in styles.css.
export const wideQuery = matchMedia('(min-width: 900px) and (min-height: 540px) and (min-aspect-ratio: 11/10)')
const flatQuery = matchMedia('(min-aspect-ratio: 11/10)')
export const isWide = () => wideQuery.matches
export const isSide = () => !wideQuery.matches && flatQuery.matches

// Things the interface reacts to.
export const useUI = create((set) => ({
  set,
  active: 0, booted: false,
  key: 'K', charge: 0, hour: 8,
  ops: 'idle', // idle, running, review, approved, done
  incident: 0, // 0 idle, 1 trigger, 2 verify, 3 classify, 4 dispatch
  machine: false, report: 0, playing: false,
  tech: -1, soft: -1, cert: 0,
  fan: 0, // 0 technical, 1 soft
  contact: 'ready', // ready, play, over, form, sent
  score: 0, left: 0, cut: 0,
  sound: false, quick: false, terminal: false, binned: false,
}))
export const ui = () => useUI.getState()

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const smooth = (v) => { v = clamp(v); return v * v * (3 - 2 * v) }
export const mix = (a, b, t) => a + (b - a) * t
export const damp = (a, b, k, dt) => mix(a, b, 1 - Math.exp(-k * dt))
// 1 while section i is on stage, fading to 0 as it leaves. Depends only on scroll, so it rewinds.
export const near = (i, w = 0.6) => smooth(1 - Math.abs(S.pos - i) / w)

let ac
export function click(f = 1800, len = 0.03, vol = 0.05) {
  if (!ui().sound) return
  ac ??= new AudioContext()
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime
  o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f / 4, t + len)
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len)
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len)
}

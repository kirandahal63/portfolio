import Lenis from 'lenis'
import { IDX, sections } from './data'
import { S, ui, clamp, smooth, mix, reduced, isWide } from './store'

const rgb = sections.map((s) => [1, 3, 5].map((i) => parseInt(s.bg.slice(i, i + 2), 16)))
let lenis, layout = [], armed = false, dir = 1, touched = 0, gliding = 0

function measure() {
  layout = sections.map(({ id }) => {
    const el = document.getElementById(id)
    return { top: el.offsetTop, h: el.offsetHeight }
  })
}

// On a wide screen every panel must fit without being cut off, so one that is too tall is scaled down a little.
function fitPanels() {
  const wide = isWide()
  for (const el of document.querySelectorAll('.stick > .panel')) {
    const now = +el.style.zoom || 1, css = getComputedStyle(el.parentElement), room = el.parentElement.clientHeight - parseFloat(css.paddingTop) - parseFloat(css.paddingBottom)
    const h = el.getBoundingClientRect().height / now, z = wide && h > room ? Math.max(0.7, Math.floor(room / h * 100) / 100) : 1
    if (Math.abs(z - now) > 0.012) el.style.zoom = z === 1 ? '' : z
  }
}

// at: how far into the scene to land, 0 to 1. The skills scene opens as you scroll, so links land inside it.
export function goTo(id, at = id === 'skills' ? 0.42 : 0) {
  const el = document.getElementById(id)
  if (!el) return
  S.boot = 1; armed = false
  const y = el.offsetTop + (el.offsetHeight - innerHeight) * at
  if (lenis) { lenis.start(); lenis.scrollTo(y, { duration: 1.6, force: true }) }
  else scrollTo(0, y)
}
// A flick is enough: if you stop between two scenes, the page finishes the move for you.
// Any new scroll takes over straight away. Only for wheels and trackpads.
function settle(now, y) {
  if (!lenis || !armed || !isWide() || now - touched < 170 || now < gliding || ui().contact === 'play' || ui().contact === 'aim') return
  const vh = innerHeight
  for (const { top, h } of layout.slice(0, -1)) {
    const leave = top + h - vh, q = (y - leave) / vh
    if (q > 0.01 && q < 0.99) {
      const on = dir > 0 ? q > 0.1 : q > 0.9
      gliding = now + 1400
      lenis.scrollTo(on ? top + h : leave, { duration: Math.abs(S.pos - 8.5) < 0.5 ? 1.35 : 0.95, easing: (t) => 1 - (1 - t) ** 3 })
      return
    }
  }
  armed = false
}
// "Play": the site runs by itself like a film. Any scroll, key or touch hands control back.
const HOLD = { home: 3.2, about: 4, experience: 5, work: 3, saans: 5.5, opspilot: 7, sadaksetu: 8, nagarai: 5, playground: 4, skills: 0.4, certificates: 4 }
let cue = 0, shot = -1
export function play(on = !ui().playing) {
  ui().set({ playing: on }); if (!on) return
  shot = -1; cue = 0; armed = false
  if (S.pos > IDX.contact - 0.1) goTo('home')
}
function film(now) {
  if (!ui().playing || S.boot < 1) return
  const at = Math.round(S.pos), id = sections[at].id
  if (Math.abs(S.pos - at) > 0.02) return
  if (id === 'contact' || id === 'credits') return ui().set({ playing: false })
  if (shot !== at) {
    shot = at; cue = now + HOLD[id] * 1000
    if (id === 'opspilot' && ui().ops !== 'running') { S.opsT = 0; ui().set({ ops: 'running' }) }
    if (id === 'sadaksetu') { S.incidentAt = now / 1000; ui().set({ incident: 0 }) }
    if (id === 'saans') S.runAt = now / 1000
  } else if (now > cue) {
    if (id === 'opspilot' && ui().ops === 'review') ui().set({ ops: 'approved' })
    // The skills scene is long: play through all of it before moving on.
    const inside = id === 'skills' && S.local[at] < 0.98, y = inside ? layout[at].top + layout[at].h - innerHeight : layout[at + 1].top
    cue = now + (inside ? 12000 : 1e6)
    if (lenis) lenis.scrollTo(y, { duration: inside ? 10 : 1.9, force: true, easing: inside ? (t) => t : (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2) }); else scrollTo(0, y)
  }
}
export const pause = (on) => lenis && (on ? lenis.stop() : lenis.start())

// Everything on stage is a pure function of scroll position, which is why scrolling up rewinds it.
function read(y) {
  const vh = innerHeight
  let pos = 0
  layout.forEach(({ top, h }, i) => {
    S.local[i] = clamp((y - top) / Math.max(1, h - vh))
    const leave = top + h - vh
    if (y >= top) pos = i + (i < layout.length - 1 ? smooth((y - leave) / vh) : 0)
  })
  S.pos = pos
  S.end = clamp(1 - (document.documentElement.scrollHeight - vh - y) / (vh * 0.95)) // the last stretch of the credits
}

export function startScroll() {
  if (!reduced) lenis = new Lenis({ lerp: 0.12, wheelMultiplier: 1.25 })
  measure()
  const ro = new ResizeObserver(() => { fitPanels(); measure() })
  ro.observe(document.body); document.querySelectorAll('.stick, .stick > .panel').forEach((el) => ro.observe(el))
  addEventListener('resize', fitPanels)
  const root = document.documentElement
  let raf, last = performance.now(), py = scrollY, startled = false
  const wake = () => { S.idleAt = performance.now() }
  const move = (e) => { wake(); S.mx = (e.clientX / innerWidth) * 2 - 1; S.my = (e.clientY / innerHeight) * 2 - 1 }
  addEventListener('pointermove', move, { passive: true })
  for (const e of ['scroll', 'keydown', 'pointerdown']) addEventListener(e, wake, { passive: true })

  const stop = () => { if (ui().playing) ui().set({ playing: false }) }
  addEventListener('touchmove', stop, { passive: true })
  const wheel = (e) => { if (e.ctrlKey || ui().quick || ui().terminal) return; armed = true; gliding = 0; stop(); dir = Math.sign(e.deltaY) || dir; touched = performance.now() }
  addEventListener('wheel', wheel, { passive: true })
  let stage = ''
  const giant = document.querySelector('.giant')
  const sticks = sections.map(({ id }) => document.querySelector(`#${id} > .stick`)), shown = []
  const fade = (i, v) => { v = v.toFixed(2); if (sticks[i] && shown[i] !== v) { shown[i] = v; sticks[i].style.opacity = v === '1.00' ? '' : v } }
  const fills = [...document.querySelectorAll('.scrub i')]

  const tick = (now) => {
    raf = requestAnimationFrame(tick)
    const dt = Math.min(0.1, (now - last) / 1000); last = now
    lenis?.raf(now)
    const y = scrollY, vhNow = innerHeight
    settle(now, y)
    S.vel = mix(S.vel, Math.abs(y - py) / Math.max(dt, 0.001) / 1000, 0.15); py = y
    if (y > 40) startled = true
    if (S.boot < 1) S.boot = Math.min(1, S.boot + dt / (startled ? 0.5 : 3.6))
    if (reduced) S.boot = 1
    if (S.boot >= 1 && !ui().booted) ui().set({ booted: true })
    read(y)
    const idle = !reduced && !S.play && now - S.idleAt > 25000 && !ui().quick && ui().contact !== 'play' && ui().contact !== 'aim'
    S.doze = mix(S.doze, idle ? 1 : 0, 1 - Math.exp(-(idle ? 1.5 : 7) * dt))

    const i = Math.floor(S.pos)
    const t = smooth((S.pos - i - 0.25) / 0.5), a = rgb[i], b = rgb[Math.min(i + 1, rgb.length - 1)], c = `rgb(${a.map((v, k) => Math.round(mix(v, b[k], t))).join()})`
    if (c !== stage) { stage = c; root.style.backgroundColor = c }
    const g = (clamp((S.boot - 0.5) * 3) * clamp(1 - S.pos * 2.2)).toFixed(3) + (S.pos < 1 ? (S.pos * -30).toFixed(2) : '')
    if (g !== shown.giant) { shown.giant = g; giant.style.opacity = clamp((S.boot - 0.5) * 3) * clamp(1 - S.pos * 2.2); giant.style.transform = `translateY(${S.pos < 1 ? S.pos * -30 : 0}vh)` }
    // Old text leaves before it reaches the menu; new text arrives once the colour has changed.
    const wide = isWide(), frac = S.pos - i
    sticks.forEach((_, n) => fade(n, !wide ? 1 : n === i ? 1 - smooth((frac - 0.04) / 0.3) : n === i + 1 ? smooth((frac - 0.62) / 0.33) : 0))
    sticks.forEach((el, n) => { if (el && n === Math.round(S.pos) && S.boot > 0.85 && el.dataset.on !== '1') el.dataset.on = '1'; else if (el && Math.abs(n - S.pos) > 0.9 && el.dataset.on === '1') el.dataset.on = '0' })
    // The scrubber along the bottom fills chapter by chapter.
    fills.forEach((el, n) => { const { top, h } = layout[n], v = clamp((y - top) / h).toFixed(3); if (shown[`f${n}`] !== v) { shown[`f${n}`] = v; el.style.transform = `scaleX(${n === fills.length - 1 && y > root.scrollHeight - vhNow - 4 ? 1 : v})` } })
    film(now)
    const act = Math.round(S.pos)
    root.dataset.tone = sections[act].tone
    if (act !== ui().active) ui().set({ active: act })
    // The skills scene has two halves, one per fan.
    if (act === 9) { const h = S.local[9] > 0.57 ? 1 : 0; if (h !== S.half) { S.half = h; ui().set({ fan: h }) } }
  }
  raf = requestAnimationFrame(tick)
  return () => {
    cancelAnimationFrame(raf); ro.disconnect(); lenis?.destroy(); lenis = null
    removeEventListener('pointermove', move); removeEventListener('resize', fitPanels); removeEventListener('wheel', wheel)
    for (const e of ['scroll', 'keydown', 'pointerdown']) removeEventListener(e, wake)
  }
}

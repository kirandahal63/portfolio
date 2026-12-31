import { useEffect, useRef, useState } from 'react'
import { alsoBuilt, certs, experience, me, projects, sections, softSkills, techSkills } from '../data'
import { S, ui, useUI } from '../store'
import { goTo, pause, play } from '../scroll'
import photo from '../assets/kiran.jpg'

export function Nav() {
  const active = useUI((s) => s.active), sound = useUI((s) => s.sound), machine = useUI((s) => s.machine)
  const items = [['About', 'about', [1]], ['Experience', 'experience', [2]], ['Work', 'work', [3, 4, 5, 6, 7]], ['Playground', 'playground', [8]], ['Skills', 'skills', [9]], ['Certificates', 'certificates', [10]], ['Contact', 'contact', [11]]]
  return (
    <nav aria-label="Main">
      <button className="logo" onClick={() => goTo('home')}>Kiran</button>
      <ul>{items.map(([n, id, on]) => <li key={id} className={`n-${id}`}><button aria-current={on.includes(active) || undefined} onClick={() => goTo(id)}>{n}</button></li>)}</ul>
      <div className="tools">
        {machine && <button onClick={() => ui().set({ machine: false })}>Exit machine view</button>}
        <button className="n-sound" aria-pressed={sound} onClick={() => ui().set({ sound: !sound })}>Sound {sound ? 'on' : 'off'}</button>
        <button className="n-quick" onClick={() => ui().set({ quick: true })}>Quick view</button>
      </div>
    </nav>
  )
}

// The bar along the bottom works like a video player's: play, chapters, and where you are.
const CHAPTER = { home: 'Kiran', about: 'Five keys', experience: 'Experience', work: 'Projects', saans: 'Saans', opspilot: 'OpsPilot', sadaksetu: 'SadakSetu', nagarai: 'NagarAI', playground: 'Playground', skills: 'Skills', certificates: 'Certificates', contact: 'Contact', credits: 'Credits' }
export function Scrubber() {
  const playing = useUI((s) => s.playing), active = useUI((s) => s.active), game = useUI((s) => s.contact === 'play' || s.contact === 'aim')
  return (
    <div className="player overlay" hidden={game || active === 0}>
      <button className="pp" aria-label={playing ? 'Pause' : 'Play the site as a film'} onClick={() => play()}>
        <svg viewBox="0 0 24 24" aria-hidden="true">{playing ? <path d="M6 4h4v16H6zM14 4h4v16h-4z" /> : <path d="M6 3l15 9-15 9z" />}</svg>
      </button>
      <span className="now" aria-live="off">{CHAPTER[sections[active].id]}</span>
      <div className="scrub">
        {sections.map((s) => <button key={s.id} aria-label={`Go to ${CHAPTER[s.id]}`} onClick={() => { ui().set({ playing: false }); goTo(s.id) }}><span><i /></span><b>{CHAPTER[s.id]}</b></button>)}
      </div>
    </div>
  )
}

// Boxes around what is really on the page, measured live.
export function MachineView() {
  const on = useUI((s) => s.machine), [boxes, set] = useState([])
  useEffect(() => {
    if (!on) return
    const t = setInterval(() => {
      const out = [...document.querySelectorAll('[data-see]')].map((el) => { const r = el.getBoundingClientRect(); return [el.dataset.see, r.x, r.y, r.width, r.height] })
        .filter(([, , y, w, h]) => w && y < innerHeight - 40 && y + h > 90)
      if (S.laptopBox && S.pos < 11.9) out.push(['laptop', ...S.laptopBox])
      set(out)
    }, 80)
    return () => clearInterval(t)
  }, [on])
  if (!on) return null
  return <div className="seen" aria-hidden="true">{boxes.map(([n, x, y, w, h], i) => <i key={i} style={{ transform: `translate(${x - 8}px,${y - 6}px)`, width: w + 16, height: h + 12 }}><b>{n}</b></i>)}</div>
}

function useModal(open, close) {
  const ref = useRef()
  useEffect(() => {
    if (!open) return
    const back = document.activeElement
    pause(true); ref.current.showModal()
    return () => { pause(false); back?.focus?.({ preventScroll: true }) }
  }, [open])
  return { ref, onCancel: (e) => { e.preventDefault(); close() }, onClick: (e) => { if (e.target === ref.current) close() } }
}

export function Terminal() {
  const open = useUI((s) => s.terminal), close = () => ui().set({ terminal: false })
  const modal = useModal(open, close), [log, setLog] = useState([['', 'Type help to see what this can do.']]), [v, setV] = useState('')
  const run = (e) => {
    e.preventDefault()
    const c = v.trim().toLowerCase(); setV(''); if (!c) return
    const jump = (id, t) => { setTimeout(() => { close(); goTo(id) }, 500); return t }
    const p = projects.find((x) => c.includes(x.id))
    const r = c === 'help' ? 'projects, playground, skills, certificates, cv, contact, hire kiran, open saans, sound, exit'
      : c === 'exit' ? (close(), '') : c.startsWith('hire') ? jump('contact', 'Excellent decision. Fruit first.')
      : p ? jump(p.id, `Opening ${p.name}.`) : c.startsWith('project') || c === 'ls' ? projects.map((x) => x.name).join(', ')
      : /^(skills|certificates|playground|contact|about|experience)$/.test(c) ? jump(c, `Going to ${c}.`)
      : c === 'cv' ? (setTimeout(() => ui().set({ terminal: false, quick: true }), 400), 'Opening quick view.')
      : c === 'sound' ? (ui().set({ sound: !ui().sound }), 'Sound switched.') : c.startsWith('sudo') ? 'Nice try. My laptop, my rules.'
      : `No command called ${c}. Type help for the list.`
    setLog((l) => [...l.slice(-6), [c, r]])
  }
  if (!open) return null
  return (
    <dialog {...modal} className="overlay term" aria-label="Command line" data-lenis-prevent>
      {log.map(([c, r], i) => <div key={i}>{c && <p>&gt; {c}</p>}<p className="out">{r}</p></div>)}
      <form onSubmit={run}><label htmlFor="cmd">&gt;</label><input id="cmd" autoFocus autoComplete="off" spellCheck="false" value={v} onChange={(e) => setV(e.target.value)} aria-label="Command" /></form>
    </dialog>
  )
}

export function QuickView() {
  const open = useUI((s) => s.quick), close = () => ui().set({ quick: false }), modal = useModal(open, close)
  if (!open) return null
  return (
    <dialog {...modal} className="overlay quick" aria-label="Quick view" data-lenis-prevent>
      <div className="q">
        <header>
          <img src={photo} alt="Kiran Dahal" />
          <div><h2>Kiran Dahal</h2><p>{me.role}, {me.place}</p><p>{me.line}</p><p><a href={`mailto:${me.email}`}>{me.email}</a> <a href={me.github}>GitHub</a> <a href={me.linkedin}>LinkedIn</a></p></div>
          <button className="btn dark" onClick={close}>Close</button>
        </header>
        <h3>Projects</h3>
        {projects.map((p) => <article key={p.id}><h4>{p.name}</h4><div><p><b>{p.one}</b></p><p>{p.built}</p><p>{p.stack.join(', ')}</p>{p.link && <a href={p.link}>View code on GitHub</a>}</div></article>)}
        {alsoBuilt.map(([n, d]) => <article key={n}><h4>{n}</h4><p>{d}</p></article>)}
        <h3>Experience and education</h3>
        {[...experience].reverse().map((e) => <article key={e.what}><h4>{e.when}</h4><div><p><b>{e.what}</b>, {e.where}</p>{e.points && <ul>{e.points.map((x) => <li key={x}>{x}</li>)}</ul>}</div></article>)}
        <h3>Skills</h3>
        {techSkills.map((s) => <article key={s.name}><h4>{s.name}</h4><p>{s.tools.join(', ')}</p></article>)}
        <article><h4>Soft skills</h4><p>{softSkills.map((s) => s.name).join(', ')}</p></article>
        <h3>Awards and certificates</h3>
        <ul>{certs.map((c) => <li key={c.name}>{c.link ? <a href={c.link}>{c.name}</a> : c.name}{c.by && `, ${c.by}`}</li>)}</ul>
      </div>
    </dialog>
  )
}

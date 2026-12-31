import { useEffect, useRef, useState } from 'react'
import { certs, experience, keyFacts, me, projects, softSkills, techSkills, nextUp } from '../data'
import { S, click, ui, useUI } from '../store'
import { goTo } from '../scroll'
import { startCamera } from './Arena'
import { keyAt } from '../scene/keys'

const ripple = (l) => { S.ripple = [keyAt[l].x, keyAt[l].z, performance.now() / 1000] }

const touch = matchMedia('(pointer: coarse)').matches
export function Home() {
  return (
    <section id="home" className="s-home">
      <div className="stick">
        <div className="panel hero-l">
          <h1 data-see="heading">Kiran Dahal</h1>
          <p className="lead">{me.role}. {me.line}</p>
        </div>
        <div className="panel hero-r">
          <p lang="ne" className="np">किरण</p>
          <p>A ray of light, inspiring ideas and illuminating possibilities.</p>
          <div className="row">
            <button className="btn" data-see="button" onClick={() => goTo('work')}>See the work</button>
            <button className="btn ghost" onClick={() => ui().set({ quick: true })}>Quick view</button>
          </div>
        </div>
      </div>
    </section>
  )
}

export function About() {
  const key = useUI((s) => s.key)
  return (
    <section id="about" className="left">
      <div className="stick">
        <div className="panel">
          <h2 data-see="heading">Five keys to me</h2>
          <p className="lead">I study AI in Kathmandu and build systems for problems I can see from the street.</p>
          <div className="keys" role="group" aria-label="Pick a key">
            {Object.keys(keyFacts).map((k) => (
              <button key={k} aria-pressed={k === key} onClick={() => { ui().set({ key: k }); ripple(k); click(1400) }}>{k}</button>
            ))}
          </div>
          <div className="fact" aria-live="polite">
            <h3>{keyFacts[key][0]}</h3>
            <p>{keyFacts[key][1]}</p>
          </div>
          <p className="hint">Press one here, on the laptop, or on your own keyboard. Every key lights up.</p>
        </div>
      </div>
    </section>
  )
}

export function Experience() {
  const n = useUI((s) => s.charge)
  return (
    <section id="experience" className="left tall">
      <div className="stick">
        <div className="panel">
          <h2 data-see="heading">Experience charges me up</h2>
          <ol className="path">
            {experience.map((e, i) => (
              <li key={e.what} data-on={i < n} data-job={!!e.points}>
                <span className="when">{e.when}</span>
                <div>
                  <h3>{e.what}</h3>
                  <p>{e.where}</p>
                  {e.points && <ul>{e.points.map((p) => <li key={p}>{p}</li>)}</ul>}
                </div>
              </li>
            ))}
            <li className="next" data-on={n >= experience.length}>
              <span className="when">{nextUp.when}</span>
              <div><h3>{nextUp.what}</h3><p>{nextUp.text}</p></div>
            </li>
          </ol>
        </div>
      </div>
    </section>
  )
}

export function Work() {
  return (
    <section id="work" className="left">
      <div className="stick">
        <div className="panel">
          <h2 data-see="heading">Four projects, four worlds</h2>
          <p className="lead">Each one takes over the laptop. Open an app, or keep scrolling through all of them.</p>
          <ul className="apps">
            {projects.map((p) => (
              <li key={p.id}><button onClick={() => goTo(p.id)}><b>{p.name}</b><span>{p.kind}</span></button></li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

export function Skills() {
  const fan = useUI((s) => s.fan), field = fan ? 'soft' : 'tech', list = fan ? softSkills : techSkills, sel = useUI((s) => s[field])
  return (
    <section id="skills" className="left reel">
      <div className="stick">
        <div className="panel">
          <h2 data-see="heading">{fan ? 'How I work' : 'What I work with'}</h2>
          <p className="lead">{fan ? 'The second fan carries the skills that don’t come with a logo.' : 'My thirty tools, blown clean and spinning. Hover over a logo to see its name.'}</p>
          <div className="blades" role="group" aria-label={fan ? 'Soft skills' : 'Technical skills'}>
            {list.map((s, i) => <button key={s.name} aria-pressed={i === sel} onClick={() => { click(900, 0.05); ui().set({ [field]: i === sel ? -1 : i }) }}>{s.name}</button>)}
          </div>
          <p className="say" aria-live="polite">{sel < 0 ? 'Pick one to light it up.' : fan ? list[sel].proof ?? 'One of my strengths.' : list[sel].tools.join(', ')}</p>
          <div className="row">
            <button className="btn" onClick={() => { ui().set({ [field]: -1 }); S.reverseAt = performance.now() / 1000; click(220, 0.4, 0.1) }}>Blow the dust off</button>
            <button className="btn ghost" onClick={() => goTo('skills', fan ? 0.42 : 0.96)}>{fan ? 'Back to tools' : 'Next fan'}</button>
          </div>
        </div>
      </div>
    </section>
  )
}

export function Certificates() {
  const at = useUI((s) => s.cert), c = certs[at], row = useRef(), go = (i) => { click(700, 0.06); const n = i % certs.length, el = row.current?.children[n]; ui().set({ cert: n }); if (el) row.current.scrollTo({ left: el.offsetLeft - (row.current.offsetWidth - el.offsetWidth) / 2, behavior: 'smooth' }) }
  return (
    <section id="certificates" className="left">
      <div className="stick">
        <div className="panel">
          <h2 data-see="heading">On paper, too</h2>
          <p className="lead">My award and five certificates. Pick a card to bring it forward.</p>
          <ul className="certs" ref={row}>
            {certs.map((x, i) => <li key={x.name}><button aria-pressed={i === at} onClick={() => go(i)}><b>{x.name}</b><span>{x.by || x.kind}</span></button></li>)}
          </ul>
          <div className="row">
            {c.link ? <a className="btn" href={c.link}>{c.verify ? 'Verify certificate' : 'Open certificate'}</a> : <button className="btn" onClick={() => go(at + 1)}>Next card</button>}
            {c.link && <button className="btn ghost" onClick={() => go(at + 1)}>Next card</button>}
          </div>
        </div>
      </div>
    </section>
  )
}

const DRAFT = 'kiran-draft'
export function Contact() {
  const at = useUI((s) => s.contact), score = useUI((s) => s.score), cut = useUI((s) => s.cut), left = useUI((s) => s.left), cam = useUI((s) => s.cam)
  const [f, setF] = useState(() => { try { return JSON.parse(sessionStorage.getItem(DRAFT)) } catch { return null } })
  const v = f ?? { name: '', email: '', need: 'An AI project', msg: '' }
  const [state, setState] = useState('') // '', busy, sent, mail, failed
  const [copied, setCopied] = useState('')
  const put = (k) => (e) => { const n = { ...v, [k]: e.target.value }; setF(n); try { sessionStorage.setItem(DRAFT, JSON.stringify(n)) } catch { /* private mode */ } }
  useEffect(() => { S.draft = f }) // the laptop shows the message as it is typed

  const body = `${v.msg}\n\n${v.name}\n${v.email}${cut ? `\n\nFruit score: ${score}` : ''}`
  const mail = `mailto:${me.email}?subject=${encodeURIComponent(`${v.need}, from ${v.name}`)}&body=${encodeURIComponent(body)}`
  const fly = () => { S.sentAt = performance.now() / 1000; ui().set({ contact: 'sent' }); click(400, 0.5, 0.08) }
  const start = () => { goTo('contact'); ui().set({ contact: 'play', score: 0, cut: 0, left: 25 }) }

  async function send(e) {
    e.preventDefault()
    const hook = import.meta.env.VITE_CONTACT_WEBHOOK
    if (!hook) { fly(); setState('mail'); const a = document.createElement('a'); a.href = mail; a.click(); return }
    setState('busy')
    try {
      const r = await fetch(hook, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...v, score }) })
      if (!r.ok) throw new Error(r.status)
      fly(); setState('sent'); setF(null); try { sessionStorage.removeItem(DRAFT) } catch { /* private mode */ }
    } catch { setState('failed') }
  }
  const copy = (text, what) => navigator.clipboard.writeText(text).then(() => setCopied(what), () => setCopied('failed'))
  const again = () => { S.sentAt = -1; setState(''); setCopied(''); ui().set({ contact: 'form' }) }
  const write = () => ui().set({ contact: 'form' })

  return (
    <section id="contact" className="right">
      <div className="stick">
        <div className="panel">
          {at === 'ready' && <>
            <h2 data-see="heading">Slice first, talk after</h2>
            <p className="lead">Fruit flies out of the laptop for 25 seconds. Turn on your camera and cut it with your finger: computer vision follows 21 points on each hand. Just don’t cut prod.</p>
            <div className="row">
              <button className="btn" data-see="button" disabled={cam === 'asking'} onClick={() => { goTo('contact'); startCamera() }}>{cam === 'asking' ? 'Waiting for the camera' : 'Play with camera'}</button>
              <button className="btn ghost" onClick={() => { ui().set({ cam: '' }); start() }}>Play with {touch ? 'touch' : 'mouse'}</button>
              <button className="btn ghost" onClick={write}>Skip to message</button>
            </div>
            {cam === 'no' ? <p className="note" role="status">The camera did not open. If you just allowed it, press the button again. The {touch ? 'touch' : 'mouse'} version works too.</p>
              : <p className="hint">Hand tracking uses MediaPipe and runs inside your browser. The camera picture is never recorded or sent.</p>}
          </>}
          {at === 'aim' && <div className="aim" aria-live="polite">
            <h2>{cam === 'broken' ? 'Hand tracking did not load' : cam === 'on' ? 'Show me your hand' : 'Waking up the tracker'}</h2>
            <p className="lead">{cam === 'broken' ? 'You can still play with the mouse.' : cam === 'on' ? 'Hold it up to the camera. The round starts when I see it.' : 'The first time takes a few seconds.'}</p>
            <div className="row"><button className="btn ghost" onClick={() => { ui().set({ cam: '' }); start() }}>Use the {touch ? 'screen' : 'mouse'}</button><button className="btn ghost" onClick={() => ui().set({ contact: 'ready' })}>Cancel</button></div>
          </div>}
          {at === 'play' && <div className="score">
            <p><b>{score}</b> points</p><p><b>{left}</b> seconds</p>
            <button className="btn ghost" onClick={() => ui().set({ contact: 'over' })}>Stop</button>
          </div>}
          {at === 'over' && <>
            <h2 aria-live="polite">{score} points</h2>
            <p className="lead">{cut ? `You cut ${cut} ${cut === 1 ? 'thing' : 'things'}. ` : 'The fruit got away. '}Now tell me what you want to build.</p>
            <div className="row"><button className="btn" onClick={write}>Write a message</button><button className="btn ghost" onClick={() => ui().set({ contact: 'ready' })}>Play again</button></div>
          </>}
          {at === 'form' && <>
            <h2>So, what are we building?</h2>
            <form onSubmit={send}>
              <label htmlFor="c-name">Your name<input id="c-name" required autoComplete="name" value={v.name} onChange={put('name')} /></label>
              <label htmlFor="c-email">Email<input id="c-email" type="email" required autoComplete="email" value={v.email} onChange={put('email')} /></label>
              <label htmlFor="c-need" className="wide">What you need
                <select id="c-need" value={v.need} onChange={put('need')}>{['An AI project', 'Automation', 'Data work', 'A website', 'Someone for my team', 'Just saying hello'].map((o) => <option key={o}>{o}</option>)}</select></label>
              <label htmlFor="c-msg" className="wide">Message<textarea id="c-msg" rows="3" required value={v.msg} onChange={put('msg')} /></label>
              <button className="btn wide" disabled={state === 'busy'}>{state === 'busy' ? 'Sending' : 'Send message'}</button>
              {state === 'failed' && <p className="wide" role="alert">That did not send. Check your connection and try again, or email {me.email}.</p>}
            </form>
          </>}
          {at === 'sent' && <div className="done" aria-live="polite">
            <h2>{state === 'sent' ? 'Message sent' : 'One more step'}</h2>
            <p className="lead">{state === 'sent' ? 'Thanks. I’ll reply by email.' : 'Your email app should open with the message ready. Press send there. If nothing opened, copy it instead.'}</p>
            <div className="row">
              {state !== 'sent' && <button className="btn" onClick={() => copy(body, 'msg')}>{copied === 'msg' ? 'Message copied' : 'Copy message'}</button>}
              <button className="btn ghost" onClick={again}>Write another</button>
            </div>
          </div>}
          {at !== 'play' && at !== 'aim' && <ul className="links">
            <li><button onClick={() => copy(me.email, 'mail')}>{copied === 'mail' ? 'Email copied' : me.email}</button></li>
            <li><a href={me.github}>GitHub</a></li>
            <li><a href={me.linkedin}>LinkedIn</a></li>
          </ul>}
        </div>
      </div>
    </section>
  )
}

export function Credits() {
  return (
    <section id="credits">
      <div className="after">
        <p>AFTER THE CREDITS...</p>
        <h3>WAIT. YOU’RE STILL HERE?</h3>
        <p>Well, since you’re here...</p>
        <p>The next big idea is probably already in progress.</p>
        <div><p>STARRING</p><h3 className="big">KIRAN DAHAL</h3><p>IN A STORY THAT’S STILL BEING WRITTEN.</p></div>
        <p>That’s a wrap. See you in the next one.</p>
      </div>
      <div className="fin"><div>
        <h3 className="big">THE END... FOR NOW.</h3>
        <button className="btn" onClick={() => { S.sentAt = -1; ui().set({ contact: 'ready', score: 0, cut: 0, cam: '', binned: false, tech: -1, soft: -1 }); S.play = null; goTo('home') }}>Watch again</button>
      </div></div>
    </section>
  )
}

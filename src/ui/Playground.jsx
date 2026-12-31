import { useEffect, useRef, useState } from 'react'
import { S, click, isWide, reduced, smooth, wideQuery } from '../store'
import { goTo } from '../scroll'
import { classify, samples } from './tweets'

const NODES = {
  tweets: ['Incoming tweets', 'Trigger', <><path d="M4 5h16v11H11l-5 4v-4H4z" /><path d="M8 9h8M8 12.5h5" /></>],
  ai: ['AI classifier', 'Reads each tweet', <><rect x="6" y="6" width="12" height="12" rx="2.5" /><path d="M10 10h4v4h-4zM9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3" /></>],
  if: ['Is it a natural disaster?', 'Condition', <><path d="M4 12h5M9 12l4-6h6M9 12l4 6h6" /><path d="M16.500 3.500L19 6l-2.500 2.500M16.500 15.500L19 18l-2.500 2.500" /></>],
  log: ['Filter and log', 'Action', <><path d="M4 5h16l-6 7.500V19l-4 1.500v-8z" /></>],
  alert: ['Alert and report', 'Action', <><path d="M6 17V11a6 6 0 0 1 12 0v6l1.500 1.500h-15z" /><path d="M10 21h4M12 5V3" /></>],
}
const RIGHT = { 'tweets.out': 'ai', 'ai.out': 'if', 'if.yes': 'alert', 'if.no': 'log' }
const FIX = { 'tweets.out': ['Incoming tweets', 'Should go to the AI classifier'], 'ai.out': ['AI classifier', 'Should go to the condition'], 'if.yes': ['Condition, true', 'Should raise the alert'], 'if.no': ['Condition, false', 'Should be filtered and logged'] }
const HOME = { tweets: [1, 32], ai: [24, 32], if: [47, 32], log: [77, 3], alert: [77, 52] }
const TALL = { tweets: [34, 2], ai: [34, 25], if: [34, 48], log: [2, 72], alert: [66, 72] }
const PORTS = { tweets: ['out'], ai: ['out'], if: ['yes', 'no'] }
const wait = (ms) => new Promise((r) => setTimeout(r, reduced ? 0 : ms))

function Board({ over, wires, setWires, run, locked, onShow }) {
  const [at, setAt] = useState(over ? HOME : TALL), [pen, setPen] = useState(null), [, redraw] = useState(0), root = useRef()
  useEffect(() => {
    const ro = new ResizeObserver(() => redraw((n) => n + 1)); ro.observe(root.current)
    if (!over) return () => ro.disconnect()
    S.board = root.current // sits exactly on the laptop's screen
    let raf; const f = () => { raf = requestAnimationFrame(f); const k = S.play ? 0 : smooth((0.3 - Math.abs(S.pos - 8)) / 0.18) * (1 - (S.lean ?? 0)), s = root.current.style; s.opacity = k; s.visibility = k > 0.01 ? 'visible' : 'hidden'; s.pointerEvents = k > 0.85 ? 'auto' : 'none' }
    f(); return () => { ro.disconnect(); cancelAnimationFrame(raf); S.board = null }
  }, [over])

  const box = (k) => root.current?.querySelector(`[data-k="${k}"] .box`)
  const spot = (k, port) => {
    const b = box(k); if (!b) return [0, 0]
    const n = b.parentElement, x = n.offsetLeft + b.offsetLeft, y = n.offsetTop + b.offsetTop, w = b.offsetWidth, h = b.offsetHeight, q = port === 'yes' ? 0.24 : port === 'no' ? 0.76 : 0.5
    if (over) return port ? [x + w, y + h * q] : [x, y + h / 2]
    return port ? [x + w * (port === 'yes' ? 0.14 : port === 'no' ? 0.86 : 0.5), y + h] : [x + w / 2, y]
  }
  const curve = ([x1, y1], [x2, y2]) => { if (over) { const d = Math.max(30, Math.abs(x2 - x1) * 0.5); return `M${x1},${y1}C${x1 + d},${y1} ${x2 - d},${y2} ${x2},${y2}` } const d = Math.max(24, Math.abs(y2 - y1) * 0.5); return `M${x1},${y1}C${x1},${y1 + d} ${x2},${y2 - d} ${x2},${y2}` }
  const join = (from, to) => { setPen(null); if (!to || to === from.split('.')[0] || to === 'tweets') return; click(900, 0.06); setWires({ ...wires, [from]: to }) }
  const local = (e) => { const r = root.current.getBoundingClientRect(); return [e.clientX - r.x, e.clientY - r.y] }
  const track = (mv, up) => { const end = (e) => { removeEventListener('pointermove', mv); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); up?.(e) }; addEventListener('pointermove', mv); addEventListener('pointerup', end); addEventListener('pointercancel', end) }
  function pull(e, from) {
    if (locked) return
    e.stopPropagation(); e.preventDefault(); const sx = e.clientX, sy = e.clientY, [x, y] = local(e); let moved = false
    setPen({ from, x, y })
    // Drag to a block, or tap the dot and then tap the block.
    track((q) => { if (Math.hypot(q.clientX - sx, q.clientY - sy) > 6) moved = true; const [a, b] = local(q); setPen({ from, x: a, y: b }) }, (q) => moved && join(from, document.elementFromPoint(q.clientX, q.clientY)?.closest('[data-k]')?.dataset.k))
  }
  function grab(e, k) {
    if (locked) return
    if (pen) return join(pen.from, k)
    const [x0, y0] = local(e), [ax, ay] = at[k], W = root.current.offsetWidth, H = root.current.offsetHeight
    track((q) => { const [x, y] = local(q); setAt((o) => ({ ...o, [k]: [Math.min(80, Math.max(0, ax + (x - x0) / W * 100)), Math.min(66, Math.max(0, ay + (y - y0) / H * 100))] })) })
  }
  const n = Object.keys(wires).length
  return (
    <div ref={root} className={`board ${over ? 'over' : 'flat'}`}>
      <svg className="wires" aria-hidden="true">
        {Object.entries(wires).map(([from, to]) => {
          const [a, p] = from.split('.'), d = curve(spot(a, p), spot(to)), hot = run.hot === from
          return <g key={from} className="wire" data-ok={!!run.done?.[from]} data-bad={run.bad === from} onClick={() => { if (!locked) { const w = { ...wires }; delete w[from]; setWires(w) } }}><path className="hit" d={d} /><path d={d} />{hot && !reduced && [0, 0.14, 0.28].map((t) => <circle key={t} r="6"><animateMotion dur=".45s" begin={`${t}s`} repeatCount="indefinite" path={d} /></circle>)}</g>
        })}
        {pen && <path className="pen" d={curve(spot(...pen.from.split('.')), [pen.x, pen.y])} />}
      </svg>
      {Object.entries(NODES).map(([k, [name, sub, icon]]) => (
        <div key={k} className="node" data-k={k} data-now={run.now === k} data-ok={!!run.ok?.[k]} data-bad={run.badNode === k} data-aim={!!pen && k !== 'tweets' && k !== pen.from.split('.')[0]} style={{ left: `${at[k][0]}%`, top: `${at[k][1]}%` }} onPointerDown={(e) => grab(e, k)}>
          <div className="box"><svg viewBox="0 0 24 24" aria-hidden="true">{icon}</svg>
            {PORTS[k]?.map((p) => <button key={p} className={`port ${p}`} aria-label={`Start a wire from ${name}${p === 'out' ? '' : p === 'yes' ? ', true' : ', false'}`} onPointerDown={(e) => pull(e, `${k}.${p}`)} onClick={(e) => { if (!e.detail && !locked) { const [x, y] = spot(k, p); setPen({ from: `${k}.${p}`, x: x + 24, y: y + 10 }) } }}>{p !== 'out' && <i>{p === 'yes' ? 'true' : 'false'}</i>}</button>)}
            {run.ok?.[k] && <span className="tick" aria-hidden="true">✓</span>}</div>
          {pen && k !== 'tweets' ? <button onClick={(e) => !e.detail && join(pen.from, k)}><b>{name}</b></button> : <b>{name}</b>}<small>{run.say?.[k] ?? sub}</small>
        </div>
      ))}
      <div className="bar"><span aria-live="polite">{run.now ? 'Running' : pen ? 'Now choose the block it goes to' : n ? `${n} of 4 wires` : 'Drag from a dot to another block'}</span>{!locked && <button onClick={onShow}>Show me</button>}</div>
    </div>
  )
}

export default function Playground() {
  const [wide, setWide] = useState(isWide), [wires, setW] = useState({}), [run, setRun] = useState({}), [locked, setLocked] = useState(false)
  const [result, setResult] = useState(null) // wrong, alert, report, log
  const [own, setOwn] = useState(''), job = useRef(0), solved = useRef(false)
  useEffect(() => { const m = wideQuery, f = () => setWide(m.matches); m.addEventListener('change', f); return () => { m.removeEventListener('change', f); job.current++ } }, [])
  const show = (r) => { S.fxAt = performance.now() / 1000; S.play = r }

  async function send(text, list = RIGHT) {
    const id = ++job.current, stop = () => id !== job.current, x = classify(text)
    setLocked(true); setResult(null)
    if (S.play) { S.play = null; if (!wide) goTo('playground', 0.4); await wait(650); if (stop()) return }
    const ok = {}, done = {}, say = {}, step = async (k, from, words) => {
      if (from) { setRun({ ok: { ...ok }, done: { ...done }, say: { ...say }, hot: from }); await wait(420); if (stop()) return; done[from] = true }
      setRun({ now: k, ok: { ...ok }, done: { ...done }, say: { ...say } }); click(600 + Object.keys(ok).length * 140, 0.1); await wait(k === 'ai' ? 620 : 380); ok[k] = true; if (words) say[k] = words
    }
    await step('tweets', '', '1 tweet'); if (stop()) return
    const wrong = Object.keys(RIGHT).filter((k) => list[k] !== RIGHT[k])
    if (wrong.length) {
      // Run as far as it can, then stop at the first mistake.
      for (const k of ['tweets.out', 'ai.out']) { if (wrong.includes(k)) break; await step(RIGHT[k], k); if (stop()) return }
      const w = wrong[0]; setRun({ ok: { ...ok }, done: { ...done }, bad: w, badNode: list[w] }); click(110, 0.35, 0.12); await wait(850); if (stop()) return
      show({ act: 'report', bad: true, title: 'Oops, not quite', facts: wrong.slice(0, 3).map((k) => FIX[k]), notes: [['Oops', [`${wrong.length} of 4 wires ${wrong.length === 1 ? 'goes' : 'go'} to the wrong place.`, 'The alert was never sent.']], ['Problem', wrong.slice(0, 2).map((k) => `${FIX[k][0]}: ${FIX[k][1].toLowerCase()}.`)], ['Fix it', ['Your correct wires will stay.', 'Reconnect the others and it runs again.']]] })
      setResult({ act: 'wrong', wrong }); setRun({}); if (!wide) goTo('playground'); return
    }
    solved.current = true
    await step('ai', 'tweets.out', x.yes ? x.name : 'Not a natural disaster'); if (stop()) return
    await step('if', 'ai.out', x.yes ? 'True' : 'False'); if (stop()) return
    await step(x.yes ? 'alert' : 'log', x.yes ? 'if.yes' : 'if.no'); if (stop()) return
    setRun({ ok, done, say }); await wait(250); if (stop()) return
    if (!wide) goTo('playground')
    if (!x.yes) { show({ act: 'log', title: 'Filtered and logged', facts: [['Natural disaster', 'No'], ['Reason', x.why], ['Alert', 'Not sent']] }); setResult({ act: 'log', text, x }); return }
    const facts = [[x.natural ? 'Natural disaster' : 'Disaster', x.name], ['Location', x.place], ['Needs', x.need]]
    show({ act: 'alert', type: x.type, facts, title: `${x.name} alert`, out: `“${text}”` }); setResult({ act: 'alert', text, x, facts })
    await wait(reduced ? 0 : 6500); if (stop()) return
    show({ act: 'report', facts, notes: [['Summary', null], ['Details', null], ['Next step', ['Alert sent to the response team.', x.place === 'Not given' ? 'Ask for the exact location.' : `Check for more tweets from ${x.place}.`]]] }); setResult({ act: 'report', text, x, facts })
  }
  const setWires = (w) => { setW(w); setRun({}); if (Object.keys(w).length === 4) send(samples[0].text, w) }
  const again = () => { S.play = null; setResult(null); setRun({}); setLocked(false); const w = {}; for (const k in wires) if (wires[k] === RIGHT[k]) w[k] = wires[k]; setW(w); if (!wide) goTo('playground', 0.4) }
  const reset = () => { job.current++; solved.current = false; S.play = null; setResult(null); setRun({}); setLocked(false); setW({}) }
  const board = <Board key={wide ? 'w' : 'n'} over={wide} wires={wires} setWires={setWires} run={run} locked={locked} onShow={() => { setW(RIGHT); send(samples[0].text) }} />
  const r = result
  return (
    <>
      <section id="playground" className="left narrow">
        <div className="stick">
          <div className="panel">
            {!r ? <>
              <h2 data-see="heading">Wire up an AI helper</h2>
              <p className="lead">{locked && solved.current ? 'A tweet is going through your workflow.' : 'Tweets pour in during a natural disaster. Connect the five blocks so real emergencies raise an alert and the rest get filtered out.'}</p>
              {!wide && board}
              <p className="hint">Based on my machine learning coursework on natural disaster tweets. Sample tweets, with simple rules standing in for the trained model.</p>
            </> : r.act === 'wrong' ? <>
              <h2>Oops, not quite</h2>
              <p className="lead">The workflow stopped before it could help anyone.</p>
              <ul className="found">{r.wrong.map((k) => <li key={k}><span>{FIX[k][0]}</span><b>{FIX[k][1]}</b></li>)}</ul>
              <button className="btn" onClick={again}>Fix the wires</button>
            </> : <>
              <h2 aria-live="polite">{r.act === 'log' ? 'Not a natural disaster' : r.act === 'alert' ? 'Help is on the way' : 'Report ready'}</h2>
              <p className="tweet">{r.text}</p>
              {r.act !== 'alert' && <div className="more">
                <p>{r.act === 'log' ? `${r.x.why}, so it was logged and nobody was woken up.` : 'Send another tweet through:'}</p>
                {samples.filter((s) => s.text !== r.text).slice(0, 3).map((s) => <button key={s.name} onClick={() => send(s.text)}>{s.name}</button>)}
                <form onSubmit={(e) => { e.preventDefault(); if (own.trim()) send(own.trim()) }}><label className="sr" htmlFor="pg-own">Write your own tweet</label><input id="pg-own" value={own} maxLength={160} placeholder="Write your own" onChange={(e) => setOwn(e.target.value)} /><button aria-label="Send tweet">Send</button></form>
              </div>}
              {r.act !== 'alert' && <button className="btn ghost" onClick={reset}>Wire it again</button>}
            </>}
          </div>
        </div>
      </section>
      {wide && board}
    </>
  )
}

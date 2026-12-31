import { projects } from '../data'
import { S, click, ui, useUI } from '../store'
import { aqi, reports } from '../scene/sample'

function Project({ id, side, demo, children }) {
  const p = projects.find((x) => x.id === id)
  return (
    <section id={id} className={`project tall ${side}`}>
      <div className="stick">
        <article className="panel">
          <h2 data-see="project title">{p.name}{p.np && <span lang="ne" className="np">{p.np}</span>}</h2>
          <p className="lead">{p.one}</p>
          <div className="story">
            <h3>The problem</h3><p data-see="text">{p.problem}</p>
            <h3>What I built</h3><p data-see="text">{p.built}</p>
          </div>
          <ul className="stack" aria-label="Tools used">{p.stack.map((s) => <li key={s}>{s}</li>)}</ul>
          <div className="demo" data-see="demo">{children}<p className="hint">{demo}</p></div>
          {p.link && <a className="code" href={p.link}>View code on GitHub</a>}
        </article>
      </div>
    </section>
  )
}

const band = (v) => v <= 100 ? ['Moderate', 'Fine for most people. If you are sensitive to dust, take it easy outside.']
  : v <= 150 ? ['Unhealthy for sensitive groups', 'Children, older people and anyone with asthma should cut back on long outdoor effort.']
  : ['Unhealthy', 'Move the run indoors, and wear a well-fitted mask if you must go out.']

export function Saans() {
  const hour = useUI((s) => s.hour), v = Math.round(aqi(hour)), [name, tip] = band(v)
  return (
    <Project id="saans" side="left" demo="Sample data that shows the idea, not live readings.">
      <div className="slider">
        <label htmlFor="hour">Hour of the day <output>{String(hour).padStart(2, '0')}:00</output></label>
        <input id="hour" type="range" min="0" max="23" value={hour} onChange={(e) => ui().set({ hour: +e.target.value })} />
      </div>
      <p className="read" aria-live="polite"><b>AQI {v}, {name.toLowerCase()}.</b> {tip}</p>
      <button className="btn" onClick={() => { S.runAt = performance.now() / 1000; click(600, 0.1) }}>Run cell</button>
    </Project>
  )
}

export function OpsPilot() {
  const s = useUI((x) => x.ops)
  const start = (t = 0) => { S.opsT = t; ui().set({ ops: 'running' }); click(600, 0.1) }
  const say = {
    idle: 'Send a sample supplier through the agents.', running: 'Reading documents, checking policy and scoring risk.',
    review: 'The agents have stopped. This part needs a person: approve, or send it back?', approved: 'Approved. Writing the recommendation.',
    done: 'Done: a recommendation with its evidence, signed off by you.',
  }[s]
  return (
    <Project id="opspilot" side="right" demo="Simplified replay of the workflow. On a computer, drag the nodes around.">
      <p className="read" aria-live="polite">{say}</p>
      <div className="row">
        {s === 'review' ? <>
          <button className="btn" onClick={() => { ui().set({ ops: 'approved' }); click(900, 0.1) }}>Approve</button>
          <button className="btn ghost" onClick={() => start(0)}>Send back</button>
        </> : <button className="btn" disabled={s === 'running' || s === 'approved'} onClick={() => start()}>{s === 'done' ? 'Run it again' : 'Run workflow'}</button>}
      </div>
    </Project>
  )
}

export function SadakSetu() {
  const n = useUI((s) => s.incident), machine = useUI((s) => s.machine)
  const steps = ['Trigger', 'Verify', 'Classify', 'Respond']
  return (
    <Project id="sadaksetu" side="left" demo="Final year project (FYP).">
      <ol className="steps">{steps.map((s, i) => <li key={s} data-on={n > i} data-now={n === i + 1}>{s}</li>)}</ol>
      <div className="row">
        <button className="btn" onClick={() => {
          if (n) { S.incidentAt = -1; ui().set({ incident: 0 }) } else { S.incidentAt = performance.now() / 1000; click(300, 0.2, 0.08) }
        }}>{n ? 'Clear the road' : 'Simulate a collision'}</button>
        <button className="btn ghost" aria-pressed={machine} onClick={() => ui().set({ machine: !machine })}>{machine ? 'Turn off machine view' : 'Machine view'}</button>
      </div>
    </Project>
  )
}

export function NagarAI() {
  const r = useUI((s) => s.report)
  return (
    <Project id="nagarai" side="right" demo="Simplified example with prepared answers.">
      <div className="chips" role="group" aria-label="Send a complaint">
        {reports.map((x, i) => (
          <button key={x.text} aria-pressed={i === r} onClick={() => { ui().set({ report: i }); click(700, 0.06) }}>
            <span lang={x.note ? 'ne' : undefined}>{x.text}</span>{x.note && <small>{x.note}</small>}
          </button>
        ))}
      </div>
      <p className="read" aria-live="polite"><b>{reports[r].sev} severity.</b> Sent to {reports[r].dept}.</p>
    </Project>
  )
}

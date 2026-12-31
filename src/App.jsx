import { Component, Suspense, lazy, useEffect, useState } from 'react'
import { startScroll, goTo } from './scroll'
import { S, click, ui, useUI } from './store'
import { keyFacts } from './data'
import { keyAt } from './scene/keys'
import { About, Certificates, Contact, Credits, Experience, Home, Skills, Work } from './ui/Sections'
import { NagarAI, OpsPilot, SadakSetu, Saans } from './ui/Projects'
import Playground from './ui/Playground'
import Arena, { Feed } from './ui/Arena'
import { MachineView, Nav, QuickView, Scrubber, Terminal } from './ui/Overlays'

const Stage = lazy(() => import('./scene/Stage'))

// If 3D can't run, the text, forms and links still do.
class Guard extends Component {
  state = { bad: false }
  static getDerivedStateFromError() { return { bad: true } }
  render() { return this.state.bad ? null : this.props.children }
}

export default function App() {
  const [ready, setReady] = useState(false)
  const booted = useUI((s) => s.booted)

  useEffect(() => {
    // The 3D labels are painted with these fonts, so wait for them first.
    Promise.race([
      Promise.all(['600 40px "Archivo Variable"', '800 40px "Archivo Variable"'].map((f) => document.fonts.load(f)).concat(document.fonts.load('700 40px Mukta', 'नगर'))),
      new Promise((r) => setTimeout(r, 2500)),
    ]).finally(() => setReady(true))
    return startScroll()
  }, [])

  useEffect(() => {
    const title = document.title
    const vis = () => { document.title = document.hidden ? 'Lid’s still open' : title }
    const typing = (e) => /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)
    const down = (e) => {
      if (e.key === 'Escape') return ui().set({ terminal: false, quick: false })
      if (typing(e) || e.ctrlKey || e.metaKey || e.altKey || ui().quick || ui().terminal) return
      if (e.key === '/') { e.preventDefault(); return ui().set({ terminal: true }) }
      const k = e.key.toUpperCase()
      if (!e.repeat && k.length === 1) { S.pressed.add(k); click(1500) }
      if (keyAt[k] && !e.repeat) S.ripple = [keyAt[k].x, keyAt[k].z, performance.now() / 1000]
      if (keyFacts[k] && ui().active === 1) ui().set({ key: k })
    }
    const up = (e) => S.pressed.delete(e.key.toUpperCase())
    document.addEventListener('visibilitychange', vis)
    addEventListener('keydown', down); addEventListener('keyup', up)
    if (location.hash.length > 1) setTimeout(() => goTo(location.hash.slice(1)), 300)
    return () => { document.removeEventListener('visibilitychange', vis); removeEventListener('keydown', down); removeEventListener('keyup', up) }
  }, [])

  return (
    <>
      <div className="giant" aria-hidden="true">KIRAN</div>
      <Feed />
      <Guard>{ready && <Suspense fallback={null}><Stage /></Suspense>}</Guard>
      <Nav /><Scrubber />
      <main data-booted={booted}>
        <Home /><About /><Experience /><Work />
        <Saans /><OpsPilot /><SadakSetu /><NagarAI />
        <Playground /><Skills /><Certificates /><Contact /><Credits />
      </main>
      <Arena /><MachineView /><Terminal /><QuickView />
    </>
  )
}

import { IDX, projects } from '../data'
import { S, clamp, smooth, ui } from '../store'
import { FONT, NP, rr, wrap } from './label'
import { cars } from './sim'
import { aqi, aqiColor } from './sample'

export const W = 1280, H = 800
const txt = (g, s, x, y, size, color, weight = 500, font = FONT, align = 'left') => {
  g.font = `${weight} ${size}px ${font}`; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'alphabetic'
  g.fillText(s, x, y)
}
const fill = (g, c) => { g.fillStyle = c; g.fillRect(0, 0, W, H) }

function bar(g, title, ink, bg) {
  g.fillStyle = bg; g.fillRect(0, 0, W, 48)
  txt(g, title, 28, 33, 23, ink, 650)
  txt(g, new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), W - 28, 33, 23, ink, 600, FONT, 'right')
}

// Kiran means "ray of light", so the wallpaper is one.
function ray(g, t) {
  const b = g.createLinearGradient(0, 0, W, H)
  b.addColorStop(0, '#d9cfb8'); b.addColorStop(0.45, '#8ea198'); b.addColorStop(1, '#274039')
  fill(g, b)
  g.save(); g.globalCompositeOperation = 'lighter'
  const s = Math.sin(t * 0.25) * 60
  for (const [o, w, a] of [[0, 300, 0.2], [90, 130, 0.2], [-260, 60, 0.12]]) {
    g.beginPath(); g.moveTo(-100, -80 + o * 0.4); g.lineTo(-100, 40 + o * 0.4)
    g.lineTo(W + 100, 640 + o + w + s); g.lineTo(W + 100, 480 + o + s)
    g.fillStyle = `rgba(255,241,214,${a})`; g.fill()
  }
  g.restore()
}

const draw = {
  home(g, t) { ray(g, t) },
  keys(g) { fill(g, '#0c1f1b'); txt(g, ui().key, 330, 740, 380, '#ff6a3d', 800, FONT, 'center') },
  power(g, t) {
    const c = S.charge ?? 0
    fill(g, '#10231f'); bar(g, 'Battery', '#fff1d6', '#0a1815')
    rr(g, 240, 250, 760, 300, 54, null, '#fff1d6', 12)
    rr(g, 1014, 345, 30, 110, 14, '#fff1d6')
    rr(g, 268, 278, Math.max(40, 704 * c / 100), 244, 34, '#fff1d6')
    txt(g, `${Math.round(c)}%`, 300, 440, 110, c > 32 ? '#10231f' : '#fff1d6', 800)
    txt(g, c > 78 ? 'Room for what’s next' : c > 2 ? 'Charging' : 'Plug something in', W / 2, 660, 46, '#fff1d6', 600, FONT, 'center')
  },
  desktop(g, t) {
    ray(g, t); bar(g, 'Kiran', '#10231f', 'rgba(255,255,255,.5)')
    const col = ['#dfe9f5', '#ea4b86', '#f7c81e', '#a0381f']
    projects.forEach((p, i) => {
      const x = 150 + i * 255, y = 270
      rr(g, x, y, 190, 190, 44, col[i])
      icon(g, i, x + 95, y + 95)
      txt(g, p.name, x + 95, y + 240, 32, '#07110f', 700, FONT, 'center')
    })
    if (!ui().binned) {
      rr(g, 1010, 590, 86, 104, 10, '#fff'); for (let i = 0; i < 4; i++) rr(g, 1024, 612 + i * 18, 56, 6, 3, '#9aa9a3')
      txt(g, 'final_FINAL_v7', 1053, 730, 24, '#fff', 600, FONT, 'center')
    } else txt(g, 'Binned. There is a v8.', 1010, 660, 28, '#fff', 650, FONT, 'center')
  },
  saans(g) {
    fill(g, '#f6f8fb'); bar(g, 'saans.ipynb', '#10202e', '#dbe5f0')
    const cell = (y, h, n) => { rr(g, 110, y, 1090, h, 12, '#fff', '#c5d3e2'); txt(g, `[${n}]`, 34, y + 42, 26, '#5b7894', 600) }
    cell(86, 150, 1); txt(g, 'stream = kafka.read("aqi.kathmandu")', 140, 140, 30, '#16324a'); txt(g, 'lake.write(stream)', 140, 190, 30, '#16324a')
    cell(262, 100, 2); txt(g, `valley.plot(hour=${ui().hour})`, 140, 322, 30, '#16324a')
    rr(g, 110, 390, 1090, 350, 12, '#fff', '#c5d3e2')
    for (let h = 0; h < 24; h++) {
      const v = aqi(h), x = 150 + h * 43
      rr(g, x, 710 - v * 1.35, 30, v * 1.35, 6, h === ui().hour ? '#16324a' : aqiColor(v))
    }
  },
  opspilot(g) {
    fill(g, '#240a1e'); g.fillStyle = '#5b2a4e'
    for (let x = 20; x < W; x += 40) for (let y = 70; y < H; y += 40) g.fillRect(x, y, 3, 3)
    bar(g, 'OpsPilot, supplier evaluation', '#fbe9f1', '#190615')
  },
  sadaksetu(g, t) {
    fill(g, '#4a4f55'); g.fillStyle = '#363a40'; g.fillRect(0, 290, W, 250); g.fillRect(520, 0, 240, H)
    g.fillStyle = '#e9e4d4'
    for (let x = 0; x < W; x += 90) if (x < 480 || x > 770) g.fillRect(x, 411, 46, 8)
    for (let y = 60; y < H; y += 90) if (y < 260 || y > 540) g.fillRect(636, y, 8, 46)
    const list = cars(t)
    for (const c of list) {
      const x = W / 2 + c.x * 480, y = 415 + c.z * 480, w = c.v ? 58 : 108, h = c.v ? 108 : 58
      rr(g, x - w / 2, y - h / 2, w, h, 14, c.color)
      const hot = c.hit && ui().incident > 0
      rr(g, x - w / 2 - 14, y - h / 2 - 14, w + 28, h + 28, 2, null, hot ? '#ff5a3c' : '#f7c81e', 5)
      txt(g, `${c.kind} ${c.id}`, x - w / 2 - 14, y - h / 2 - 24, 24, hot ? '#ff8a70' : '#f7c81e', 700)
    }
    bar(g, 'Camera view, simulated', '#f4f1e8', '#1b1d20')
    const stage = ['Watching', 'Possible collision', 'Verifying the clip', 'Severity: moderate', 'Traffic Police and ambulance'][ui().incident]
    rr(g, 28, H - 92, 60 + stage.length * 21, 64, 10, ui().incident ? '#ff5a3c' : '#1b1d20')
    txt(g, stage, 54, H - 48, 34, '#fff', 700)
  },
  nagarai(g) {
    fill(g, '#5e1c0d'); bar(g, 'NagarAI', '#fff3e6', '#401006')
  },
  off(g) { fill(g, '#060607') },
  board(g, t) {
    const r = S.play, k = clamp((performance.now() / 1000 - S.fxAt) / 1.4)
    if (!r) { fill(g, '#0f2a24'); return }
    fill(g, { reply: '#eef1ec', alert: '#a0381f', report: '#dfe6ee', log: '#dfe6ee' }[r.act])
    const ink = r.act === 'alert' ? '#fff3e6' : '#10231f'
    txt(g, r.title ?? { reply: 'Reply written', alert: 'Team alerted', report: 'Report ready' }[r.act], 80, 150, 76, ink, 800)
    g.font = `600 44px ${FONT}, ${NP}`; g.fillStyle = ink
    if (r.act === 'report' || r.act === 'log') r.facts.forEach(([a, b], i) => { const y = 220 + i * 150; rr(g, 80, y, 1120 * smooth(k * 1.6 - i * 0.25), 124, 18, '#fff'); if (k > 0.35 + i * 0.15) { txt(g, a, 120, y + 52, 30, '#5b7894', 600); g.font = `700 42px ${FONT}, ${NP}`; g.fillStyle = '#10231f'; g.fillText(b, 120, y + 98) } })
    else wrap(g, r.out.slice(0, Math.ceil(r.out.length * k)), 80, 260, 1080, 66)
  },
  message(g, t) {
    const c = ui().contact, d = S.draft
    if (c === 'play') {
      fill(g, '#0c1f1b'); txt(g, String(ui().score), W / 2, 500, 380, '#fff1d6', 850, FONT, 'center')
      rr(g, 140, 640, 1000, 26, 13, '#28463d'); rr(g, 140, 640, Math.max(26, 1000 * ui().left / 25), 26, 13, '#fff1d6'); return
    }
    if (c === 'sent') { fill(g, '#0c1f1b'); txt(g, 'Off it goes', W / 2, 430, 100, '#fff1d6', 800, FONT, 'center'); return }
    if (c === 'form') {
      fill(g, '#dfe6e1'); bar(g, 'New message to me', '#10231f', '#bccbc4')
      rr(g, 60, 100, 640, 120, 34, '#fff'); txt(g, 'So, what are we building?', 100, 174, 40, '#10231f', 650)
      const msg = d?.msg || 'Your message shows up here'
      g.font = `600 38px ${FONT}`
      const lines = Math.min(6, Math.max(1, Math.ceil(g.measureText(msg).width / 700) + (msg.match(/\n/g)?.length ?? 0)))
      rr(g, 440, 270, 780, 70 + lines * 54, 34, '#1f5a4b'); g.save(); g.beginPath(); g.rect(440, 270, 780, 60 + lines * 54); g.clip()
      g.fillStyle = d?.msg ? '#fff' : '#b9d0c8'; g.font = `600 38px ${FONT}`; wrap(g, msg, 484, 335, 690, 54); g.restore()
      if (d?.name) txt(g, d.name, 1200, 400 + lines * 54, 30, '#3b5a51', 650, FONT, 'right'); return
    }
    fill(g, '#0c1f1b')
    txt(g, c === 'over' ? `${ui().score} points` : 'Fruit first,', W / 2, 360, 130, '#fff1d6', 850, FONT, 'center')
    txt(g, c === 'over' ? (ui().score ? 'Nice hands. Now, your message.' : 'It happens. Now, your message.') : 'then business.', W / 2, 500, c === 'over' ? 52 : 130, '#e9efe9', 750, FONT, 'center')
  },
}

function icon(g, i, x, y) {
  g.save(); g.translate(x, y); g.lineWidth = 11; g.lineCap = 'round'; g.lineJoin = 'round'
  g.strokeStyle = ['#16324a', '#fff', '#26292e', '#fff3e6'][i]; g.beginPath()
  if (i === 0) for (const [yy, w] of [[-26, 40], [0, 54], [26, 30]]) { g.moveTo(-54, yy); g.bezierCurveTo(-20, yy - 24, 0, yy + 24, w, yy) }
  if (i === 1) { g.moveTo(-36, 0); g.lineTo(20, -34); g.moveTo(-36, 0); g.lineTo(20, 34); for (const [a, b] of [[-44, 0], [34, -38], [34, 38]]) { g.moveTo(a + 14, b); g.arc(a, b, 14, 0, 7) } }
  if (i === 2) { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.moveTo(a * 54, b * 26); g.lineTo(a * 54, b * 54); g.lineTo(a * 26, b * 54) } g.moveTo(18, 0); g.arc(0, 0, 18, 0, 7) }
  if (i === 3) { g.moveTo(0, 54); g.bezierCurveTo(-70, -10, -40, -58, 0, -58); g.bezierCurveTo(40, -58, 70, -10, 0, 54); g.moveTo(14, -14); g.arc(0, -14, 14, 0, 7) }
  g.stroke(); g.restore()
}

const order = ['home', 'keys', 'power', 'desktop', 'saans', 'opspilot', 'sadaksetu', 'nagarai', 'board', 'off', 'home', 'message', 'home']
// Scenes whose screen keeps moving. The rest are repainted rarely, which saves a lot of work.
export const lively = (i) => i === 0 || i === 2 || i === 6 || i === 8 || i === IDX.contact

export function drawScreen(g, t) {
  const i = Math.floor(S.pos), f = S.pos - i, one = (k) => { g.save(); draw[order[k]](g, t); g.restore() }
  one(i)
  if (f > 0.1 && order[i + 1]) {
    // One laptop, one screen: a ray of light sweeps across and the next scene is behind it.
    const x = -260 + (W + 520) * Math.min(1, (f - 0.1) / 0.75)
    g.save(); g.beginPath(); g.moveTo(-10, 0); g.lineTo(x + 130, 0); g.lineTo(x - 130, H); g.lineTo(-10, H); g.clip(); one(i + 1); g.restore()
    g.save(); g.strokeStyle = '#fff6e6'; g.shadowColor = '#fff1d6'; g.shadowBlur = 40; g.lineWidth = 12
    g.beginPath(); g.moveTo(x + 130, -10); g.lineTo(x - 130, H + 10); g.stroke(); g.restore()
  }
}

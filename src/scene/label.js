import * as THREE from 'three'

export const FONT = "'Archivo Variable', sans-serif"
export const NP = "'Mukta', sans-serif"

// Draws once into a canvas and hands back a texture.
export function paint(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  return t
}
export function rr(g, x, y, w, h, r, fill, stroke, lw = 2) {
  g.beginPath(); g.roundRect(x, y, w, h, r)
  if (fill) { g.fillStyle = fill; g.fill() }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke() }
}
export function pill(text, bg, ink, size = 44) {
  const m = document.createElement('canvas').getContext('2d')
  m.font = `600 ${size}px ${FONT}`
  const w = Math.ceil(m.measureText(text).width + size * 1.3), h = Math.ceil(size * 1.8)
  const map = paint(w, h, (g) => {
    if (bg) rr(g, 0, 0, w, h, size * 0.42, bg)
    g.font = m.font; g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'
    g.fillText(text, w / 2, h / 2 + 2)
  })
  return { map, ratio: w / h }
}
export function wrap(g, text, x, y, max, lh) {
  let line = ''
  for (const word of text.split(' ')) {
    if (g.measureText(line + word).width > max && line) { g.fillText(line.trim(), x, y); line = ''; y += lh }
    line += word + ' '
  }
  g.fillText(line.trim(), x, y)
  return y + lh
}
// Don't react to clicks that belong to the text panels sitting over the canvas.
export const free = (e) => !e.nativeEvent.target.closest?.('.panel, nav, .overlay, .board, .arena')
export const cursor = (v) => { document.body.style.cursor = v }
